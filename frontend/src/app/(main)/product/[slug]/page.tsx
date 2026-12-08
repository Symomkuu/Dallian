import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { API_BASE_URL, formatProductFromBackend, type StoreProductDetail } from '@/utils/api';
import { brand } from '@/data/brand';
import { jsonLd } from '@/utils/seo';

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_SITE_URL
    : 'https://dallian.online'
).replace(/\/+$/, '');

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getProduct(slug: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/store/products/${slug}/`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data: StoreProductDetail = await res.json();
    return formatProductFromBackend(data);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: { absolute: `Product | ${brand.name}` },
      description: `Explore products from ${brand.name}, with delivery across Kenya.`,
    };
  }

  const title = `${product.name} | ${brand.name} Nairobi`;
  const productTypeLabel = product.productType === 'clothing' ? 'clothing' : 'wig';
  const description = product.description
    ? product.description.length > 155
      ? `${product.description.slice(0, 155).trim()}...`
      : product.description
    : `Shop ${product.name} ${productTypeLabel} at Dallian Luxe Hair Nairobi.`;

  const primaryImage = product.images?.[0]
    ? product.images[0].startsWith('http')
      ? product.images[0]
      : `${siteUrl}${product.images[0]}`
    : `${siteUrl}/logo.png`;
  const canonicalUrl = `${siteUrl}/product/${slug}`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: brand.name,
      images: [
        {
          url: primaryImage,
          width: 800,
          height: 800,
          alt: product.name,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [primaryImage],
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  const productTypeLabel = product?.productType === 'clothing' ? 'clothing' : 'wig';
  const productUrl = `${siteUrl}/product/${slug}`;
  const defaultPrice =
    product?.sizes?.[0]?.price ??
    product?.colors?.[0]?.price ??
    product?.price;

  const productSchema = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        '@id': `${productUrl}#product`,
        url: productUrl,
        name: product.name,
        image: product.images.map((img) =>
          img.startsWith('http') ? img : `${siteUrl}${img}`
        ),
        description:
          product.description ||
          `${product.name} ${productTypeLabel} by Dallian Luxe Hair, Nairobi.`,
        ...(product.sku ? { sku: product.sku } : {}),
        category: product.category,
        brand: {
          '@type': 'Brand',
          name: brand.name,
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'KES',
          price: defaultPrice,
          itemCondition: 'https://schema.org/NewCondition',
          availability:
            product.availability === 'out-of-stock'
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          seller: {
            '@id': `${siteUrl}/#organization`,
          },
        },
        ...(product.rating > 0 && product.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: product.rating,
                reviewCount: product.reviewCount,
              },
            }
          : {}),
      }
    : null;

  const breadcrumbSchema = product
    ? {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: product?.productType === 'clothing' ? 'Shop Outfits' : 'Shop Wigs',
        item:
          product?.productType === 'clothing'
            ? `${siteUrl}/shop/outfits`
            : `${siteUrl}/shop`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product?.name || 'Product',
        item: productUrl,
      },
    ],
  }
    : null;

  return (
    <>
      {productSchema && (
        <script
          type="application/ld+json"
          key="product-jsonld"
        >
          {jsonLd(productSchema)}
        </script>
      )}
      {breadcrumbSchema && (
        <script type="application/ld+json" key="product-breadcrumb-jsonld">
          {jsonLd(breadcrumbSchema)}
        </script>
      )}

      <Suspense
        fallback={
          <div className="mx-auto max-w-page px-5 py-20 sm:px-8">
            <div className="animate-pulse space-y-6">
              <div className="h-8 w-1/3 rounded bg-ink/10" />
              <div className="h-72 w-full rounded-lg bg-ink/5" />
            </div>
          </div>
        }
      >
        <ProductDetailClient slug={slug} initialProduct={product} />
      </Suspense>
    </>
  );
}