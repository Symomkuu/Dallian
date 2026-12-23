"""Database-backed tests for the catalog app.

Run with:  python manage.py test catalog
"""

from datetime import timedelta
from unittest import mock

from django.core.exceptions import ValidationError
from django.contrib.admin.sites import AdminSite
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError, QuerySet
from django.test import RequestFactory, TestCase

from catalog.admin import CategoryAdmin, ProductAdmin
from catalog.models import Category, HairStyle, Product, ProductImage, ProductType
from catalog.serializers import CategoryAdminSerializer, ProductAdminSerializer
from catalog.services import (
    add_product_image,
    assign_slug,
    delete_product_image,
    generate_unique_slug,
    set_primary_image,
)


def make_category(name="Lace Front", **extra):
    """Create and save a Category with a generated slug."""
    category = Category(name=name, **extra)
    assign_slug(category)
    category.save()
    return category


def make_hairstyle(name="Body Wave", **extra):
    """Create and save a HairStyle with a generated slug."""
    hairstyle = HairStyle(name=name, **extra)
    assign_slug(hairstyle)
    hairstyle.save()
    return hairstyle


def make_product(name="Body Wave Wig", price=15000, **extra):
    """Create and save a Product, with a Category created if none is given."""
    category = extra.pop("category", None) or make_category()
    product = Product(name=name, price=price, category=category, **extra)
    assign_slug(product)
    product.save()
    return product


# ----------------------------------------------------------------- slugs


class SlugGenerationTests(TestCase):
    """generate_unique_slug and assign_slug."""

    def test_slug_is_generated_from_the_name(self):
        """A plain name becomes a plain slug."""
        self.assertEqual(generate_unique_slug(Category, "Lace Front"), "lace-front")

    def test_collision_appends_a_counter(self):
        """A taken slug gets -2, -3 and so on."""
        make_category(name="Lace Front")
        self.assertEqual(generate_unique_slug(Category, "Lace Front"), "lace-front-2")
        make_category(name="Lace Front Two", slug="lace-front-2")
        self.assertEqual(generate_unique_slug(Category, "Lace Front"), "lace-front-3")

    def test_long_name_is_truncated_with_room_for_a_suffix(self):
        """A very long name still fits in the slug field, even with a counter appended."""
        long_name = "Wig " * 100
        slug = generate_unique_slug(Category, long_name)
        self.assertLessEqual(len(slug), 255)
        make_category(name=long_name, slug=slug)
        second_slug = generate_unique_slug(Category, long_name)
        self.assertNotEqual(slug, second_slug)
        self.assertLessEqual(len(second_slug), 255)

    def test_assign_slug_does_not_overwrite_an_existing_slug(self):
        """Renaming a saved object doesn't change its slug."""
        category = make_category(name="Lace Front")
        original_slug = category.slug
        category.name = "Renamed"
        assign_slug(category)
        self.assertEqual(category.slug, original_slug)


# -------------------------------------------------------------- category


