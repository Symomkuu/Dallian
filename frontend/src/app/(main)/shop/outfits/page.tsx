import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { brand } from '@/data/brand';
import { ShopPageClient } from '@/components/ShopPageClient';
import {
  API_BASE_URL,
  formatProductFromBackend,
  type PaginatedResponse,
  type StoreProductListItem,
} from '@/utils/api';
import { jsonLd } from '@/utils/seo';
import type { Product } from '@/types';

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_SITE_URL
    : 'https://dallian.online'
).replace(/\/+$/, '');
const outfitsUrl = `${siteUrl}/shop/outfits`;
const outfitsImageUrl = `${siteUrl}/landscapedress1.jpg`;
const outfitsTitle = 'Shop Outfits in Kenya | Dallian Luxe Hair';
const outfitsDescription =
  'Shop curated clothing and outfits at Dallian Luxe Hair. Find versatile styles for everyday wear and special occasions, with delivery across Nairobi and Kenya.';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: outfitsTitle },
  description: outfitsDescription,
  keywords: [
    'clothing online Kenya',
    'shop clothes online Kenya',
    'outfits in Nairobi',
    'everyday outfits Kenya',
    'occasion wear Kenya',
    'Dallian Luxe Hair outfits',
  ],
  alternates: {
    canonical: '/shop/outfits',
  },
  openGraph: {
    title: outfitsTitle,
    description: outfitsDescription,
    url: outfitsUrl,
    siteName: brand.name,
    locale: 'en_KE',
    type: 'website',
    images: [
      {
        url: '/landscapedress1.jpg',
        alt: 'Outfit collection at Dallian Luxe Hair',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: outfitsTitle,
    description: outfitsDescription,
    images: ['/landscapedress1.jpg'],
  },
};

async function getOutfitProducts(): Promise<Product[] | null> {
  const query = new URLSearchParams({
    product_type: 'clothing',
    page_size: '100',
  });

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/store/products/?${query.toString()}`,
      { next: { revalidate: 300 } }
    );
    if (!response.ok) {
      console.error(`Could not load outfit products for SEO. API returned ${response.status}.`);
      return null;
    }

    const data: PaginatedResponse<StoreProductListItem> = await response.json();
    if (!Array.isArray(data.results)) {
      console.error('Could not load outfit products for SEO. API returned an invalid product list.');
      return null;
    }

    return data.results.map(formatProductFromBackend);
  } catch (error: unknown) {
    console.error('Could not load outfit products for SEO.', error);
    return null;
  }
}

function getOutfitsSchema(products: Product[] | null) {
  const catalogId = `${outfitsUrl}#catalog`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${outfitsUrl}#webpage`,
        url: outfitsUrl,
        name: outfitsTitle,
        description: outfitsDescription,
        inLanguage: 'en-KE',
        isPartOf: { '@id': `${siteUrl}/#website` },
        publisher: { '@id': `${siteUrl}/#organization` },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          '@id': `${outfitsUrl}#primaryimage`,
          url: outfitsImageUrl,
          caption: 'Outfit collection at Dallian Luxe Hair',
        },
        breadcrumb: { '@id': `${outfitsUrl}#breadcrumb` },
        ...(products?.length ? { mainEntity: { '@id': catalogId } } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${outfitsUrl}#breadcrumb`,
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
            name: 'Shop Outfits',
            item: outfitsUrl,
          },
        ],
      },
      ...(products?.length
        ? [
            {
              '@type': 'OfferCatalog',
              '@id': catalogId,
              name: `${brand.name} Clothing Collection`,
              description: outfitsDescription,
              url: outfitsUrl,
              provider: { '@id': `${siteUrl}/#organization` },
              numberOfItems: products.length,
              itemListElement: products.map((product, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: product.name,
                url: `${siteUrl}/product/${product.slug}`,
              })),
            },
          ]
        : []),
    ],
  };
}

export default async function ShopOutfitsPage() {
  const products = await getOutfitProducts();

  return (
    <>
      <script type="application/ld+json">{jsonLd(getOutfitsSchema(products))}</script>
      <Suspense fallback={<div className="min-h-[70vh] bg-cream" />}>
        <ShopPageClient
          key="clothing"
          productType="clothing"
          initialProducts={products ?? undefined}
        />
      </Suspense>
    </>
  );
}
