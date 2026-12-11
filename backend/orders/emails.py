"""Customer-facing order email notifications."""

import logging
import smtplib
from decimal import Decimal

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

from orders.models import Order

logger = logging.getLogger(__name__)


def _format_ksh(amount: Decimal) -> str:
    formatted = f"{amount:,.2f}".rstrip("0").rstrip(".")
    return f"KSh {formatted}"


def send_order_confirmation_email(order: Order) -> bool:
    """Send an order receipt to the customer's checkout email."""
    order = Order.objects.prefetch_related("items").get(pk=order.pk)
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
        "tracking_url": f"{settings.FRONTEND_URL}/track",
        "support_email": "dallianltd@gmail.com",
    }

    from_email = settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER
    if not from_email:
        logger.error(
            "Could not send order confirmation for %s: no sender address is configured.",
            order.order_number,
        )
        return False

    subject = f"Order received — {order.order_number} | Dallian Luxe Hair"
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

    try:
        sent_count = email.send(fail_silently=False)
    except (OSError, smtplib.SMTPException):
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
