import uuid

from django.db import migrations, models


def backfill_public_tracking_ids(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    database = schema_editor.connection.alias
    for order in Order.objects.using(database).filter(public_tracking_id__isnull=True).iterator():
        Order.objects.using(database).filter(pk=order.pk).update(
            public_tracking_id=uuid.uuid4()
        )


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="public_tracking_id",
            field=models.UUIDField(editable=False, null=True, unique=True),
        ),
        migrations.RunPython(backfill_public_tracking_ids, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="order",
            name="public_tracking_id",
            field=models.UUIDField(
                default=uuid.uuid4,
                editable=False,
                unique=True,
            ),
        ),
        migrations.AddField(
            model_name="order",
            name="checkout_idempotency_key",
            field=models.UUIDField(blank=True, editable=False, null=True, unique=True),
        ),
        migrations.AddField(
            model_name="order",
            name="checkout_request_hash",
            field=models.CharField(blank=True, max_length=64),
        ),
        migrations.AddField(
            model_name="order",
            name="confirmation_email_sent",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="order",
            name="merchant_notification_email_sent",
            field=models.BooleanField(default=False),
        ),
    ]
