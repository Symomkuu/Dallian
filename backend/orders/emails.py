"""Customer-facing order email notifications."""

import logging
from decimal import Decimal
from urllib.parse import urlencode

from django.conf import settings
from django.core import signing
from django.core.mail import EmailMultiAlternatives
from django.template import TemplateDoesNotExist, TemplateSyntaxError
from django.template.loader import render_to_string

from orders.models import Order

logger = logging.getLogger(__name__)


def _format_ksh(amount: Decimal) -> str:
    formatted = f"{amount:,.2f}".rstrip("0").rstrip(".")
    return f"KSh {formatted}"


def create_order_tracking_token(order: Order) -> str:
    """Create a signed bearer token for an order's private tracking details."""
    return signing.dumps(str(order.public_tracking_id), salt="orders.order_tracking.v2")


def send_order_confirmation_email(order: Order) -> bool:
    """Send an order receipt to the customer's checkout email."""
    if settings.EMAIL_BACKEND == "django.core.mail.backends.console.EmailBackend":
        logger.warning(
            "Order confirmation for %s was not emailed: the console email backend is active.",
            order.order_number,
        )
        return False

    line_items = [
        {
            "item": item,
            "unit_price": _format_ksh(item.unit_price),
            "total_price": _format_ksh(item.total_price),
        }
        for item in order.items.all()
    ]
    tracking_token = create_order_tracking_token(order)
    context = {
        "order": order,
        "line_items": line_items,
        "subtotal": _format_ksh(order.subtotal),
        "delivery_fee": _format_ksh(order.delivery_fee),
        "discount_amount": _format_ksh(order.discount_amount),
        "total_amount": _format_ksh(order.total_amount),
        "delivery_location": ", ".join(
            part for part in (order.delivery_address, order.delivery_city) if part
        )
        or "To be confirmed",
        "tracking_url": (
            f"{settings.FRONTEND_URL}/track?"
            f"{urlencode({'order_number': order.order_number, 'tracking_token': tracking_token})}"
            "#order-status"
        ),
        "support_email": "dallianltd@gmail.com",
    }

    from_email = settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER
    if not from_email:
        logger.error(
            "Could not send order confirmation for %s: no sender address is configured.",
            order.order_number,
        )
        return False

    subject = f"Order received — {order.order_number} | Dallian Luxe"
    try:
        text_body = render_to_string(
            "orders/order_confirmation_email.txt",
            context,
        )
        html_body = render_to_string(
            "orders/order_confirmation_email.html",
            context,
        )
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_body,
            from_email=from_email,
            to=[order.customer_email],
            reply_to=["dallianltd@gmail.com"],
        )
        email.attach_alternative(html_body, "text/html")
        sent_count = email.send(fail_silently=False)
    except (OSError, TemplateDoesNotExist, TemplateSyntaxError):
        logger.exception(
            "Could not send order confirmation for %s to %s.",
            order.order_number,
            order.customer_email,
        )
        return False

    if sent_count != 1:
        logger.error(
            "Email backend did not send order confirmation for %s to %s.",
            order.order_number,
            order.customer_email,
        )
        return False

    return True


def send_new_order_notification_email(order: Order) -> bool:
    """Notify the store when a customer places an order."""
    if settings.EMAIL_BACKEND == "django.core.mail.backends.console.EmailBackend":
        logger.warning(
            "New order notification for %s was not emailed: the console email backend is active.",
            order.order_number,
        )
        return False

    from_email = settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER
    if not from_email:
        logger.error(
            "Could not send new order notification for %s: no sender address is configured.",
            order.order_number,
        )
        return False

    line_items = [
        {
            "item": item,
            "unit_price": _format_ksh(item.unit_price),
            "total_price": _format_ksh(item.total_price),
        }
        for item in order.items.all()
    ]
    delivery_location = ", ".join(
        part for part in (order.delivery_address, order.delivery_city) if part
    ) or "To be confirmed"
    context = {
        "order": order,
        "line_items": line_items,
        "delivery_location": delivery_location,
        "subtotal": _format_ksh(order.subtotal),
        "delivery_fee": _format_ksh(order.delivery_fee),
        "discount_amount": _format_ksh(order.discount_amount),
        "total_amount": _format_ksh(order.total_amount),
    }
    try:
        body = render_to_string(
            "orders/new_order_notification_email.txt",
            context,
        )
        email = EmailMultiAlternatives(
            subject=f"New order {order.order_number} | Dallian Luxe",
            body=body,
            from_email=from_email,
            to=["dallianltd@gmail.com"],
            reply_to=[order.customer_email],
        )
        email.attach_alternative(
            render_to_string("orders/new_order_notification_email.html", context),
            "text/html",
        )
        sent_count = email.send(fail_silently=False)
    except (OSError, TemplateDoesNotExist, TemplateSyntaxError):
        logger.exception(
            "Could not send new order notification for %s to dallianltd@gmail.com.",
            order.order_number,
        )
        return False

    if sent_count != 1:
        logger.error(
            "Email backend did not send new order notification for %s to dallianltd@gmail.com.",
            order.order_number,
        )
        return False

    return True
