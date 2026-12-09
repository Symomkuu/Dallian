'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Send } from 'lucide-react';
import { PhoneInput } from '@/components/ui/PhoneInput';
import {
  academyBundle,
  academyPrograms,
  formatAcademyPrice,
} from '@/data/academy';
import { sendContactEnquiry } from '@/utils/api';

const fieldClass =
  'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-[#8B3A2A] focus:ring-2 focus:ring-[#8B3A2A]/10';
const labelClass =
  'mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/70';

export function AcademyEnrollmentForm({
  initialProgram,
}: {
  initialProgram: string;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [programSlug, setProgramSlug] = useState(initialProgram);
  const [notes, setNotes] = useState('');
  const [programError, setProgramError] = useState('');
  const [serverError, setServerError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const selectedProgram = academyPrograms.find(
    (program) => program.slug === programSlug
  );
  const isBundleSelection = programSlug === academyBundle.slug;
  const selectedProgramTitle =
    selectedProgram?.title ?? (isBundleSelection ? academyBundle.title : '');
  const selectedProgramPrice =
    selectedProgram?.price ??
    (isBundleSelection ? academyBundle.price : undefined);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError('');

    if (!selectedProgramTitle || selectedProgramPrice === undefined) {
      setProgramError('Please choose a programme.');
      return;
    }

    setProgramError('');
    setSending(true);

    try {
      await sendContactEnquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: `Luxe Academy enrolment enquiry: ${selectedProgramTitle}`,
        message: [
          `Programme: ${selectedProgramTitle}`,
          `Course fee: ${formatAcademyPrice(selectedProgramPrice)}`,
          `Duration: ${
            selectedProgram?.duration ?? academyBundle.duration
          }`,
          notes.trim()
            ? `Experience or questions: ${notes.trim()}`
            : 'No additional notes provided.',
        ].join('\n'),
      });
      setSent(true);
    } catch {
      setServerError(
        'We could not send your enrolment enquiry right now. Please try again or contact the Academy by phone.'
      );
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <section
        aria-live="polite"
        className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <CheckCircle2 className="h-9 w-9 text-emerald-700" aria-hidden="true" />
        <h2 className="mt-4 font-serif text-2xl text-ink">
          Thanks for your enquiry
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">
          We’ve received your interest in {selectedProgramTitle}. The Academy
          team will follow up with the current programme details.
        </p>
        <Link
          href="/academy"
          className="mt-5 inline-flex text-xs font-semibold uppercase tracking-wider text-[#8B3A2A] hover:underline"
        >
          Return to Luxe Academy
        </Link>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 space-y-5 rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-8"
    >
      <div>
        <label className={labelClass} htmlFor="academy-name">
          Full name <span className="text-[#8B3A2A]">*</span>
        </label>
        <input
          id="academy-name"
          name="name"
          autoComplete="name"
          className={fieldClass}
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="academy-email">
            Email address <span className="text-[#8B3A2A]">*</span>
          </label>
          <input
            id="academy-email"
            name="email"
            type="email"
            autoComplete="email"
            className={fieldClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <PhoneInput
          id="academy-phone"
          label="Phone number"
          value={phone}
          onChange={setPhone}
          autoComplete="tel"
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="academy-programme">
          Programme <span className="text-[#8B3A2A]">*</span>
        </label>
        <select
          id="academy-programme"
          name="programme"
          className={fieldClass}
          value={programSlug}
          onChange={(event) => {
            setProgramSlug(event.target.value);
            setProgramError('');
          }}
          required
          aria-invalid={Boolean(programError)}
          aria-describedby={programError ? 'academy-programme-error' : undefined}
        >
          <option value="">Select a programme</option>
          {academyPrograms.map((program) => (
            <option key={program.slug} value={program.slug}>
              {program.title} — {formatAcademyPrice(program.price)} · {program.duration}
            </option>
          ))}
          <option value={academyBundle.slug}>
            Both courses — {formatAcademyPrice(academyBundle.price)} · {academyBundle.duration}
          </option>
        </select>
        {programError && (
          <p
            id="academy-programme-error"
            role="alert"
            className="mt-1.5 text-xs text-red-700"
          >
            {programError}
          </p>
        )}
      </div>

      <div>
        <label className={labelClass} htmlFor="academy-notes">
          Experience or questions <span className="font-normal normal-case tracking-normal text-ink/50">(optional)</span>
        </label>
        <textarea
          id="academy-notes"
          name="notes"
          rows={4}
          className={`${fieldClass} resize-y`}
          placeholder="Share your experience or anything you’d like us to know."
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>

      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#C89D34] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-ink transition hover:bg-[#b68c2c] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      >
        <Send aria-hidden="true" className="h-4 w-4" />
        {sending ? 'Sending enquiry…' : 'Send enrolment enquiry'}
      </button>
      <p className="text-[11px] leading-relaxed text-ink/55">
        We’ll use your details only to respond to this Academy enquiry.
      </p>
    </form>
  );
}
