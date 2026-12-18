"""Views for order checkout, customer order tracking, and staff management."""

import csv
import hashlib
import json
import time
from uuid import UUID

from django.db import IntegrityError
from django.db.models import Count, Q, Sum
from django.core import signing
from django.http import HttpResponse
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from catalog.models import Product
from orders.emails import (
    create_order_tracking_token,
    send_new_order_notification_email,
    send_order_confirmation_email,
)
from orders.models import Order, OrderItem, OrderStatus
from orders.serializers import (
    CheckoutInputSerializer,
    OrderAdminUpdateSerializer,
    OrderDetailSerializer,
    OrderListSerializer,
    OrderTrackingSerializer,
)
from orders.services import get_unified_customers, process_checkout
from users.authentication import CookieJWTAuthentication, enforce_csrf
from users.cookies import ACCESS_COOKIE
from users.models import User
from users.permissions import IsStaffRole


class OptionalCookieJWTAuthentication(CookieJWTAuthentication):
    """Authenticate user via cookie JWT if valid, but never hard-fail on public guest endpoints."""

    def authenticate(self, request):
        raw_token = request.COOKIES.get(ACCESS_COOKIE)
        if raw_token is None:
            return None
        try:
            enforce_csrf(request)
            validated_token = self.get_validated_token(raw_token)
            return self.get_user(validated_token), validated_token
        except Exception:
            # If CSRF or token validation fails on a public guest-friendly endpoint,
            # allow the request to proceed as guest instead of throwing a 403 Forbidden error.
            return None


