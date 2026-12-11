'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  CheckIcon,
  ChevronDownIcon,
  ImageIcon,
  PlusIcon,
  XIcon,
} from 'lucide-react';
import { cx } from '@/utils/format';

export interface VariantPickerImage {
  ref: string;
  url: string;
  label: string;
  isNew?: boolean;
  isPrimary?: boolean;
}

interface VariantImagePickerProps {
  images: VariantPickerImage[];
  selectedRef: string | null | undefined;
  onSelect: (ref: string | null) => void;
  /**
   * Optional handler to stage local image files without uploading yet.
   * Should return the ref of the newly staged image so it can be auto-selected.
   */
  onAddFiles?: (files: FileList) => string | null | void;
}

export default function VariantImagePicker({
  images,
  selectedRef,
  onSelect,
  onAddFiles,
}: VariantImagePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: 'bottom' | 'top';
  }>({ top: 0, left: 0, placement: 'bottom' });

  const selectedImage = images.find((img) => img.ref === selectedRef) ?? null;

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popoverWidth = Math.min(360, window.innerWidth - 24);
    const estimatedHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement =
      spaceBelow < estimatedHeight && rect.top > spaceBelow ? 'top' : 'bottom';
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - popoverWidth - 12)
    );
    const top = placement === 'bottom' ? rect.bottom + 6 : rect.top - 6;
    setCoords({ top, left, placement });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, images.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0 && onAddFiles) {
      const createdRef = onAddFiles(files);
      if (typeof createdRef === 'string' && createdRef) {
        onSelect(createdRef);
      }
    }
    event.target.value = '';
    setOpen(false);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cx(
          'group flex min-w-[168px] items-center gap-2.5 rounded-xl border bg-white p-1.5 pr-2.5 text-left transition-all',
          open
            ? 'border-slate-900 ring-2 ring-slate-900/10'
            : 'border-slate-200 hover:border-slate-400'
        )}
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
          {selectedImage ? (
            <Image
              src={selectedImage.url}
              alt={selectedImage.label}
              fill
              sizes="48px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <ImageIcon width={18} height={18} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-800">
            {selectedImage ? selectedImage.label : 'Choose photo'}
          </p>
          <p className="truncate text-[10px] text-slate-400">
            {selectedImage
              ? selectedImage.isNew
                ? 'Queued (uploads on save)'
                : 'Saved photo'
              : images.length > 0
                ? `${images.length} photo${images.length === 1 ? '' : 's'} available`
                : 'Add or select'}
          </p>
        </div>

        <ChevronDownIcon
          width={14}
          height={14}
          className={cx(
            'shrink-0 text-slate-400 transition-transform duration-150',
            open && 'rotate-180 text-slate-700'
          )}
        />
      </button>

      {selectedImage && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          title="Clear linked photo"
          aria-label="Clear linked photo"
        >
          <XIcon width={14} height={14} />
        </button>
      )}

      {onAddFiles && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={handleFileChange}
        />
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Select variant photo"
            style={{
              position: 'fixed',
              left: coords.left,
              top: coords.top,
              transform:
                coords.placement === 'top' ? 'translateY(-100%)' : 'none',
              width: 'min(360px, calc(100vw - 24px))',
            }}
            className="z-[100] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Select Variant Photo
                </p>
                <p className="text-[11px] text-slate-400">
                  {images.length > 0
                    ? 'Click a photo to link it to this colour'
                    : 'No product photos added yet'}
                </p>
              </div>
              {selectedRef && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect(null);
                    setOpen(false);
                  }}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  Unlink
                </button>
              )}
            </div>

            {images.length > 0 ? (
              <div className="grid max-h-64 grid-cols-3 gap-2.5 overflow-y-auto pr-0.5">
                {images.map((img) => {
                  const isSelected = img.ref === selectedRef;
                  return (
                    <button
                      key={img.ref}
                      type="button"
                      onClick={() => {
                        onSelect(img.ref);
                        setOpen(false);
                      }}
                      className={cx(
                        'group relative aspect-square overflow-hidden rounded-xl border bg-slate-100 text-left transition-all',
                        isSelected
                          ? 'border-orange-600 ring-2 ring-orange-600/30'
                          : 'border-slate-200 hover:border-slate-400'
                      )}
                    >
                      <Image
                        src={img.url}
                        alt={img.label}
                        fill
                        sizes="110px"
                        className="object-cover transition-transform duration-150 group-hover:scale-105"
                        unoptimized
                      />

                      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {img.label}
                      </span>

                      {img.isPrimary && (
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                          Primary
                        </span>
                      )}

                      {!img.isPrimary && img.isNew && (
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-amber-500/95 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                          New
                        </span>
                      )}

                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange-600 text-white shadow-xs">
                          <CheckIcon width={12} height={12} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
                Add photos in the Images step or add one below — photos stay
                local until you click Save / Publish.
              </div>
            )}

            {onAddFiles && (
              <div className="mt-3 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-800 hover:bg-slate-100"
                >
                  <PlusIcon width={14} height={14} />
                  <span>Add new photo (uploads on save)</span>
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
