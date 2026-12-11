"""Unit and integration tests for the orders app and checkout endpoints."""

from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient
from unittest.mock import patch

from catalog.models import Category, Product
from catalog.services import assign_slug
from orders.models import Order, OrderStatus
from rest_framework_simplejwt.tokens import RefreshToken
from users.cookies import ACCESS_COOKIE

User = get_user_model()


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    DEFAULT_FROM_EMAIL="orders@dallian.online",
)
class CheckoutTests(TestCase):
    def setUp(self):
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

    def test_guest_checkout_sends_branded_order_confirmation(self):
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["confirmation_email_sent"])
        self.assertEqual(len(mail.outbox), 1)

        confirmation = mail.outbox[0]
        self.assertEqual(confirmation.to, ["amina@example.com"])
        self.assertIn(response.data["order_number"], confirmation.subject)
        self.assertIn("Luxury Silk Straight", confirmation.body)
        self.assertIn("KSh 50,000", confirmation.body)
        self.assertIn("KSh 50,300", confirmation.body)
        self.assertEqual(len(confirmation.alternatives), 1)
        self.assertIn("DALLIAN LUXE HAIR", confirmation.alternatives[0].content)
        self.assertIn("KSh 50,300", confirmation.alternatives[0].content)

    @patch("orders.emails.EmailMultiAlternatives.send", return_value=0)
    def test_checkout_succeeds_and_reports_when_email_is_not_sent(self, _mock_send):
        response = self.client.post(
            "/api/orders/checkout/",
            self._sample_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["confirmation_email_sent"])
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