class AnonymousCheckoutRateThrottle(AnonRateThrottle):
    """Atomically reserve a fixed-window checkout slot for each anonymous client."""

    scope = "checkout"

    def allow_request(self, request, view):
        cache_key = self.get_cache_key(request, view)
        if cache_key is None:
            return True

        self.rate = self.get_rate()
        self.num_requests, self.duration = self.parse_rate(self.rate)
        now = time.time()
        window = int(now // self.duration)
        digest = hashlib.sha256(f"{cache_key}:{window}".encode()).hexdigest()

        for slot in range(self.num_requests):
            slot_key = f"checkout:{digest}:{slot}"
            if self.cache.add(slot_key, now, timeout=self.duration * 2):
                self.wait_seconds = self.duration - (now % self.duration)
                return True

        self.wait_seconds = self.duration - (now % self.duration)
        return False

    def wait(self):
        return self.wait_seconds


class CheckoutView(APIView):
    """Public checkout endpoint: creates an order for guests or authenticated customers."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]
    throttle_classes = [AnonymousCheckoutRateThrottle]

    def post(self, request):
        serializer = CheckoutInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            idempotency_key = UUID(request.headers.get("Idempotency-Key", ""))
        except (TypeError, ValueError):
            return Response(
                {"detail": "A valid Idempotency-Key header is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request_hash = hashlib.sha256(
            json.dumps(
                serializer.validated_data,
                sort_keys=True,
                default=str,
                separators=(",", ":"),
            ).encode()
        ).hexdigest()

        user = request.user if getattr(request, "user", None) and request.user.is_authenticated else None
        order = (
            Order.objects.filter(checkout_idempotency_key=idempotency_key)
            .prefetch_related("items")
            .first()
        )
        if order and order.checkout_request_hash != request_hash:
            return Response(
                {"detail": "This Idempotency-Key was already used for a different order."},
                status=status.HTTP_409_CONFLICT,
            )

        if not order:
            try:
                order = process_checkout(
                    serializer.validated_data,
                    user=user,
                    idempotency_key=idempotency_key,
                    request_hash=request_hash,
                )
            except IntegrityError:
                order = (
                    Order.objects.filter(checkout_idempotency_key=idempotency_key)
                    .prefetch_related("items")
                    .first()
                )
                if not order:
                    raise
                if order.checkout_request_hash != request_hash:
                    return Response(
                        {"detail": "This Idempotency-Key was already used for a different order."},
                        status=status.HTTP_409_CONFLICT,
                    )

        if not order.confirmation_email_sent and send_order_confirmation_email(order):
            order.confirmation_email_sent = True
            Order.objects.filter(pk=order.pk).update(confirmation_email_sent=True)
        if not order.merchant_notification_email_sent and send_new_order_notification_email(order):
            order.merchant_notification_email_sent = True
            Order.objects.filter(pk=order.pk).update(merchant_notification_email_sent=True)

        response_data = OrderDetailSerializer(order).data
        response_data["confirmation_email_sent"] = order.confirmation_email_sent
        response_data["merchant_notification_email_sent"] = order.merchant_notification_email_sent
        response_data["tracking_token"] = create_order_tracking_token(order)
        return Response(response_data, status=status.HTTP_201_CREATED)


class CustomerOrdersView(generics.ListAPIView):
    """List all orders placed by the currently logged-in customer."""

    serializer_class = OrderListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Order.objects.filter(
            Q(user=user) | Q(customer_email__iexact=user.email)
        ).prefetch_related("items").order_by("-created_at")


class GuestOrderTrackView(APIView):
    """Public order tracking endpoint for guest customers (by order number + phone or email)."""

    authentication_classes = [OptionalCookieJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        order_number = request.query_params.get("order_number", "").strip().upper()
        contact = request.query_params.get("contact", "").strip()
        tracking_token = request.query_params.get("tracking_token", "").strip()
        legacy_tracking_token = False

        if tracking_token:
            try:
                signed_tracking_id = signing.loads(
                    tracking_token,
                    salt="orders.order_tracking.v2",
                )
            except signing.BadSignature:
                try:
                    signed_order_number = signing.loads(
                        tracking_token,
                        salt="orders.order_tracking",
                    )
                except signing.BadSignature:
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                if not isinstance(signed_order_number, str):
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                if order_number and order_number != signed_order_number.upper():
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                order_number = signed_order_number.upper()
                legacy_tracking_token = True

            if not legacy_tracking_token:
                if not isinstance(signed_tracking_id, str):
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                try:
                    public_tracking_id = UUID(signed_tracking_id)
                except ValueError:
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )

                order = (
                    Order.objects.filter(public_tracking_id=public_tracking_id)
                    .prefetch_related("items")
                    .first()
                )
                if not order or (order_number and order_number != order.order_number.upper()):
                    return Response(
                        {"detail": "We could not find an order matching those details."},
                        status=status.HTTP_404_NOT_FOUND,
                    )

            if legacy_tracking_token and not contact and not request.user.is_authenticated:
                return Response(
                    {"detail": "Please provide your order number and checkout email or phone."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        elif not contact and not request.user.is_authenticated:
            return Response(
                {"detail": "Please provide your order number and checkout email or phone."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not tracking_token or legacy_tracking_token:
            if not order_number:
                return Response(
                    {"detail": "Please provide an order number."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            query = Q(order_number__iexact=order_number)
            if not order_number.startswith("DAL-"):
                query |= Q(order_number__iexact=f"DAL-{order_number}")

            if contact:
                clean_contact = contact.replace(" ", "").replace("-", "")
                query &= (
                    Q(customer_email__iexact=contact)
                    | Q(customer_phone__icontains=clean_contact)
                )
            elif request.user.is_authenticated:
                query &= (
                    Q(user=request.user)
                    | Q(customer_email__iexact=request.user.email)
                )

            order = Order.objects.filter(query).prefetch_related("items").first()

        if not order:
            return Response(
                {"detail": "We could not find an order matching those details."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer_class = (
            OrderTrackingSerializer
            if tracking_token and not legacy_tracking_token
            else OrderDetailSerializer
        )
        return Response(serializer_class(order).data)


class OrderDetailView(APIView):
    """Retrieve details of an order for its authenticated owner or staff."""

    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        order = Order.objects.filter(order_number__iexact=order_number).prefetch_related("items").first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        user = request.user
        if (
            user.role != "staff"
            and order.user_id != user.id
            and order.customer_email.lower() != user.email.lower()
        ):
            return Response({"detail": "Unauthorized to view this order."}, status=status.HTTP_403_FORBIDDEN)

        return Response(OrderDetailSerializer(order).data)


# ----------------------------------------------------------------- Staff / Admin Views


class AdminOrderListView(generics.ListAPIView):
    """List orders with filtering and search for staff dashboard."""

    serializer_class = OrderListSerializer
    permission_classes = [IsStaffRole]

    def get_queryset(self):
        params = self.request.query_params
        queryset = Order.objects.all().prefetch_related("items").order_by("-created_at")

        status_filter = params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        payment_status = params.get("payment_status")
        if payment_status:
            queryset = queryset.filter(payment_status=payment_status)

        search = params.get("q")
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search)
                | Q(customer_name__icontains=search)
                | Q(customer_phone__icontains=search)
                | Q(customer_email__icontains=search)
            )

        return queryset


class AdminOrderDetailView(generics.RetrieveUpdateAPIView):
    """Retrieve full order details or update status/notes for staff."""

    permission_classes = [IsStaffRole]
    queryset = Order.objects.all().prefetch_related("items")
    lookup_field = "id"

    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return OrderAdminUpdateSerializer
        return OrderDetailSerializer


class AdminOrderStatsView(APIView):
    """Summary metrics of revenue, pending orders, and total counts for the admin dashboard."""

    permission_classes = [IsStaffRole]

    def get(self, request):
        total_revenue = Order.objects.exclude(status=OrderStatus.CANCELLED).aggregate(
            sum=Sum("total_amount")
        )["sum"] or 0

        pending_count = Order.objects.filter(status=OrderStatus.PENDING).count()
        processing_count = Order.objects.filter(status=OrderStatus.PROCESSING).count()
        delivered_count = Order.objects.filter(status=OrderStatus.DELIVERED).count()
        total_orders = Order.objects.count()
        total_customers = User.objects.filter(role=User.ROLE_CUSTOMER).count()
        total_products = Product.objects.count()

        return Response({
            "total_revenue": float(total_revenue),
            "pending_orders": pending_count,
            "processing_orders": processing_count,
            "delivered_orders": delivered_count,
            "total_orders": total_orders,
            "total_customers": total_customers,
            "total_products": total_products,
        })


class AdminCustomerListView(APIView):
    """Unified list of registered members and guest checkout customers for staff dashboard."""

    permission_classes = [IsStaffRole]

    def get(self, request):
        search_query = request.query_params.get("q", "").strip()
        customer_type = request.query_params.get("type", "all").strip().lower()
        ordering = request.query_params.get("ordering", "-created_at").strip()
        page = int(request.query_params.get("page", 1))
        page_size = int(request.query_params.get("page_size", 25))

        data = get_unified_customers(
            search_query=search_query,
            customer_type=customer_type,
            ordering=ordering,
        )

        all_customers = data["customers"]
        total_count = len(all_customers)

        # Pagination
        start = (page - 1) * page_size
        end = start + page_size
        paginated = all_customers[start:end]

        return Response({
            "stats": data["stats"],
            "count": total_count,
            "page": page,
            "page_size": page_size,
            "results": paginated,
        })


class AdminCustomerExportView(APIView):
    """Export unified customer records (members + guests) as a CSV file for Excel / Sheets."""

    permission_classes = [IsStaffRole]

    def get(self, request):
        search_query = request.query_params.get("q", "").strip()
        customer_type = request.query_params.get("type", "all").strip().lower()
        ordering = request.query_params.get("ordering", "-created_at").strip()

        data = get_unified_customers(
            search_query=search_query,
            customer_type=customer_type,
            ordering=ordering,
        )

        response = HttpResponse(content_type="text/csv; charset=utf-8-sig")
        response["Content-Disposition"] = 'attachment; filename="dallian_luxe_customers.csv"'

        writer = csv.writer(response)
        # Header Row
        writer.writerow([
            "Customer ID",
            "Customer Type",
            "Full Name",
            "Email Address",
            "Phone Number",
            "Delivery Address",
            "City / Town",
            "Orders Placed",
            "Total Spend (KSh)",
            "Account / First Order Date",
            "Last Order Date",
            "Email Verified",
        ])

        for c in data["customers"]:
            writer.writerow([
                c["id"],
                "Registered Member" if c["customer_type"] == "registered" else "Guest Customer",
                c["full_name"],
                c["email"],
                c["phone"],
                c["delivery_address"],
                c["city"],
                c["orders_count"],
                f"{c['total_spent']:.2f}",
                c["created_at"][:10] if c["created_at"] else "",
                c["last_order_at"][:10] if c["last_order_at"] else "N/A",
                "Yes" if c["is_email_verified"] else "No",
            ])

        return response


class AdminTopProductsAnalyticsView(APIView):
    """Returns top 10 most viewed products and top 10 most ordered products for dashboard analytics."""

    permission_classes = [IsStaffRole]

    def get(self, request):
        # 1. Top 10 Most Viewed Products
        viewed_products = (
            Product.objects.filter(is_active=True)
            .select_related("category", "hairstyle")
            .prefetch_related("images")
            .order_by("-views_count", "-created_at")[:10]
        )

        most_viewed_list = []
        for p in viewed_products:
            primary_img = p.images.filter(is_primary=True).first() or p.images.first()
            img_url = primary_img.image_url if primary_img else ""

            order_stats = OrderItem.objects.filter(
                product_id=p.id,
                order__status__in=[
                    OrderStatus.PENDING,
                    OrderStatus.PAYMENT_CONFIRMED,
                    OrderStatus.PROCESSING,
                    OrderStatus.READY_FOR_DELIVERY,
                    OrderStatus.OUT_FOR_DELIVERY,
                    OrderStatus.DELIVERED,
                ],
            ).aggregate(
                units_sold=Sum("quantity"),
                orders_count=Count("order_id", distinct=True),
                total_revenue=Sum("total_price"),
            )

            most_viewed_list.append({
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "category_name": p.category.name if p.category else "Wigs",
                "price": float(p.price),
                "previous_price": float(p.previous_price) if p.previous_price else None,
                "primary_image": img_url,
                "views_count": p.views_count,
                "stock_quantity": p.stock_quantity,
                "is_in_stock": p.stock_quantity > 0,
                "is_featured": p.is_featured,
                "average_rating": p.average_rating,
                "review_count": p.review_count,
                "units_sold": order_stats["units_sold"] or 0,
                "orders_count": order_stats["orders_count"] or 0,
                "total_revenue": float(order_stats["total_revenue"] or 0),
            })

        # 2. Top 10 Most Ordered Products
        ordered_aggregated = list(
            OrderItem.objects.filter(
                order__status__in=[
                    OrderStatus.PENDING,
                    OrderStatus.PAYMENT_CONFIRMED,
                    OrderStatus.PROCESSING,
                    OrderStatus.READY_FOR_DELIVERY,
                    OrderStatus.OUT_FOR_DELIVERY,
                    OrderStatus.DELIVERED,
                ]
            )
            .values("product_id", "product_name")
            .annotate(
                units_sold=Sum("quantity"),
                total_revenue=Sum("total_price"),
                orders_count=Count("order_id", distinct=True),
            )
            .order_by("-units_sold", "-total_revenue")[:10]
        )

        product_ids = [item["product_id"] for item in ordered_aggregated if item["product_id"]]
        product_map = {
            p.id: p
            for p in Product.objects.filter(id__in=product_ids)
            .select_related("category")
            .prefetch_related("images")
        }

        most_ordered_list = []
        for idx, item in enumerate(ordered_aggregated):
            p = product_map.get(item["product_id"])
            if p:
                primary_img = p.images.filter(is_primary=True).first() or p.images.first()
                img_url = primary_img.image_url if primary_img else ""
                name = p.name
                slug = p.slug
                cat_name = p.category.name if p.category else "Wigs"
                price = float(p.price)
                stock = p.stock_quantity
                views = p.views_count
                in_stock = p.stock_quantity > 0
                prod_id = p.id
            else:
                sample_item = OrderItem.objects.filter(product_name=item["product_name"]).first()
                img_url = sample_item.product_image if sample_item else ""
                name = item["product_name"]
                slug = ""
                cat_name = "Wigs"
                price = float(item["total_revenue"] / item["units_sold"]) if item["units_sold"] else 0.0
                stock = 0
                views = 0
                in_stock = False
                prod_id = item["product_id"] or f"ordered-{idx}"

            most_ordered_list.append({
                "id": prod_id,
                "name": name,
                "slug": slug,
                "category_name": cat_name,
                "price": price,
                "primary_image": img_url,
                "units_sold": item["units_sold"] or 0,
                "total_revenue": float(item["total_revenue"] or 0),
                "orders_count": item["orders_count"] or 0,
                "views_count": views,
                "stock_quantity": stock,
                "is_in_stock": in_stock,
            })

        return Response({
            "most_viewed": most_viewed_list,
            "most_ordered": most_ordered_list,
        })


