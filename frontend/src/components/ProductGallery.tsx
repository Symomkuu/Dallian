import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon, XIcon } from 'lucide-react';
import { cx } from '../utils/format';

interface ProductGalleryProps {
  images: string[];
  name: string;
  activeImage?: string;
}

export function ProductGallery({ images, name, activeImage }: ProductGalleryProps) {
  const cleanImageUrl = (url: string) => url.split('?')[0].replace(/^https?:\/\/[^/]+/, '');
  const galleryImages =
    activeImage &&
    !images.some(
      (image) =>
        image === activeImage || cleanImageUrl(image) === cleanImageUrl(activeImage)
    )
      ? [activeImage, ...images]
      : images;
  const initialActiveImage = activeImage
    ? galleryImages.findIndex(
      (image) =>
        image === activeImage ||
        cleanImageUrl(image) === cleanImageUrl(activeImage)
    )
    : 0;
  const [active, setActive] = useState(
    initialActiveImage === -1 ? 0 : initialActiveImage
  );
  const [prevActiveImage, setPrevActiveImage] = useState(activeImage);

  if (prevActiveImage !== activeImage) {
    setPrevActiveImage(activeImage);
    if (activeImage) {
      const target = cleanImageUrl(activeImage);
      const idx = galleryImages.findIndex(
        (img) => img === activeImage || cleanImageUrl(img) === target
      );
      if (idx !== -1) {
        setActive(idx);
      }
    } else {
      setActive(0);
    }
  }
  const [zoom, setZoom] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!fullscreen) return;
    const trigger = expandButtonRef.current;
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      trigger?.focus({ preventScroll: true });
    };
  }, [fullscreen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFullscreen(false);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActive((i) => (i + 1) % galleryImages.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActive((i) => (i - 1 + galleryImages.length) % galleryImages.length);
      } else if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const buttons = Array.from(
          dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
        );
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (!first || !last) {
          event.preventDefault();
          dialog.focus();
        } else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    if (fullscreen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, galleryImages.length]);

  const currentDisplayImage =
    galleryImages[active] || '/ee976c31-e0c9-4d59-a85f-bc2c81c58448.jpg';

  return (
    <div key={name}>
      <div className="relative overflow-hidden rounded-2xl bg-cream-deep">
        <Image
          src={currentDisplayImage}
          alt={`${name} — view ${active + 1} of ${galleryImages.length}`}
          width={600}
          height={750}
          priority
          onMouseEnter={() => setZoom(true)}
          onMouseLeave={() => setZoom(false)}
          className={cx(
            'aspect-[4/5] w-full object-cover transition-transform duration-500 ease-[var(--ease-luxe)]',
            zoom && 'scale-[1.35]'
          )}
          unoptimized
        />
        
        <button
          ref={expandButtonRef}
          type="button"
          onClick={() => setFullscreen(true)}
          aria-label="View image fullscreen"
          aria-haspopup="dialog"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink transition-colors duration-200 hover:bg-ink hover:text-gold">
          
          <ExpandIcon width={16} height={16} />
        </button>
        <p className="absolute bottom-4 left-4 bg-ink/70 px-3 py-1.5 text-[10px] tracking-luxe text-cream max-lg:hidden">
          Hover to zoom
        </p>
      </div>

      {/* Thumbnail Strip: Only render when there are 2 or more images */}
      {galleryImages.length > 1 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {galleryImages.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={active === index}
              className={cx(
                'relative h-14 w-11 sm:h-16 sm:w-13 shrink-0 overflow-hidden rounded-md border transition-all duration-200',
                active === index
                  ? 'border-gold ring-1.5 ring-gold/50 shadow-xs'
                  : 'border-ink/15 opacity-70 hover:opacity-100 hover:border-ink/40'
              )}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}

      {fullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${name} image viewer`}
            tabIndex={-1}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/95 p-4"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label="Close fullscreen"
              className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-[#8B3A2A] text-white shadow-lg transition-colors hover:bg-[#6f2e23] sm:right-6 sm:top-6"
            >
              <XIcon width={24} height={24} />
            </button>
            <button
              type="button"
              onClick={() => setActive((i) => (i - 1 + galleryImages.length) % galleryImages.length)}
              aria-label="Previous image"
              className="absolute left-4 p-3 text-cream/70 hover:text-gold"
            >
              <ChevronLeftIcon width={28} height={28} />
            </button>
            <Image
              src={currentDisplayImage}
              alt={`${name} — view ${active + 1}`}
              width={1200}
              height={1500}
              className="max-h-[88vh] w-auto object-contain"
              unoptimized
            />
            <button
              type="button"
              onClick={() => setActive((i) => (i + 1) % galleryImages.length)}
              aria-label="Next image"
              className="absolute right-4 p-3 text-cream/70 hover:text-gold"
            >
              <ChevronRightIcon width={28} height={28} />
            </button>
          </div>,
          document.body
        )}
    </div>);

}