class CategoryModelTests(TestCase):
    """Category rules: unique name, protection from deletion while in use."""

    def test_name_is_unique_ignoring_case(self):
        """'Lace Front' and 'LACE FRONT' can't both exist."""
        make_category(name="Lace Front")
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_category(name="LACE FRONT")

    def test_same_category_name_can_be_used_for_different_product_types(self):
        make_category(name="Accessories")
        clothing_category = make_category(
            name="Accessories",
            product_type=ProductType.CLOTHING,
        )
        self.assertEqual(clothing_category.product_type, ProductType.CLOTHING)

    def test_category_in_use_cannot_be_deleted(self):
        """A category with a product can only be deactivated, not deleted."""
        category = make_category()
        make_product(category=category)
        with self.assertRaises(ProtectedError):
            category.delete()

    def test_unused_category_can_be_deleted(self):
        """A category with no products deletes normally."""
        category = make_category()
        category.delete()
        self.assertFalse(Category.objects.filter(pk=category.pk).exists())

    def test_category_type_cannot_change_while_products_use_it(self):
        category = make_category()
        make_product(category=category)

        category.product_type = ProductType.CLOTHING
        with self.assertRaises(ValidationError) as error:
            category.full_clean()

        self.assertIn("product_type", error.exception.message_dict)

    def test_category_type_can_change_when_unused(self):
        category = make_category()
        category.product_type = ProductType.CLOTHING

        category.full_clean()
        self.assertEqual(category.product_type, ProductType.CLOTHING)

    def test_category_admin_form_rejects_type_change_with_products(self):
        category = make_category()
        make_product(category=category)
        admin = CategoryAdmin(Category, AdminSite())
        form_class = admin.get_form(RequestFactory().get("/admin/catalog/category/"), category)
        form = form_class(
            data={
                "name": category.name,
                "product_type": ProductType.CLOTHING,
                "image_url": "",
                "seo_name": "",
                "seo_description": "",
                "is_active": "on",
                "sort_order": "0",
            },
            instance=category,
        )

        self.assertFalse(form.is_valid())
        self.assertIn("product_type", form.errors)

    def test_category_serializer_rejects_type_change_with_products(self):
        category = make_category()
        make_product(category=category)
        serializer = CategoryAdminSerializer(
            category,
            data={"product_type": ProductType.CLOTHING},
            partial=True,
        )

        self.assertFalse(serializer.is_valid())
        self.assertIn("product_type", serializer.errors)

    def test_category_serializer_allows_unchanged_type_edits_with_products(self):
        category = make_category()
        make_product(category=category)
        serializer = CategoryAdminSerializer(
            category,
            data={"name": "Renamed Category"},
            partial=True,
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_category_serializer_allows_type_change_when_unused(self):
        category = make_category()
        serializer = CategoryAdminSerializer(
            category,
            data={"product_type": ProductType.CLOTHING},
            partial=True,
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)


# --------------------------------------------------------------- hairstyle


class HairStyleModelTests(TestCase):
    """HairStyle rules: unique name, protection from deletion while in use, optional on products."""

    def test_name_is_unique_ignoring_case(self):
        """'Body Wave' and 'body wave' can't both exist."""
        make_hairstyle(name="Body Wave")
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_hairstyle(name="body wave")

    def test_hairstyle_in_use_cannot_be_deleted(self):
        """A hairstyle with a product can only be deactivated, not deleted."""
        hairstyle = make_hairstyle()
        make_product(hairstyle=hairstyle)
        with self.assertRaises(ProtectedError):
            hairstyle.delete()

    def test_product_can_be_created_without_a_hairstyle(self):
        """HairStyle is optional on a product."""
        product = make_product()
        self.assertIsNone(product.hairstyle)


# ---------------------------------------------------------------- product


class ProductModelTests(TestCase):
    """Product rules: price, previous price, and SKU uniqueness."""

    def test_model_validation_rejects_category_of_another_type(self):
        category = make_category(product_type=ProductType.WIG)
        product = Product(
            name="Summer Dress",
            product_type=ProductType.CLOTHING,
            category=category,
            price=5000,
        )

        with self.assertRaises(ValidationError) as error:
            product.full_clean(exclude=("slug",))

        self.assertIn("category", error.exception.message_dict)

    @staticmethod
    def test_model_validation_accepts_matching_category_type():
        category = make_category(product_type=ProductType.CLOTHING)
        product = Product(
            name="Summer Dress",
            product_type=ProductType.CLOTHING,
            category=category,
            price=5000,
        )

        product.full_clean(exclude=("slug",))

    def test_product_admin_form_rejects_category_of_another_type(self):
        category = make_category(product_type=ProductType.WIG)
        admin = ProductAdmin(Product, AdminSite())
        form_class = admin.get_form(RequestFactory().get("/admin/catalog/product/add/"))
        form = form_class(
            data={
                "name": "Summer Dress",
                "product_type": ProductType.CLOTHING,
                "category": str(category.pk),
                "hairstyle": "",
                "sku": "",
                "description": "",
                "price": "5000.00",
                "previous_price": "",
                "stock_quantity": "3",
                "views_count": "0",
                "is_active": "on",
                "is_featured": "",
            }
        )

        self.assertFalse(form.is_valid())
        self.assertIn("category", form.errors)

    def test_product_category_must_match_its_type(self):
        """A wig category cannot be assigned to a clothing product."""
        category = make_category()
        serializer = ProductAdminSerializer(
            data={
                "name": "Summer Dress",
                "product_type": ProductType.CLOTHING,
                "category": category.pk,
                "price": "5000.00",
                "stock_quantity": 3,
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn("category", serializer.errors)

    def test_dashboard_serializer_creates_a_clothing_product(self):
        """The staff product API accepts the clothing product type."""
        category = make_category(product_type=ProductType.CLOTHING)
        serializer = ProductAdminSerializer(
            data={
                "name": "Summer Dress",
                "product_type": ProductType.CLOTHING,
                "category": category.pk,
                "price": "5000.00",
                "stock_quantity": 3,
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save()
        self.assertEqual(product.product_type, ProductType.CLOTHING)

    def test_public_category_list_can_filter_by_type(self):
        """The storefront category endpoint defaults to wig-specific categories."""
        wig_category = make_category(name="Lace Front")
        clothing_category = make_category(
            name="Dresses",
            product_type=ProductType.CLOTHING,
        )

        wig_response = self.client.get("/api/store/categories/")
        clothing_response = self.client.get(
            "/api/store/categories/?product_type=clothing"
        )

        self.assertEqual(
            [item["id"] for item in wig_response.json()],
            [wig_category.pk],
        )
        self.assertEqual(
            [item["id"] for item in clothing_response.json()],
            [clothing_category.pk],
        )

    def test_public_product_list_can_filter_by_type(self):
        """The storefront API returns only the requested product type."""
        wig_category = make_category()
        clothing_category = make_category(
            name="Dresses",
            product_type=ProductType.CLOTHING,
        )
        clothing = make_product(
            name="Summer Dress",
            category=clothing_category,
            product_type=ProductType.CLOTHING,
        )
        make_product(name="Body Wave Wig", category=wig_category)

        response = self.client.get("/api/store/products/?product_type=clothing")

        self.assertEqual(response.status_code, 200)
        products = response.json()["results"]
        self.assertEqual([item["id"] for item in products], [clothing.pk])
        self.assertEqual(products[0]["product_type"], ProductType.CLOTHING)

    def test_public_product_list_defaults_to_newest_first_for_each_product_type(self):
        """New wigs and clothing appear first in their storefront listings."""
        for product_type in ProductType.values:
            with self.subTest(product_type=product_type):
                category = make_category(
                    name=f"{product_type.title()} Category",
                    product_type=product_type,
                )
                older = make_product(
                    name=f"Older {product_type}",
                    category=category,
                    product_type=product_type,
                )
                newer = make_product(
                    name=f"Newer {product_type}",
                    category=category,
                    product_type=product_type,
                )
                Product.objects.filter(pk=older.pk).update(
                    created_at=older.created_at - timedelta(days=1)
                )

                response = self.client.get(
                    f"/api/store/products/?product_type={product_type}"
                )

                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    [item["id"] for item in response.json()["results"]],
                    [newer.pk, older.pk],
                )

    def test_price_must_be_above_zero(self):
        """A zero or negative price is rejected by the database."""
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_product(price=0)

    def test_previous_price_must_be_higher_than_the_price(self):
        """previous_price equal to or below price is rejected."""
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_product(price=1000, previous_price=1000)

    def test_previous_price_above_the_price_is_allowed(self):
        """A previous_price higher than price is accepted."""
        product = make_product(price=1000, previous_price=1500)
        self.assertEqual(product.previous_price, 1500)

    def test_previous_price_can_be_left_blank(self):
        """A product with no discount has no previous_price."""
        product = make_product()
        self.assertIsNone(product.previous_price)

    def test_blank_skus_can_repeat(self):
        """Multiple products can each have no SKU."""
        category = make_category()
        make_product(name="A", category=category)
        make_product(name="B", category=category)  # both have sku=""

    def test_real_skus_must_be_unique(self):
        """Two products can't share a real SKU."""
        category = make_category()
        make_product(name="A", sku="WIG-001", category=category)
        with self.assertRaises(IntegrityError), transaction.atomic():
            make_product(name="B", sku="WIG-001", category=category)


# --------------------------------------------------------- product images


class ProductImageServiceTests(TestCase):
    """add_product_image, set_primary_image and delete_product_image."""

    def setUp(self):
        """Create a product to attach images to."""
        self.product = make_product()

    def test_first_image_becomes_primary_automatically(self):
        """The first image added to a product is made primary."""
        image = add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        self.assertTrue(image.is_primary)

    def test_second_image_is_not_primary_by_default(self):
        """A later image doesn't take over as primary unless asked."""
        add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        second = add_product_image(self.product, image_url="https://res.cloudinary.com/x/b.jpg")
        self.assertFalse(second.is_primary)

    def test_adding_a_primary_image_demotes_the_old_one(self):
        """Explicitly adding a primary image demotes the current one."""
        first = add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        add_product_image(
            self.product, image_url="https://res.cloudinary.com/x/b.jpg", is_primary=True
        )
        first.refresh_from_db()
        self.assertFalse(first.is_primary)

    def test_set_primary_image_swaps_the_flag(self):
        """set_primary_image moves the primary flag to the given image."""
        first = add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        second = add_product_image(self.product, image_url="https://res.cloudinary.com/x/b.jpg")
        set_primary_image(second)
        first.refresh_from_db()
        second.refresh_from_db()
        self.assertFalse(first.is_primary)
        self.assertTrue(second.is_primary)

    def test_deleting_the_primary_image_promotes_the_next_one(self):
        """Deleting the primary image promotes the next by sort order."""
        first = add_product_image(
            self.product, image_url="https://res.cloudinary.com/x/a.jpg", sort_order=1
        )
        second = add_product_image(
            self.product, image_url="https://res.cloudinary.com/x/b.jpg", sort_order=2
        )
        delete_product_image(first)
        second.refresh_from_db()
        self.assertTrue(second.is_primary)

    def test_deleting_a_non_primary_image_leaves_the_primary_alone(self):
        """Deleting a non-primary image doesn't change which image is primary."""
        first = add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        second = add_product_image(self.product, image_url="https://res.cloudinary.com/x/b.jpg")
        delete_product_image(second)
        first.refresh_from_db()
        self.assertTrue(first.is_primary)

    def test_only_one_primary_image_is_allowed_at_the_database_level(self):
        """Creating a second primary image outside the service is rejected."""
        ProductImage.objects.create(
            product=self.product,
            image_url="https://res.cloudinary.com/x/a.jpg",
            is_primary=True,
        )
        with self.assertRaises(IntegrityError), transaction.atomic():
            ProductImage.objects.create(
                product=self.product,
                image_url="https://res.cloudinary.com/x/b.jpg",
                is_primary=True,
            )

    def test_adding_an_image_locks_the_product_row(self):
        """Concurrent uploads for one product are serialized by a product row lock."""
        with mock.patch.object(
            QuerySet, "select_for_update", autospec=True, side_effect=QuerySet.select_for_update
        ) as select_for_update:
            add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        self.assertTrue(
            any(call.args[0].model is Product for call in select_for_update.call_args_list)
        )

    def test_deleting_a_product_deletes_its_images(self):
        """Images are removed when their product is deleted."""
        add_product_image(self.product, image_url="https://res.cloudinary.com/x/a.jpg")
        self.product.delete()
        self.assertEqual(ProductImage.objects.count(), 0)


class ProductColorSerializerTests(TestCase):
    """ProductAdminSerializer color variant image linking."""

    def test_color_variant_accepts_blank_or_null_image_url_and_linked_image(self):
        category = make_category()
        serializer = ProductAdminSerializer(
            data={
                "name": "Silky Straight Wig",
                "product_type": ProductType.WIG,
                "category": category.pk,
                "price": "18000.00",
                "stock_quantity": 5,
                "colors": [
                    {
                        "name": "Natural Black",
                        "hex_code": "#0B0B0B",
                        "image_url": None,
                        "stock_quantity": 3,
                    },
                    {
                        "name": "Honey Blonde",
                        "hex_code": "#D99B26",
                        "image_url": "https://res.cloudinary.com/x/honey.jpg",
                        "stock_quantity": 2,
                    },
                ],
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        product = serializer.save()
        colors = list(product.colors.order_by("id"))
        self.assertEqual(len(colors), 2)
        self.assertEqual(colors[0].image_url, "")
        self.assertEqual(colors[1].image_url, "https://res.cloudinary.com/x/honey.jpg")
