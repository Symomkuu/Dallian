'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowRight as ArrowRightIcon,
  Clock as ClockIcon,
  MapPin as MapPinIcon,
} from 'lucide-react';

import { brand, imagery } from '@/data/brand';
import { categoryMeta } from '@/data/products';
import type { Product } from '@/types';
import { reviews } from '@/data/content';
import {
  fetchStoreFeaturedProducts,
  formatProductFromBackend,
} from '@/utils/api';

import { Hero } from '@/components/Hero';
import { CategoryCard } from '@/components/CategoryCard';
import { ProductGrid } from '@/components/ProductGrid';
import { SectionHeading } from '@/components/SectionHeading';
import { ReviewCard } from '@/components/ReviewCard';
import { LinkButton } from '@/components/ui/Button';
import { toast } from 'sonner';

export function HomePageClient() {
  const [email, setEmail] = useState('');
  const [featuredWigs, setFeaturedWigs] = useState<Product[]>([]);
  const [featuredClothing, setFeaturedClothing] = useState<Product[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      fetchStoreFeaturedProducts('wig'),
      fetchStoreFeaturedProducts('clothing'),
    ])
      .then(([wigResponse, clothingResponse]) => {
        if (!isMounted) return;
        setFeaturedWigs(
          Array.isArray(wigResponse.results)
            ? wigResponse.results.map(formatProductFromBackend)
            : []
        );
        setFeaturedClothing(
          Array.isArray(clothingResponse.results)
            ? clothingResponse.results.map(formatProductFromBackend)
            : []
        );
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const errMsg =
          err instanceof Error
            ? err.message
            : 'Unable to connect to the store.';
        toast.error('Could not load featured collections', {
          description: errMsg,
        });
        setFeaturedWigs([]);
        setFeaturedClothing([]);
      })
      .finally(() => {
        if (isMounted) setLoadingFeatured(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const published = reviews
    .filter((r) => r.status === 'published')
    .slice(0, 3);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast.success('Thank you for subscribing to Dallian Circle!', {
      description: 'You will receive our latest lookbooks, collection drops, and care guides.',
    });
    setEmail('');
  };

  return (
    <>
      <Hero />

      {/* SHOP BY CATEGORY SECTION */}
      <section
        aria-labelledby="categories-heading"
        className="w-full bg-[#FAF7F2] py-10 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-page px-4 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="max-w-2xl"
            >
              <p className="text-[10px] font-semibold tracking-[0.25em] uppercase text-[#C89D34] sm:text-[11px]">
                Shop by Category
              </p>
              <h2
                id="categories-heading"
                className="mt-2 font-serif text-2xl font-normal leading-tight text-ink sm:mt-3 sm:text-4xl lg:text-5xl"
              >
                Two ranges, one standard of finish
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/70 sm:mt-4 sm:text-base">
                Choose the range that suits how you wear your hair — real human hair you can style freely, or Japanese Futura wigs that hold their shape with almost no effort.
              </p>
            </motion.div>

            <Link
              href="/categories"
              className="group inline-flex shrink-0 items-center gap-1.5 border-b border-[#C89D34] pb-1 text-[11px] font-semibold tracking-[0.2em] uppercase text-ink transition-colors duration-200 hover:text-chestnut"
            >
              <span>Explore Categories</span>
              <ArrowRightIcon width={13} height={13} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
            >
              <CategoryCard
                eyebrow="Range 01"
                title={categoryMeta['japanese-futura-unit']?.label || 'Japanese Futura Unit'}
                body={categoryMeta['japanese-futura-unit']?.blurb || categoryMeta.futura.blurb}
                cta={categoryMeta['japanese-futura-unit']?.cta || 'SHOP FUTURA'}
                to="/categories/japanese-futura-unit"
                image={categoryMeta.futura.image}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
            >
              <CategoryCard
                eyebrow="Range 02"
                title="Vietnamese Human Hair"
                body={categoryMeta['vietnamese-human-hair']?.blurb || categoryMeta['human-hair'].blurb}
                cta={categoryMeta['vietnamese-human-hair']?.cta || 'SHOP HUMAN HAIR'}
                to="/categories/vietnamese-human-hair"
                image={categoryMeta['human-hair'].image}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS SECTION */}
      <section
        aria-labelledby="featured-heading"
        className="border-y border-ink/10 bg-white"
      >
        <div className="mx-auto max-w-page px-4 py-10 sm:px-8 sm:py-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-wrap items-end justify-between gap-4 sm:gap-6"
          >
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] uppercase text-[#C89D34] sm:text-[11px]">
                FEATURED COLLECTIONS
              </p>
              <h2
                id="featured-heading"
                className="mt-2 font-serif text-2xl font-normal leading-tight text-ink sm:mt-3 sm:text-4xl lg:text-5xl"
              >
                Discover Featured Products
              </h2>
            </div>
          </motion.div>

          <section aria-labelledby="featured-wigs-heading" className="mt-6 sm:mt-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h3
                id="featured-wigs-heading"
                className="font-serif text-xl text-ink sm:text-2xl"
              >
                Featured Wigs
              </h3>
              <Link
                href="/shop"
                className="group inline-flex items-center gap-1.5 border-b border-[#C89D34] pb-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-ink transition-colors hover:text-chestnut"
              >
                Shop wigs
                <ArrowRightIcon width={13} height={13} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            {featuredWigs.length > 0 || loadingFeatured ? (
              <ProductGrid
                products={featuredWigs}
                columns={3}
                loading={loadingFeatured}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-[#FAF7F2]/60 py-8 text-center">
                <p className="text-sm font-medium text-ink/60">
                  No featured wigs currently listed.
                </p>
              </div>
            )}
          </section>

          <section
            aria-labelledby="featured-clothing-heading"
            className="mt-10 border-t border-ink/10 pt-8 sm:mt-14 sm:pt-10"
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h3
                id="featured-clothing-heading"
                className="font-serif text-xl text-ink sm:text-2xl"
              >
                Featured Clothing
              </h3>
              <Link
                href="/shop/outfits"
                className="group inline-flex items-center gap-1.5 border-b border-[#C89D34] pb-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-ink transition-colors hover:text-chestnut"
              >
                Shop clothes
                <ArrowRightIcon width={13} height={13} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            {featuredClothing.length > 0 || loadingFeatured ? (
              <ProductGrid
                products={featuredClothing}
                columns={3}
                loading={loadingFeatured}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-[#FAF7F2]/60 py-8 text-center">
                <p className="text-sm font-medium text-ink/60">
                  No featured clothing currently listed.
                </p>
                <Link
                  href="/shop/outfits"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8B3A2A] hover:underline"
                >
                  Explore clothing →
                </Link>
              </div>
            )}
          </section>
        </div>
      </section>

      {/* LUXE ACADEMY SECTION */}
      <section
        aria-labelledby="academy-heading"
        className="bg-[#FAF7F2] px-4 py-8 sm:px-8 sm:py-10"
      >
        <div className="mx-auto grid max-w-page overflow-hidden rounded-2xl bg-[#190F0B] text-white shadow-sm sm:grid-cols-[0.8fr_1.2fr]">
          <div className="relative min-h-[190px] sm:min-h-[250px]">
            <Image
              src="/academy1.jpg"
              alt="Students practising hair techniques at Luxe Academy"
              fill
              sizes="(max-width: 640px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D2A744]">
              Dallian Luxe Hair Academy · Nairobi
            </p>
            <h2
              id="academy-heading"
              className="mt-2 font-serif text-2xl leading-tight sm:text-3xl"
            >
              Learn wig and hair extension skills
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              Explore hands-on training designed to help you build practical
              skills in wig styling or hair extensions.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/academy/wig-training"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#D2A744] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink transition hover:bg-[#e1ba5e] sm:text-[11px]"
              >
                Wig Training
              </Link>
              <Link
                href="/academy/hair-extension-training"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/40 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition hover:bg-white/10 sm:text-[11px]"
              >
                Hair Extension Training
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* REVIEWS SECTION */}
      <section
        aria-labelledby="reviews-heading"
        className="bg-[#0B0B0B] py-10 sm:py-16 lg:py-24"
      >
        <div className="mx-auto max-w-page px-4 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="mb-6 sm:mb-10"
          >
            <p className="text-[10px] font-semibold tracking-[0.25em] uppercase text-[#C89D34] sm:text-[11px]">
              CUSTOMER REVIEWS
            </p>
            <h2
              id="reviews-heading"
              className="mt-2 font-serif text-2xl font-normal leading-tight text-white sm:mt-3 sm:text-4xl lg:text-5xl"
            >
              In their words
            </h2>
          </motion.div>

          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {published.map((review, idx) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: idx * 0.12, ease: 'easeOut' }}
              >
                <ReviewCard review={review} onDark />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* STUDIO SERVICES SECTION */}
      <section
        aria-labelledby="services-heading"
        className="bg-cream overflow-hidden"
      >
        <div className="mx-auto grid max-w-page items-center gap-6 px-4 py-10 sm:gap-10 sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative aspect-[16/10] overflow-hidden rounded-2xl sm:aspect-[3/2] shadow-sm group"
          >
            <Image
              src={imagery.care}
              alt="Dallian Luxe Hair studio services and wig care in Mountain Mall Nairobi"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <SectionHeading
              eyebrow="Studio Services"
              title="Salon-Grade Care, Styling & Revamping"
              body="Extend the life of your luxury wigs with professional studio care at Mountain Mall, Nairobi. From clarifying laundry and thermal styling to custom installations and complete revamps."
            />

            <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10 sm:mt-8">
              <li className="flex items-center justify-between py-3 text-sm text-ink/80 sm:py-3.5">
                <span className="font-medium">1. Wig Laundry & Deep Cleansing</span>
                <span className="text-xs text-[#8B3A2A] font-semibold">From KSh 1,500</span>
              </li>
              <li className="flex items-center justify-between py-3 text-sm text-ink/80 sm:py-3.5">
                <span className="font-medium">2. Styling, Curling & Silk Press</span>
                <span className="text-xs text-[#8B3A2A] font-semibold">From KSh 1,800</span>
              </li>
              <li className="flex items-center justify-between py-3 text-sm text-ink/80 sm:py-3.5">
                <span className="font-medium">3. In-Studio Wig Installation & Melt</span>
                <span className="text-xs text-[#8B3A2A] font-semibold">From KSh 2,500</span>
              </li>
              <li className="flex items-center justify-between py-3 text-sm text-ink/80 sm:py-3.5">
                <span className="font-medium">4. Wig Revamping & Reconstruction</span>
                <span className="text-xs text-[#8B3A2A] font-semibold">From KSh 2,800</span>
              </li>
            </ul>

            <div className="mt-6 sm:mt-8">
              <LinkButton to="/services">
                Explore All Services
              </LinkButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* STORE SECTION */}
      <section
        aria-labelledby="store-heading"
        className="relative bg-[#110E0C] text-white overflow-hidden"
      >
        {/* Background Image with Dark Overlay */}
        <div className="absolute inset-0 z-0">
          <Image
            src={imagery.store}
            alt="Inside the Dallian Luxe Hair store at Mountain Mall Nairobi"
            fill
            sizes="100vw"
            className="object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-page px-5 py-12 sm:px-12 sm:py-20 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="max-w-xl"
          >
            {/* Label */}
            <p className="text-[10px] font-semibold tracking-[0.25em] uppercase text-[#C89D34] sm:text-[11px]">
              VISIT OUR STORE
            </p>

            {/* Heading */}
            <h2
              id="store-heading"
              className="mt-3 font-serif text-2xl font-normal text-white sm:mt-4 sm:text-4xl lg:text-5xl"
            >
              Mountain Mall, Thika Road
            </h2>

            {/* Subtitle */}
            <p className="mt-3 text-sm leading-relaxed text-white/80 sm:mt-4 sm:text-base">
              Try pieces on, compare lengths and colours in person, and get sizing advice from our team in Nairobi.
            </p>

            {/* Address & Hours */}
            <div className="mt-6 space-y-3 text-sm text-white/90 sm:mt-8">
              {/* Address */}
              <div className="flex items-start gap-3">
                <MapPinIcon className="mt-1 h-4 w-4 shrink-0 text-[#C89D34]" />
                <span>Mountain Mall, Thika Road, Nairobi, Kenya</span>
              </div>

              {/* Opening Hours */}
              <div className="flex items-start gap-3">
                <ClockIcon className="mt-1 h-4 w-4 shrink-0 text-[#C89D34]" />
                <div className="space-y-1 text-sm text-white/80">
                  <p>Monday – Friday — 9:00 — 19:00</p>
                  <p>Saturday — 9:00 — 18:00</p>
                  <p>Sunday — 11:00 — 16:00</p>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10 sm:gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center bg-[#C89D34] px-6 py-3 text-[11px] font-bold tracking-[0.2em] uppercase text-black transition-colors duration-200 hover:bg-[#b0872a] sm:px-7 sm:py-3.5"
              >
                CONTACT US
              </Link>

              <a
                href={`https://wa.me/${brand.phoneIntl}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center border border-[#C89D34]/80 bg-black/40 px-6 py-3 text-[11px] font-bold tracking-[0.2em] uppercase text-white backdrop-blur-sm transition-colors duration-200 hover:bg-[#C89D34] hover:text-black sm:px-7 sm:py-3.5"
              >
                WHATSAPP 0792 11 42 92
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* DALLIAN CIRCLE / NEWSLETTER SECTION */}
      <section
        aria-labelledby="newsletter-heading"
        className="bg-[#50291f] px-5 py-12 text-center text-white sm:px-8 sm:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mx-auto max-w-2xl"
        >
          <p className="text-[10px] font-semibold tracking-[0.25em] uppercase text-[#D8A738] sm:text-[11px]">
            DALLIAN CIRCLE
          </p>

          <h2
            id="newsletter-heading"
            className="mt-3 font-serif text-2xl font-normal sm:mt-4 sm:text-4xl lg:text-5xl"
          >
            New arrivals, first look
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-white/80 sm:mt-4 sm:text-base">
            Join our list for new collection drops and care tips. We only send what is worth opening.
          </p>

          <form
            onSubmit={handleSubscribe}
            className="mt-6 flex flex-col items-center justify-center gap-3 sm:mt-8 sm:flex-row"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              required
              className="w-full max-w-md border border-white/20 bg-black/20 px-4 py-3 text-sm text-white placeholder-white/50 transition-colors focus:border-[#D8A738] focus:outline-none sm:py-3.5"
            />
            <button
              type="submit"
              className="w-full sm:w-auto bg-[#D8A738] px-8 py-3 text-[11px] font-bold tracking-[0.2em] uppercase text-black transition-colors duration-200 hover:bg-[#c0932f] sm:py-3.5"
            >
              SUBSCRIBE
            </button>
          </form>
        </motion.div>
      </section>
    </>
  );
}
