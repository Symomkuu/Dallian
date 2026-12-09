import type { Metadata } from 'next';
import { AcademyLandingContent } from '@/components/academy/AcademySections';
import { academyPrograms } from '@/data/academy';
import { jsonLd } from '@/utils/seo';

const academyUrl = 'https://dallian.online/academy';
const academyTitle =
  'Wig & Hair Extension Training in Nairobi, Kenya | Luxe Academy';
const academyDescription =
  'Practical wig and hair extension training in Nairobi, Kenya. Build salon-ready skills with Dallian Luxe Hair Academy and enquire about programmes.';

export const metadata: Metadata = {
  title: { absolute: academyTitle },
  description: academyDescription,
  keywords: [
    'wig training in Nairobi',
    'hair extension training in Nairobi',
    'wig installation course in Kenya',
    'hair academy in Kenya',
    'beauty training Nairobi',
    'Dallian Luxe Hair Academy',
  ],
  alternates: { canonical: '/academy' },
  openGraph: {
    title: academyTitle,
    description: academyDescription,
    url: academyUrl,
    siteName: 'Dallian Luxe Hair',
    locale: 'en_KE',
    type: 'website',
    images: [{ url: '/academy1.jpg', alt: 'Practical training at Luxe Academy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: academyTitle,
    description: academyDescription,
    images: ['/academy1.jpg'],
  },
};

const academySchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': `${academyUrl}#webpage`,
  url: academyUrl,
  name: academyTitle,
  description: academyDescription,
  inLanguage: 'en-KE',
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: academyPrograms.map((program, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Course',
        name: program.title,
        description: program.shortDescription,
        url: `${academyUrl}/${program.slug}`,
        provider: {
          '@type': 'Organization',
          name: 'Dallian Luxe Hair Academy',
          url: academyUrl,
        },
      },
    })),
  },
};

export default function AcademyPage() {
  return (
    <>
      <script type="application/ld+json">{jsonLd(academySchema)}</script>
      <AcademyLandingContent />
    </>
  );
}
