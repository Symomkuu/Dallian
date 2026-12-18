"""Unit and integration tests for the orders app and checkout endpoints."""

from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle
from unittest.mock import patch

from catalog.models import Category, Product
from catalog.services import assign_slug
from orders.emails import (
    send_new_order_notification_email,
    send_order_confirmation_email,
)
from orders.models import Order, OrderItem, OrderStatus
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
                    "length": 24,
                }
            ],
        }

    def test_guest_checkout_succeeds(self):
        """Guests can place an order without any session cookie or CSRF token."""
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("order_number", response.data)
        self.assertEqual(response.data["customer_name"], "Amina Mwangi")
        self.assertEqual(response.data["status"], OrderStatus.PENDING)

        # Inventory was decremented from 10 to 8
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 8)

    def test_anonymous_checkout_is_rate_limited_before_order_and_email_creation(self):
        rates = {"checkout": "2/minute"}
        with patch.object(SimpleRateThrottle, "THROTTLE_RATES", rates):
            responses = [
                self.client.post(
                    "/api/orders/checkout/",
                    self._sample_payload(),
                    format="json",
                )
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

    def test_authenticated_checkout_is_not_affected_by_anonymous_throttle(self):
        rates = {"checkout": "2/minute"}
        with patch.object(SimpleRateThrottle, "THROTTLE_RATES", rates):
            access_token = str(RefreshToken.for_user(self.user).access_token)
            self.client.cookies[ACCESS_COOKIE] = access_token
            csrf_response = self.client.get("/api/auth/csrf/")
            csrf_token = csrf_response.data["csrfToken"]
            responses = [
                self.client.post(
                    "/api/orders/checkout/",
                    self._sample_payload(),
                    format="json",
                    HTTP_X_CSRFTOKEN=csrf_token,
                )
                for _ in range(3)
            ]

        self.assertEqual(
            [response.status_code for response in responses],
            [status.HTTP_201_CREATED] * 3,
        )
        self.assertEqual(Order.objects.count(), 3)

    def test_guest_checkout_sends_branded_order_confirmation(self):
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )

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
            f"https://dallian.online/track?order_number={response.data['order_number']}#order-status"
        )
        self.assertIn(tracking_url, confirmation.body)
        self.assertIn(f'href="{tracking_url}"', confirmation.alternatives[0].content)
        self.assertIn(
            'src="https://images.example.com/luxe-wig.jpg"',
            confirmation.alternatives[0].content,
        )

        notification = mail.outbox[1]
        self.assertEqual(notification.to, ["dallianltd@gmail.com"])
        self.assertIn(response.data["order_number"], notification.subject)
        self.assertIn("Amina Mwangi", notification.body)
        self.assertIn("amina@example.com", notification.body)
        self.assertIn("Luxury Silk Straight", notification.body)
        self.assertIn("KSh 50,300", notification.body)
        self.assertEqual(len(notification.alternatives), 1)
        self.assertIn("A customer has placed an order", notification.alternatives[0].content)
        self.assertIn(response.data["order_number"], notification.alternatives[0].content)
        self.assertIn("Luxury Silk Straight", notification.alternatives[0].content)
        self.assertIn("KSh 50,300", notification.alternatives[0].content)
        self.assertIn(
            'src="https://images.example.com/luxe-wig.jpg"',
            notification.alternatives[0].content,
        )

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

        with self.assertNumQueries(2):
            self.assertTrue(send_order_confirmation_email(order))
        confirmation_html = mail.outbox[-1].alternatives[0].content
        self.assertIn('src="https://images.example.com/wig-0.jpg"', confirmation_html)
        self.assertIn('src="https://images.example.com/wig-1.jpg"', confirmation_html)

        with self.assertNumQueries(2):
            self.assertTrue(send_new_order_notification_email(order))
        merchant_html = mail.outbox[-1].alternatives[0].content
        self.assertIn('src="https://images.example.com/wig-0.jpg"', merchant_html)
        self.assertIn('src="https://images.example.com/wig-1.jpg"', merchant_html)

    @patch("orders.emails.EmailMultiAlternatives.send", return_value=0)
    def test_checkout_succeeds_and_reports_when_email_is_not_sent(self, _mock_send):
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["confirmation_email_sent"])
        self.assertFalse(response.data["merchant_notification_email_sent"])
        self.assertEqual(Order.objects.count(), 1)

    def test_authenticated_checkout_links_user(self):
        """Authenticated users have their orders linked to their User account."""
        access_token = str(RefreshToken.for_user(self.user).access_token)
        self.client.cookies[ACCESS_COOKIE] = access_token

        # Get CSRF token
        csrf_resp = self.client.get("/api/auth/csrf/")
        csrf_token = csrf_resp.data["csrfToken"]

        payload = self._sample_payload()
        response = self.client.post(
            "/api/orders/checkout/",
            payload,
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        order = Order.objects.get(order_number=response.data["order_number"])
        self.assertEqual(order.user, self.user)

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
