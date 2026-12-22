'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Link } from '@/components/RouterCompat';
import { motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../contexts/StoreContext';
import { formatKsh } from '../utils/format';
import { getVariantPriceOverride } from '../utils/productPricing';

interface QuickViewModalProps {
  product: Product | null;
  initialColor?: string;
  onClose: () => void;
}

export function QuickViewModal({ product, initialColor, onClose }: QuickViewModalProps) {
  const { addToCart } = useStore();
  const selectedInitialColor = product?.colors?.find(
    (option) => option.name === initialColor
  )?.name;
  const selectionKey = `${product?.id ?? ''}:${selectedInitialColor ?? ''}`;
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  const [size, setSize] = useState<string | null>(() => product?.sizes?.[0]?.name ?? null);
  const [length, setLength] = useState<number | null>(() => product?.lengths?.[0] ?? null);
  const [color, setColor] = useState<string | null>(
    () => selectedInitialColor ?? product?.colors?.[0]?.name ?? null
  );
  const [hasSelectedColor, setHasSelectedColor] = useState(Boolean(selectedInitialColor));

  if (prevSelectionKey !== selectionKey) {
    setPrevSelectionKey(selectionKey);
    setSize(product?.sizes?.[0]?.name ?? null);
    setLength(product?.lengths?.[0] ?? null);
    setColor(selectedInitialColor ?? product?.colors?.[0]?.name ?? null);
    setHasSelectedColor(Boolean(selectedInitialColor));
  }

  // Handle ESC key press
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!product) return null;

  const soldOut = product.availability === 'out-of-stock';

  const selectedColorObj = product.colors?.find((c) => c.name === color);
  const activePrice =
    getVariantPriceOverride(product, { size: size ?? undefined, color: color ?? undefined }) ??
    product.price;

  const modalImage =
    (hasSelectedColor ? selectedColorObj?.image : undefined) ||
    product.images?.[0] ||
    '/ee976c31-e0c9-4d59-a85f-bc2c81c58448.jpg';
  const productHref = `/product/${product.slug}${
    hasSelectedColor && color
      ? `?color=${encodeURIComponent(color)}`
      : ''
  }`;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-xs"
      />

      {/* Modal Card */}
      <motion.div
        role="dialog"
        aria-label={`${product.name} quick view`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="relative grid w-full max-w-3xl overflow-hidden bg-[#FAF7F2] shadow-2xl sm:grid-cols-2"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-10 p-1 text-ink/40 transition-colors hover:text-ink"
        >
          <XIcon width={18} height={18} />
        </button>

        {/* Product Image */}
        <div className="relative bg-[#F5EFE6] max-sm:aspect-[4/5] min-h-[300px]">
          <Image
            src={modalImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, 50vw"
            className="object-cover transition-all duration-300"
            unoptimized
          />
        </div>

        {/* Details & Actions */}
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            {product.category && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/50">
                {product.category}
              </p>
            )}

            <h2 className="mt-1.5 font-serif text-2xl font-normal text-ink">
              {product.name}
            </h2>



            <p className="mt-4 font-serif text-xl font-normal text-ink">
              {formatKsh(activePrice)}
            </p>

            {(product.shortDescription || product.description) && (
              <p className="mt-3 text-xs leading-relaxed text-ink/65 line-clamp-3">
                {product.shortDescription || product.description}
              </p>
            )}

            {/* Size / Length Options */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/60">
                  Size / Length {size && <span className="font-normal text-ink">— {size}</span>}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.sizes.map((option) => {
                    const isSelected = size === option.name;
                    return (
                      <button
                        key={option.name}
                        type="button"
                        onClick={() => setSize(option.name)}
                        className={`flex h-10 min-w-12 items-center justify-center border px-2.5 text-xs font-medium transition-all ${
                          isSelected
                            ? 'border-[#D99B26] bg-[#FAF7F2] font-semibold text-ink ring-1 ring-[#D99B26]'
                            : 'border-ink/20 bg-white text-ink/70 hover:border-ink/40'
                        }`}
                      >
                        {option.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colour Options */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/60">
                  Colour — <span className="uppercase text-ink">{color}</span>
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  {product.colors.map((option) => {
                    const isSelected = color === option.name;
                    return (
                      <button
                        key={option.name}
                        type="button"
                        onClick={() => {
                          setColor(option.name);
                          setHasSelectedColor(true);
                        }}
                        aria-label={option.name}
                        aria-pressed={isSelected}
                        className={`h-7 w-7 rounded-full transition-all ${
                          isSelected
                            ? 'ring-2 ring-ink ring-offset-2'
                            : 'border border-ink/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: option.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-4 text-xs font-medium text-emerald-700">In Stock</p>
          </div>

          {/* Buttons */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={soldOut}
              onClick={() => {
                addToCart(product, {
                  length: length ?? undefined,
                  size: size ?? undefined,
                  color: color ?? undefined,
                  capType: product.capTypes?.[0] ?? 'Lace Front',
                  price: activePrice,
                });
                onClose();
              }}
              className="w-full bg-black py-3.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-black/85 disabled:bg-ink/30"
            >
              {soldOut ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <Link
              to={productHref}
              onClick={onClose}
              className="block text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/70 transition-colors hover:text-ink"
            >
              View Full Details
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}