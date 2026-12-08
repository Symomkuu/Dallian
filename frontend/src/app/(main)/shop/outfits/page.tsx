import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ShopPageClient } from '@/components/ShopPageClient';

export const metadata: Metadata = {
  title: 'Shop Outfits | Clothing in Kenya | Dallian Luxe Hair',
  description:
    'Shop curated outfits and clothing at Dallian Luxe Hair. Explore styles for everyday wear and special occasions, with delivery across Kenya.',
  alternates: {
    canonical: '/shop/outfits',
  },
  openGraph: {
    title: 'Shop Outfits | Dallian Luxe Hair',
    description:
      'Explore curated outfits for everyday confidence and special occasions, with delivery across Kenya.',
    url: '/shop/outfits',
    siteName: 'Dallian Luxe Hair',
    locale: 'en_KE',
    type: 'website',
  },
};

const outfitsSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': 'https://dallian.online/shop/outfits#webpage',
  url: 'https://dallian.online/shop/outfits',
  name: 'Shop Outfits | Dallian Luxe Hair',
  description:
    'Explore curated outfits for everyday confidence and special occasions, with delivery across Kenya.',
  isPartOf: {
    '@type': 'WebSite',
    '@id': 'https://dallian.online/#website',
    url: 'https://dallian.online',
    name: 'Dallian Luxe Hair',
  },
  breadcrumb: {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://dallian.online',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Shop Outfits',
        item: 'https://dallian.online/shop/outfits',
      },
    ],
  },
};

export default function ShopOutfitsPage() {
  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(outfitsSchema)}
      </script>
      <Suspense fallback={<div className="min-h-[70vh] bg-cream" />}>
        <ShopPageClient productType="clothing" />
      </Suspense>
    </>
  );
}
