import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import {
  academyFaqs,
  academyHighlights,
  academyPrograms,
  academyReasons,
  extensionMethodFamilies,
  type AcademyFaq,
  type AcademyProgram,
} from '@/data/academy';

const enrollHref = (program?: AcademyProgram) =>
  program ? `/academy/enroll?program=${program.slug}` : '/academy/enroll';

export function AcademyHero({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative isolate flex min-h-[360px] items-center overflow-hidden bg-ink text-white sm:min-h-[420px] lg:min-h-[480px]">
      <Image
        src="/academy1.jpg"
        alt="Students practising hair techniques at Luxe Academy"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/70 to-ink/30"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-page px-5 py-14 sm:px-8 sm:py-20 lg:px-16">
        <div className="max-w-2xl">
          <div className="mb-3 flex items-center gap-3">
            <span className="h-px w-8 bg-gold sm:w-10" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold sm:text-xs">
              {eyebrow}
            </p>
          </div>
          <h1 className="font-serif text-3xl leading-tight text-white sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            {description}
          </p>
          {actions && (
            <div className="mt-7 flex flex-wrap gap-3 sm:mt-9">{actions}</div>
          )}
        </div>
      </div>
    </section>
  );
}

export function AcademyHighlights() {
  return (
    <section
      aria-label="Academy programme highlights"
      className="bg-[#D2A744] text-ink"
    >
      <ul className="mx-auto grid max-w-page grid-cols-2 gap-x-4 gap-y-3 px-5 py-5 sm:grid-cols-3 sm:px-8 lg:grid-cols-5 lg:gap-6 lg:py-6">
        {academyHighlights.map((highlight) => (
          <li
            key={highlight}
            className="flex items-center gap-2 text-[9px] font-bold uppercase leading-relaxed tracking-[0.08em] sm:text-[10px]"
          >
            <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            {highlight}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AcademyProgramCard({ program }: { program: AcademyProgram }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-gold/70 hover:shadow-lg sm:p-7">
      <div className="flex-1">
        <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
          {program.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">
          {program.shortDescription}
        </p>
        <ul className="mt-5 space-y-2.5">
          {program.highlights.map((highlight) => (
            <li
              key={highlight}
              className="flex items-start gap-2.5 text-xs leading-relaxed text-ink/80"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
              {highlight}
            </li>
          ))}
        </ul>
        <p className="mt-5 border-t border-ink/8 pt-4 text-xs leading-relaxed text-ink/60">
          Duration and fees shared on enquiry.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Link
          href={enrollHref(program)}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#C89D34] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-[#b68c2c] sm:text-[11px]"
        >
          Enroll
        </Link>
        <Link
          href={`/academy/${program.slug}`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-ink/20 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink transition hover:border-[#8B3A2A] hover:text-[#8B3A2A] sm:text-[11px]"
        >
          Learn more
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

export function AcademyWhyTrainWithUs() {
  return (
    <section className="bg-[#190F0B] text-white">
      <div className="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">
          Why train with us
        </p>
        <h2 className="mt-2 max-w-2xl font-serif text-2xl leading-tight sm:text-3xl">
          Built for a career, not just a class
        </h2>
        <div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-6 sm:mt-9 sm:grid-cols-4 sm:gap-6">
          {academyReasons.map((reason) => (
            <article key={reason.title} className="border-t border-white/20 pt-3">
              <h3 className="font-serif text-sm font-semibold text-white sm:text-base">
                {reason.title}
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/70 sm:text-xs">
                {reason.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AcademyFaqs({
  faqs,
  eyebrow = 'Questions',
  title = 'Frequently asked',
}: {
  faqs: AcademyFaq[];
  eyebrow?: string;
  title?: string;
}) {
  return (
    <section className="bg-[#FAF7F2]">
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A77C22]">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-serif text-2xl leading-tight text-ink sm:text-3xl">
          {title}
        </h2>
        <div className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-sm font-semibold text-ink marker:hidden sm:text-base">
                <span>{faq.question}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#A77C22] transition-transform group-open:rotate-90"
                />
              </summary>
              <p className="mt-2 max-w-3xl pr-6 text-xs leading-relaxed text-ink/70 sm:text-sm">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AcademyLandingContent() {
  return (
    <>
      <AcademyHero
        eyebrow="Dallian Luxe Hair Academy"
        title="Wig & Hair Extension Training"
        description="Explore practical wig and hair extension training in Nairobi, Kenya. Build salon-ready skills with Dallian Luxe Hair Academy and enquire about upcoming programmes."
        actions={
          <>
            <Link
              href="#programmes"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#D2A744] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink transition hover:bg-[#e1ba5e] sm:text-xs"
            >
              Explore programmes
            </Link>
            <Link
              href={enrollHref()}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/70 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-white/10 sm:text-xs"
            >
              Enquire to enroll
            </Link>
          </>
        }
      />
      <AcademyHighlights />

      <div className="bg-[#FAF7F2]">
        <section
          id="programmes"
          className="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16"
        >
          <div className="mb-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A77C22]">
              Our programmes
            </p>
            <h2 className="mt-2 font-serif text-2xl leading-tight text-ink sm:text-4xl">
              Two paths. One standard of luxury.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {academyPrograms.map((program) => (
              <AcademyProgramCard key={program.slug} program={program} />
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-page px-5 pb-12 sm:px-8 sm:pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A77C22]">
                Extension methods
              </p>
              <h2 className="mt-2 font-serif text-2xl leading-tight text-ink sm:text-3xl">
                Find the method you want to master
              </h2>
            </div>
            <Link
              href="/academy/hair-extension-training"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B3A2A] hover:underline"
            >
              Explore extension training
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {extensionMethodFamilies.map((family, index) => (
              <Link
                key={family.title}
                href={`/academy/hair-extension-training#${family.title
                  .toLowerCase()
                  .replaceAll(' & ', '-')}`}
                className="group rounded-xl border border-ink/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-md sm:p-5"
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#A77C22]">
                  Family {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-2 font-serif text-base font-semibold text-ink">
                  {family.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/65">
                  {family.description}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-[#8B3A2A]">
                  See methods
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3 w-3 transition-transform group-hover:translate-x-1"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <AcademyWhyTrainWithUs />
      <AcademyFaqs faqs={academyFaqs} />
    </>
  );
}

export function AcademyCourseContent({ program }: { program: AcademyProgram }) {
  const isExtensionCourse = program.slug === 'hair-extension-training';

  return (
    <>
      <AcademyHero
        eyebrow="Dallian Luxe Hair Academy"
        title={program.title}
        description={program.description}
        actions={
          <>
            <Link
              href={enrollHref(program)}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#D2A744] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink transition hover:bg-[#e1ba5e] sm:text-xs"
            >
              {program.enrollmentLabel}
            </Link>
            <Link
              href="/academy#programmes"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/70 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-white/10 sm:text-xs"
            >
              View all programmes
            </Link>
          </>
        }
      />

      <div className="bg-[#FAF7F2]">
        <section
          id="curriculum"
          className="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16"
        >
          <div className="max-w-3xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#A77C22]">
              Course overview
            </p>
            <h2 className="mt-2 font-serif text-2xl leading-tight text-ink sm:text-3xl">
              Skills you can put into practice
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              {program.description}
            </p>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {program.modules.map((module, index) => (
              <article
                id={
                  isExtensionCourse
                    ? module.title.toLowerCase().replaceAll(' & ', '-')
                    : undefined
                }
                key={module.title}
                className="scroll-mt-24 rounded-xl border border-ink/10 bg-white p-5 shadow-sm"
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#A77C22]">
                  Module {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-2 font-serif text-lg font-semibold text-ink">
                  {module.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink/70">
                  {module.description}
                </p>
                <ul className="mt-4 space-y-2 border-t border-ink/8 pt-3">
                  {module.topics.map((topic) => (
                    <li
                      key={topic}
                      className="flex items-start gap-2 text-xs leading-relaxed text-ink/75"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                      {topic}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-5 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
            <div>
              <h3 className="font-serif text-xl font-semibold text-ink">
                What you’ll work towards
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {program.outcomes.map((outcome) => (
                  <li
                    key={outcome}
                    className="flex items-start gap-2 text-xs leading-relaxed text-ink/70"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#A77C22]" />
                    {outcome}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-ink/55">
                Ask us for the current schedule, duration, fees and training-kit details.
              </p>
            </div>
            <Link
              href={enrollHref(program)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#C89D34] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-[#b68c2c] sm:whitespace-nowrap"
            >
              Enroll now
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>

      <AcademyWhyTrainWithUs />
      <AcademyFaqs faqs={program.faqs} eyebrow={`${program.title} FAQs`} />
    </>
  );
}
