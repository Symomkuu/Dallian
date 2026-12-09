import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AcademyEnrollmentForm } from '@/components/academy/AcademyEnrollmentForm';
import { academyPrograms } from '@/data/academy';

interface AcademyEnrollmentPageProps {
  searchParams: Promise<{ program?: string | string[] }>;
}

export const metadata: Metadata = {
  title: 'Enrol in Luxe Academy',
  description:
    'Enquire about enrolling in Wig Training or Hair Extension Training at Dallian Luxe Hair Academy.',
  robots: { index: false, follow: true },
};

export default async function AcademyEnrollmentPage({
  searchParams,
}: AcademyEnrollmentPageProps) {
  const { program: requestedProgram } = await searchParams;
  const initialProgram =
    typeof requestedProgram === 'string' &&
    academyPrograms.some((item) => item.slug === requestedProgram)
      ? requestedProgram
      : '';

  return (
    <div className="min-h-[70vh] bg-[#FAF7F2] px-5 py-10 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/academy"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8B3A2A] hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Luxe Academy
        </Link>
        <div className="mt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A77C22]">
            Start your next chapter
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight text-ink sm:text-4xl">
            Enquire about enrolment
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/70">
            Tell us which programme you’re interested in. Our Academy team will
            follow up with current intake, schedule, duration and fee details.
          </p>
        </div>
        <AcademyEnrollmentForm initialProgram={initialProgram} />
      </div>
    </div>
  );
}
