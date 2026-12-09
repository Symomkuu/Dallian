import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AcademyCourseContent } from '@/components/academy/AcademySections';
import { academyPrograms, getAcademyProgram } from '@/data/academy';
import { jsonLd } from '@/utils/seo';

interface AcademyCoursePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return academyPrograms.map((program) => ({ slug: program.slug }));
}

export async function generateMetadata({
  params,
}: AcademyCoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const program = getAcademyProgram(slug);
  if (!program) return { title: 'Academy programme not found' };

  const isWigTraining = program.slug === 'wig-training';
  const title = isWigTraining
    ? 'Wig Training in Nairobi, Kenya | Dallian Luxe Academy'
    : 'Hair Extension Training in Nairobi, Kenya | Dallian Luxe Academy';
  const description = isWigTraining
    ? 'Learn wig installation, styling, restoration and care with practical training in Nairobi, Kenya. Enquire with Dallian Luxe Hair Academy about upcoming intakes.'
    : 'Learn I-Tip, K-Tip and Nano-Link hair extension methods in Nairobi, Kenya. Enquire with Dallian Luxe Hair Academy about upcoming intakes.';
  const url = `https://dallian.online/academy/${program.slug}`;

  return {
    title: { absolute: title },
    description,
    keywords: [
      isWigTraining ? 'wig training in Nairobi' : 'hair extension training in Nairobi',
      isWigTraining ? 'wig installation course in Kenya' : 'hair extension course in Kenya',
      isWigTraining ? 'wig styling classes Nairobi' : 'hair extensions course Nairobi',
      'Dallian Luxe Hair Academy',
    ],
    alternates: { canonical: `/academy/${program.slug}` },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Dallian Luxe Hair',
      locale: 'en_KE',
      type: 'website',
      images: [{ url: '/academy1.jpg', alt: `${program.title} at Luxe Academy` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/academy1.jpg'],
    },
  };
}

export default async function AcademyCoursePage({
  params,
}: AcademyCoursePageProps) {
  const { slug } = await params;
  const program = getAcademyProgram(slug);
  if (!program) notFound();

  const courseUrl = `https://dallian.online/academy/${program.slug}`;
  const courseSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Course',
        '@id': `${courseUrl}#course`,
        name: program.title,
        description: program.description,
        url: courseUrl,
        offers: {
          '@type': 'Offer',
          price: program.price,
          priceCurrency: 'KES',
          url: courseUrl,
        },
        provider: {
          '@type': 'Organization',
          name: 'Dallian Luxe Hair Academy',
          url: 'https://dallian.online/academy',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: program.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json">{jsonLd(courseSchema)}</script>
      <AcademyCourseContent program={program} />
    </>
  );
}
