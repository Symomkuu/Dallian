"""Unit and integration tests for the orders app and checkout endpoints."""

from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from html import unescape
from threading import Barrier
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core import signing
from django.core import mail
from django.core.cache import cache
from django.template import TemplateDoesNotExist
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient, APIRequestFactory
from rest_framework.throttling import SimpleRateThrottle
from unittest.mock import patch

from catalog.models import Category, Product, ProductColor, ProductImage, ProductSize
from catalog.services import assign_slug
from orders.emails import (
    create_order_tracking_token,
    send_new_order_notification_email,
    send_order_confirmation_email,
)
from orders.models import Order, OrderItem, OrderStatus
from orders.views import AnonymousCheckoutRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from users.cookies import ACCESS_COOKIE

User = get_user_model()


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    DEFAULT_FROM_EMAIL="orders@dallian.online",
    FRONTEND_URL="https://dallian.online",
)
class CheckoutTests(TestCase):
    def setUp(self):
        cache.clear()
        mail.outbox = []
        self.client = APIClient()
        self.category = Category(name="Human Hair Wigs")
        assign_slug(self.category)
        self.category.save()

        self.product = Product(
            name="Luxury Silk Straight",
            category=self.category,
            price=Decimal("25000.00"),
            stock_quantity=10,
            sku="WIG-TEST-001",
        )
        assign_slug(self.product)
        self.product.save()
        ProductImage.objects.create(
            product=self.product,
            image_url="https://res.cloudinary.com/dallian/catalog-wig.jpg",
            is_primary=True,
        )
        self.user = User.objects.create_user(
            email="jane@example.com",
            password="StrongPassword123!",
            full_name="Jane Doe",
            is_active=True,
        )

    def _sample_payload(self):
        return {
            "name": "Amina Mwangi",
            "email": "amina@example.com",
            "phone": "+254712345678",
            "delivery_method": "Nairobi Courier",
            "address": "Kilimani, Argwings Kodhek Rd, Apt 4B",
            "city": "Nairobi",
            "delivery_fee": "300.00",
            "payment_method": "mpesa",
            "items": [
                {
                    "product_id": str(self.product.id),
                    "product_name": self.product.name,
                    "product_image": "https://images.example.com/luxe-wig.jpg",
                    "unit_price": "25000.00",
                    "quantity": 2,
                    "size": "Medium",
                    "color": "Natural Black",
                    "length": 24,
                    "cap_type": "13x4 Lace Front",
                }
            ],
        }

    def _post_checkout(self, payload=None, idempotency_key=None, **extra):
        return self.client.post(
            "/api/orders/checkout/",
            payload or self._sample_payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY=idempotency_key or str(uuid4()),
            **extra,
        )

    def test_guest_checkout_succeeds(self):
        """Guests can place an order without any session cookie or CSRF token."""
        response = self._post_checkout()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("order_number", response.data)
        self.assertEqual(response.data["customer_name"], "Amina Mwangi")
        self.assertEqual(response.data["status"], OrderStatus.PENDING)

        # Inventory was decremented from 10 to 8
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)

    def test_checkout_requires_an_idempotency_key(self):
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Order.objects.count(), 0)

    def test_checkout_preflight_allows_idempotency_header(self):
        response = self.client.options(
            "/api/orders/checkout/",
            HTTP_ORIGIN="http://localhost:3000",
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS="content-type,idempotency-key",
        )

        self.assertIn(
            "idempotency-key",
            response["access-control-allow-headers"].lower(),
        )

    def test_anonymous_checkout_is_rate_limited_before_order_and_email_creation(self):
        rates = {"checkout": "2/minute"}
        with patch.object(SimpleRateThrottle, "THROTTLE_RATES", rates):
            responses = [
                self._post_checkout()
                for _ in range(3)
            ]

        self.assertEqual(
            [response.status_code for response in responses],
            [
                status.HTTP_201_CREATED,
                status.HTTP_201_CREATED,
                status.HTTP_429_TOO_MANY_REQUESTS,
            ],
        )
        self.assertEqual(Order.objects.count(), 2)
        self.assertEqual(len(mail.outbox), 4)

    def test_anonymous_checkout_throttle_reserves_slots_atomically(self):
        cache.clear()
        factory = APIRequestFactory()
        barrier = Barrier(8)

        def reserve_slot():
            request = factory.post("/api/orders/checkout/", {})
            request.user = AnonymousUser()
            request.META["REMOTE_ADDR"] = "203.0.113.25"
            throttle = AnonymousCheckoutRateThrottle()
            barrier.wait()
            return throttle.allow_request(request, None)

        with patch.object(SimpleRateThrottle, "THROTTLE_RATES", {"checkout": "2/minute"}):
            with ThreadPoolExecutor(max_workers=8) as executor:
                decisions = list(executor.map(lambda _index: reserve_slot(), range(8)))

        self.assertEqual(sum(decisions), 2)

    def test_authenticated_checkout_is_not_affected_by_anonymous_throttle(self):
        rates = {"checkout": "2/minute"}
        with patch.object(SimpleRateThrottle, "THROTTLE_RATES", rates):
            access_token = str(RefreshToken.for_user(self.user).access_token)
            self.client.cookies[ACCESS_COOKIE] = access_token
            csrf_response = self.client.get("/api/auth/csrf/")
            csrf_token = csrf_response.data["csrfToken"]
            responses = [
                self._post_checkout(HTTP_X_CSRFTOKEN=csrf_token)
                for _ in range(3)
            ]

        self.assertEqual(
            [response.status_code for response in responses],
            [status.HTTP_201_CREATED] * 3,
        )
        self.assertEqual(Order.objects.count(), 3)

    def test_guest_checkout_sends_branded_order_confirmation(self):
        response = self._post_checkout()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["confirmation_email_sent"])
        self.assertTrue(response.data["merchant_notification_email_sent"])
        self.assertEqual(len(mail.outbox), 2)

        confirmation = mail.outbox[0]
        self.assertEqual(confirmation.to, ["amina@example.com"])
        self.assertIn(response.data["order_number"], confirmation.subject)
        self.assertIn("Luxury Silk Straight", confirmation.body)
        self.assertIn("KSh 50,000", confirmation.body)
        self.assertIn("KSh 50,300", confirmation.body)
        self.assertEqual(len(confirmation.alternatives), 1)
        self.assertIn("DALLIAN LUXE", confirmation.alternatives[0].content)
        self.assertIn("KSh 50,300", confirmation.alternatives[0].content)
        tracking_url = (
            f"https://dallian.online/track?order_number={response.data['order_number']}"
        )
        self.assertIn(tracking_url, confirmation.body)
        self.assertIn("#order-status", confirmation.body)
        self.assertIn(tracking_url, confirmation.alternatives[0].content)
        self.assertIn("#order-status", confirmation.alternatives[0].content)
        html_confirmation = unescape(confirmation.alternatives[0].content)
        tracking_link = next(
            part for part in html_confirmation.split('"')
            if part.startswith(tracking_url)
        )
        tracking_token = parse_qs(urlsplit(tracking_link).query)["tracking_token"][0]
        self.assertEqual(
            self.client.get(
                "/api/orders/track/",
                {"order_number": response.data["order_number"]},
            ).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.get(
                "/api/orders/track/",
                {
                    "order_number": response.data["order_number"],
                    "tracking_token": tracking_token,
                },
            ).status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.get(
                "/api/orders/track/",
                {
                    "order_number": response.data["order_number"],
                    "contact": "amina@example.com",
                },
            ).status_code,
            status.HTTP_200_OK,
        )
        token_response = self.client.get(
            "/api/orders/track/",
            {
                "order_number": response.data["order_number"],
                "tracking_token": tracking_token,
            },
        )
        self.assertNotIn("customer_email", token_response.data)
        self.assertNotIn("customer_phone", token_response.data)
        self.assertNotIn("payment_reference", token_response.data)
        self.assertNotIn("staff_notes", token_response.data)
        self.assertIn("tracking_token", response.data)
        invalid_tracking_token = signing.dumps("DLH-00000", salt="orders.invalid")
        self.assertEqual(
            self.client.get(
                "/api/orders/track/",
                {
                    "order_number": response.data["order_number"],
                    "tracking_token": invalid_tracking_token,
                },
            ).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertIn(
            'src="https://res.cloudinary.com/dallian/catalog-wig.jpg"',
            confirmation.alternatives[0].content,
        )
        self.assertNotIn("images.example.com", confirmation.alternatives[0].content)

        notification = mail.outbox[1]
        self.assertEqual(notification.to, ["dallianltd@gmail.com"])
        self.assertIn(response.data["order_number"], notification.subject)
        self.assertIn("Amina Mwangi", notification.body)
        self.assertIn("amina@example.com", notification.body)
        self.assertIn("Luxury Silk Straight", notification.body)
        self.assertIn("Size: Medium", notification.body)
        self.assertIn("Colour: Natural Black", notification.body)
        self.assertIn("Length: 24 in", notification.body)
        self.assertIn("13x4 Lace Front", notification.body)
        self.assertIn("KSh 50,300", notification.body)
        self.assertEqual(len(notification.alternatives), 1)
        self.assertIn("A customer has placed an order", notification.alternatives[0].content)
        self.assertIn(response.data["order_number"], notification.alternatives[0].content)
        self.assertIn("Luxury Silk Straight", notification.alternatives[0].content)
        self.assertIn("KSh 50,300", notification.alternatives[0].content)
        self.assertIn(
            'src="https://res.cloudinary.com/dallian/catalog-wig.jpg"',
            notification.alternatives[0].content,
        )
        self.assertNotIn("images.example.com", notification.alternatives[0].content)

    def test_selected_color_images_are_snapshotted_for_order_and_emails(self):
        red_image = ProductImage.objects.create(
            product=self.product,
            image_url="https://res.cloudinary.com/dallian/wine-red.jpg",
        )
        ProductColor.objects.create(
            product=self.product,
            name="Wine Red",
            image=red_image,
        )
        ProductColor.objects.create(
            product=self.product,
            name="Honey Blonde",
            image_url="https://res.cloudinary.com/dallian/honey-blonde.jpg",
        )
        ProductColor.objects.create(
            product=self.product,
            name="Natural Black",
        )

        payload = self._sample_payload()
        item_template = payload["items"][0]
        payload["items"] = [
            {**item_template, "color": color, "quantity": 1}
            for color in ("Wine Red", "Honey Blonde", "Natural Black")
        ]
        response = self._post_checkout(payload)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        images_by_color = {
            item["selected_color"]: item["product_image"]
            for item in response.data["items"]
        }
        self.assertEqual(
            images_by_color,
            {
                "Wine Red": "https://res.cloudinary.com/dallian/wine-red.jpg",
                "Honey Blonde": "https://res.cloudinary.com/dallian/honey-blonde.jpg",
                "Natural Black": "https://res.cloudinary.com/dallian/catalog-wig.jpg",
            },
        )
        for email in mail.outbox:
            html_body = email.alternatives[0].content
            for image_url in images_by_color.values():
                self.assertIn(f'src="{image_url}"', html_body)
            self.assertNotIn("images.example.com", html_body)

    def test_checkout_uses_selected_variant_price_over_submitted_base_price(self):
        ProductColor.objects.create(
            product=self.product,
            name="Wine Red",
            price=Decimal("31000.00"),
        )
        ProductColor.objects.create(
            product=self.product,
            name="Natural Black",
            price=Decimal("30000.00"),
        )
        ProductSize.objects.create(
            product=self.product,
            name="Medium",
            price=Decimal("35000.00"),
        )

        payload = self._sample_payload()
        item_template = payload["items"][0]
        payload["items"] = [
            {
                **item_template,
                "color": "Wine Red",
                "size": "",
                "price": "25000.00",
                "quantity": 1,
            },
            {
                **item_template,
                "color": "Natural Black",
                "size": "Medium",
                "price": "25000.00",
                "quantity": 1,
            },
        ]
        response = self._post_checkout(payload)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            [item["unit_price"] for item in response.data["items"]],
            ["31000.00", "35000.00"],
        )
        self.assertEqual(Order.objects.get().total_amount, Decimal("66300.00"))

    def test_order_email_images_use_prefetched_item_snapshots(self):
        order = Order.objects.create(
            customer_name="Amina Mwangi",
            customer_email="amina@example.com",
            customer_phone="+254712345678",
        )
        OrderItem.objects.bulk_create(
            [
                OrderItem(
                    order=order,
                    product=self.product,
                    product_name=self.product.name,
                    product_image=f"https://images.example.com/wig-{index}.jpg",
                    unit_price=Decimal("25000.00"),
                    quantity=1,
                    total_price=Decimal("25000.00"),
                )
                for index in range(2)
            ]
        )

        with self.assertNumQueries(1):
            self.assertTrue(send_order_confirmation_email(order))
        confirmation_html = mail.outbox[-1].alternatives[0].content
        self.assertIn('src="https://images.example.com/wig-0.jpg"', confirmation_html)
        self.assertIn('src="https://images.example.com/wig-1.jpg"', confirmation_html)

        with self.assertNumQueries(1):
            self.assertTrue(send_new_order_notification_email(order))
        merchant_html = mail.outbox[-1].alternatives[0].content
        self.assertIn('src="https://images.example.com/wig-0.jpg"', merchant_html)
        self.assertIn('src="https://images.example.com/wig-1.jpg"', merchant_html)

    @patch("orders.emails.EmailMultiAlternatives.send", return_value=0)
    def test_checkout_succeeds_and_reports_when_email_is_not_sent(self, _mock_send):
        response = self._post_checkout()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["confirmation_email_sent"])
        self.assertFalse(response.data["merchant_notification_email_sent"])
        self.assertEqual(Order.objects.count(), 1)

    def test_checkout_retry_with_same_idempotency_key_reuses_order(self):
        key = str(uuid4())
        first_response = self._post_checkout(idempotency_key=key)
        second_response = self._post_checkout(idempotency_key=key)

        self.assertEqual(first_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(first_response.data["order_number"], second_response.data["order_number"])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 2)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)

    def test_idempotency_key_cannot_be_reused_for_a_different_payload(self):
        key = str(uuid4())
        self.assertEqual(
            self._post_checkout(idempotency_key=key).status_code,
            status.HTTP_201_CREATED,
        )

        changed_payload = self._sample_payload()
        changed_payload["email"] = "different@example.com"
        response = self._post_checkout(changed_payload, idempotency_key=key)

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 2)

    def test_email_template_failure_does_not_hide_order_and_retry_recovers_it(self):
        key = str(uuid4())
        with patch(
            "orders.emails.render_to_string",
            side_effect=TemplateDoesNotExist("email template unavailable"),
        ):
            first_response = self._post_checkout(idempotency_key=key)

        self.assertEqual(first_response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(first_response.data["confirmation_email_sent"])
        self.assertFalse(first_response.data["merchant_notification_email_sent"])
        self.assertEqual(Order.objects.count(), 1)

        retry_response = self._post_checkout(idempotency_key=key)
        self.assertEqual(retry_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(retry_response.data["order_number"], first_response.data["order_number"])
        self.assertTrue(retry_response.data["confirmation_email_sent"])
        self.assertTrue(retry_response.data["merchant_notification_email_sent"])
        self.assertEqual(Order.objects.count(), 1)

    def test_tracking_token_is_invalidated_when_order_is_deleted(self):
        order = Order.objects.create(
            order_number="DLH-12345",
            customer_name="Amina Mwangi",
            customer_email="amina@example.com",
            customer_phone="+254712345678",
        )
        token = create_order_tracking_token(order)
        order.delete()
        Order.objects.create(
            order_number="DLH-12345",
            customer_name="Another Customer",
            customer_email="another@example.com",
            customer_phone="+254700000000",
        )

        response = self.client.get(
            "/api/orders/track/",
            {"order_number": "DLH-12345", "tracking_token": token},
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_legacy_tracking_token_requires_contact_verification(self):
        order = Order.objects.create(
            customer_name="Amina Mwangi",
            customer_email="amina@example.com",
            customer_phone="+254712345678",
        )
        legacy_token = signing.dumps(
            order.order_number,
            salt="orders.order_tracking",
        )

        anonymous_response = self.client.get(
            "/api/orders/track/",
            {"order_number": order.order_number, "tracking_token": legacy_token},
        )
        verified_response = self.client.get(
            "/api/orders/track/",
            {
                "order_number": order.order_number,
                "contact": order.customer_email,
                "tracking_token": legacy_token,
            },
        )

        self.assertEqual(anonymous_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(verified_response.status_code, status.HTTP_200_OK)

    def test_plain_text_emails_do_not_html_escape_customer_content(self):
        payload = self._sample_payload()
        payload["name"] = "Amina & Sons"
        self._post_checkout(payload)

        self.assertIn("Amina & Sons", mail.outbox[0].body)
        self.assertIn("Amina & Sons", mail.outbox[1].body)
        self.assertNotIn("Amina &amp; Sons", mail.outbox[0].body)
        self.assertNotIn("Amina &amp; Sons", mail.outbox[1].body)
        self.assertIn("Amina &amp; Sons", mail.outbox[0].alternatives[0].content)

    def test_authenticated_checkout_links_user(self):
        """Authenticated users have their orders linked to their User account."""
        access_token = str(RefreshToken.for_user(self.user).access_token)
        self.client.cookies[ACCESS_COOKIE] = access_token

        # Get CSRF token
        csrf_resp = self.client.get("/api/auth/csrf/")
        csrf_token = csrf_resp.data["csrfToken"]

        payload = self._sample_payload()
        response = self._post_checkout(payload, HTTP_X_CSRFTOKEN=csrf_token)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        order = Order.objects.get(order_number=response.data["order_number"])
        self.assertEqual(order.user, self.user)

    def test_order_detail_requires_authenticated_order_owner(self):
        order = Order.objects.create(
            customer_name="Amina Mwangi",
            customer_email=self.user.email,
            customer_phone="+254712345678",
        )

        anonymous_response = self.client.get(f"/api/orders/{order.order_number}/")
        self.assertEqual(anonymous_response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user)
        owner_response = self.client.get(f"/api/orders/{order.order_number}/")
        self.assertEqual(owner_response.status_code, status.HTTP_200_OK)
        self.assertNotIn("staff_notes", owner_response.data)

        other_user = User.objects.create_user(
            email="another@example.com",
            password="StrongPassword123!",
            full_name="Another Customer",
        )
        self.client.force_authenticate(user=other_user)
        other_response = self.client.get(f"/api/orders/{order.order_number}/")
        self.assertEqual(other_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cookie_without_csrf_does_not_403(self):
        """If a user has an auth cookie but CSRF is missing or mismatched during checkout,
        it does NOT return 403 Forbidden; it safely processes as a guest order."""
        access_token = str(RefreshToken.for_user(self.user).access_token)
        self.client.cookies[ACCESS_COOKIE] = access_token

        payload = self._sample_payload()
        # No HTTP_X_CSRFTOKEN sent!
        response = self.client.post(
            "/api/orders/checkout/",
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=str(uuid4()),
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("order_number", response.data)

    def test_csrf_endpoints(self):
        """Verify /api/auth/csrf/ and /api/auth/me/ return csrfToken."""
        # 1. /api/auth/csrf/
        resp = self.client.get("/api/auth/csrf/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("csrfToken", resp.data)

        # 2. /api/auth/me/
        access_token = str(RefreshToken.for_user(self.user).access_token)
        self.client.cookies[ACCESS_COOKIE] = access_token
        me_resp = self.client.get("/api/auth/me/")
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertIn("csrfToken", me_resp.data)
