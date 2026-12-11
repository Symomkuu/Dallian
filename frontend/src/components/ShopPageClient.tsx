'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
  AlertCircle as AlertCircleIcon,
  SearchX as SearchXIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
} from 'lucide-react';

import type { Product, ProductType } from '@/types';
import {
  fetchStoreProducts,
  fetchStoreCategories,
  fetchStoreHairStyles,
  formatProductFromBackend,
  type StoreCategory,
  type StoreHairStyle,
} from '@/utils/api';
import { categoryMeta } from '@/data/products';
import { ProductGrid } from '@/components/ProductGrid';
import {
  ShopFilters,
  emptyFilters,
  type FilterState,
} from '@/components/ShopFilters';
import { SelectField } from '@/components/ui/SelectField';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Popular' },
];

const SUBTITLE_TEXT =
  'Curated HD lace frontals and premium human hair extensions designed for the woman who demands excellence as a standard.';

const heroImages = [
  '/shop-hero.jpg',
  '/shop-hero-2.jpg',
  '/shop-hero-3.jpg',
];

const outfitHeroImages = ['/landscapedress1.jpg', '/landscapedress.jpg', '/landscapedress2.jpg'];

function TypewriterText({ text }: { text: string }) {
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timeout: NodeJS.Timeout;

    if (!isDeleting) {
      if (displayText.length < text.length) {
        timeout = setTimeout(() => {
          setDisplayText(text.slice(0, displayText.length + 1));
        }, 32);
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(true);
        }, 3500);
      }
    } else {
      if (displayText.length > 0) {
        timeout = setTimeout(() => {
          setDisplayText(text.slice(0, displayText.length - 1));
        }, 16);
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(false);
        }, 500);
      }
    }

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, text]);

  return (
    <span className="relative inline">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{displayText}</span>
      <span
        aria-hidden="true"
        className="inline-block w-[2px] h-[1em] ml-0.5 bg-gold align-baseline animate-pulse shadow-sm"
      />
    </span>
  );
}

function WordRevealText({ text }: { text: string }) {
  const words = text.split(' ');
  const wordCount = words.length;
  const [visibleWords, setVisibleWords] = useState(0);

  useEffect(() => {
    let nextWord = 0;
    let timeout: NodeJS.Timeout;

    const revealNextWord = () => {
      timeout = setTimeout(() => {
        if (nextWord === wordCount) {
          setVisibleWords(0);
          nextWord = 0;
        } else {
          setVisibleWords(nextWord + 1);
          nextWord += 1;
        }

        revealNextWord();
      }, nextWord === wordCount ? 2500 : 220);
    };

    revealNextWord();
    return () => clearTimeout(timeout);
  }, [text, wordCount]);

  return (
    <span className="relative inline">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span
            key={`${word}-${index}`}
            className={`inline-block ${
              index < visibleWords
                ? 'animate-outfit-word-reveal'
                : 'outfit-word-hidden'
            } ${
              index < words.length - 1 ? 'mr-[0.3em]' : ''
            }`}
          >
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

function ShopHero({ productType }: { productType: ProductType }) {
  const [active, setActive] = useState(0);
  const displayImages = productType === 'wig' ? heroImages : outfitHeroImages;
  const subtitle =
    productType === 'wig'
      ? SUBTITLE_TEXT
      : 'Explore carefully chosen outfits for everyday confidence, special occasions, and everything in between.';

  useEffect(() => {
    if (displayImages.length <= 1) return;

    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % displayImages.length);
    }, 2800);

    return () => clearInterval(id);
  }, [displayImages.length]);

  const activeImage = displayImages.length ? active % displayImages.length : 0;
  return (
    <section className="relative isolate flex h-[260px] items-center overflow-hidden bg-ink sm:h-[320px] lg:h-[380px]">
      {/* Carousel slides */}
      {displayImages.map((src, index) => (
        <div
          key={src}
          className="absolute inset-0"
        >
          <Image
            src={src}
            alt={productType === 'clothing' ? 'Clothing collection' : ''}
            fill
            sizes="100vw"
            loading={index === 0 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            className={`object-cover object-[70%_20%] transition-opacity duration-700 ease-in-out ${
              index === activeImage ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      ))}

      {/* Dynamic Gradient Overlay: Completely clear across left and middle, soft dark feathering only on far right */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent from-45% via-black/35 via-70% to-black/75 sm:from-55% sm:via-black/30 sm:via-75% sm:to-black/70" />

      <div className="relative mx-auto w-full max-w-page px-5 sm:px-8">
        <div className="ml-auto max-w-[85%] text-right sm:max-w-md lg:max-w-lg lg:pr-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          <div className="mb-2 flex items-center justify-end gap-2 sm:mb-3 sm:gap-3">
            <span className="h-px w-6 bg-gold sm:w-10" />
            <span className="text-[10px] font-medium tracking-[0.25em] text-white/85 sm:text-xs sm:tracking-[0.3em]">
              {productType === 'wig' ? 'CROWN OF DISTINCTION' : 'THE OUTFIT EDIT'}
            </span>
          </div>

          <h1 className="font-serif text-2xl italic leading-[1.15] text-white sm:text-3xl lg:text-5xl animate-hero-land">
            {productType === 'wig' ? 'The Art of Unspoken Elegance' : 'Shop Clothes & Outfits in Kenya'}
          </h1>

          <p className="mt-2 text-xs leading-relaxed text-white/85 sm:mt-3 sm:text-base min-h-[3.6rem] sm:min-h-[3rem]">
            {productType === 'clothing' ? (
              <WordRevealText text={subtitle} />
            ) : (
              <TypewriterText text={subtitle} />
            )}
          </p>
        </div>
      </div>

      {/* Carousel dots */}
      {displayImages.length > 1 && (
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-2 sm:bottom-4">
          {displayImages.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Show slide ${index + 1}`}
              onClick={() => setActive(index)}
              className={`h-1.5 rounded-full transition-all ${
                index === activeImage ? 'w-6 bg-gold' : 'w-1.5 bg-white/50'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function ShopPageClient({
  productType,
  initialProducts,
}: {
  productType: ProductType;
  initialProducts?: Product[];
}) {
  const searchParams = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const badge = searchParams.get('badge');
  const categoryParam = searchParams.get('category');
  const styleParam = productType === 'wig' ? searchParams.get('style') : null;
  const shopPath = productType === 'wig' ? '/shop' : '/shop/outfits';
  const hasInitialProducts = initialProducts !== undefined;

  // Interactive filter state synchronized with URL parameters
  const [prevParams, setPrevParams] = useState({ categoryParam, styleParam, productType });
  const [userFilters, setUserFilters] = useState<FilterState | null>(null);

  // If search params changed externally, reset user override during render (official React pattern)
  if (
    prevParams.categoryParam !== categoryParam ||
    prevParams.styleParam !== styleParam ||
    prevParams.productType !== productType
  ) {
    setPrevParams({ categoryParam, styleParam, productType });
    setUserFilters(null);
  }

  const filters: FilterState = useMemo(() => {
    if (userFilters !== null) {
      return userFilters;
    }
    return {
      ...emptyFilters,
      categories: categoryParam ? [categoryParam] : [],
      styles: styleParam ? [styleParam] : [],
    };
  }, [userFilters, categoryParam, styleParam]);

  const setFilters = React.useCallback((next: FilterState | ((prev: FilterState) => FilterState)) => {
    if (typeof next === 'function') {
      setUserFilters((current) => {
        const base = current ?? {
          ...emptyFilters,
          categories: categoryParam ? [categoryParam] : [],
          styles: styleParam ? [styleParam] : [],
        };
        return next(base);
      });
    } else {
      setUserFilters(next);
    }
  }, [categoryParam, styleParam]);

  const [sort, setSort] = useState(searchParams.get('sort') ?? 'featured');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [productList, setProductList] = useState<Product[]>(() => initialProducts ?? []);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [hairstyles, setHairStyles] = useState<StoreHairStyle[]>([]);
  const [loading, setLoading] = useState(!hasInitialProducts);
  const [loadedProductType, setLoadedProductType] = useState<ProductType | null>(
    hasInitialProducts ? productType : null
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const isLoading = loading || loadedProductType !== productType;
  const currentLoadError = loadedProductType === productType ? loadError : null;

  const loadData = React.useCallback(() => {
    setLoading(true);
    setLoadError(null);

    Promise.all([
      fetchStoreCategories(productType).catch(() => []),
      productType === 'wig' ? fetchStoreHairStyles().catch(() => []) : Promise.resolve([]),
      fetchStoreProducts({ product_type: productType, page_size: 100 }),
    ])
      .then(([cats, styles, productsRes]) => {
        if (Array.isArray(cats)) {
          setCategories(cats);
        }
        if (Array.isArray(styles)) {
          setHairStyles(styles);
        }
        if (productsRes && productsRes.results) {
          setProductList(productsRes.results.map(formatProductFromBackend));
        }
      })
      .catch((err: unknown) => {
        const errMsg =
          err instanceof Error
            ? err.message
            : 'Unable to connect to the shop catalogue.';
        setLoadError(errMsg);
        toast.error('Could not load shop collection', {
          description: errMsg,
        });
      })
      .finally(() => {
        setLoadedProductType(productType);
        setLoading(false);
      });
  }, [productType]);

  useEffect(() => {
    let active = true;

    const productsRequest =
      initialProducts === undefined
        ? fetchStoreProducts({ product_type: productType, page_size: 100 })
        : Promise.resolve(null);

    Promise.all([
      fetchStoreCategories(productType).catch(() => []),
      productType === 'wig' ? fetchStoreHairStyles().catch(() => []) : Promise.resolve([]),
      productsRequest,
    ])
      .then(([cats, styles, productsRes]) => {
        if (!active) return;
        setLoadError(null);
        if (Array.isArray(cats)) {
          setCategories(cats);
        }
        if (Array.isArray(styles)) {
          setHairStyles(styles);
        }
        if (productsRes && productsRes.results) {
          setProductList(productsRes.results.map(formatProductFromBackend));
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const errMsg =
          err instanceof Error
            ? err.message
            : 'Unable to connect to the shop catalogue.';
        setLoadError(errMsg);
        toast.error('Could not load shop collection', {
          description: errMsg,
        });
      })
      .finally(() => {
        if (!active) return;
        setLoadedProductType(productType);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialProducts, productType]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = productList.filter((product) => {
      if (filters.categories.length) {
        const matchesCategory = filters.categories.some((catFilter) => {
          const filterLower = catFilter.trim().toLowerCase();
          const productCat = (product.category || '').toLowerCase();
          const productSlug = (product.categorySlug || '').toLowerCase();
          const metaLabel = (
            categoryMeta[catFilter as keyof typeof categoryMeta]?.label || ''
          ).toLowerCase();

          return (
            productSlug === filterLower ||
            productCat === filterLower ||
            (metaLabel && productCat === metaLabel) ||
            (filterLower === 'human-hair' && productCat.includes('human')) ||
            (filterLower === 'futura' && productCat.includes('futura'))
          );
        });

        if (!matchesCategory) {
          return false;
        }
      }

      if (filters.styles.length) {
        const matchesStyle = filters.styles.some((styleFilter) => {
          const filterLower = styleFilter.trim().toLowerCase();
          const filterSlug = filterLower.replace(/\s+/g, '-');
          const productStyle = (product.style || '').trim().toLowerCase();
          const productStyleSlug = (product.hairstyleSlug || '').trim().toLowerCase();

          if (!productStyle && !productStyleSlug) {
            return false;
          }

          return (
            (productStyle && (productStyle === filterLower || productStyle === filterSlug)) ||
            (productStyleSlug && (productStyleSlug === filterLower || productStyleSlug === filterSlug))
          );
        });

        if (!matchesStyle) {
          return false;
        }
      }

      if (
        filters.availability.length &&
        !filters.availability.includes(product.availability)
      ) {
        return false;
      }

      if (product.price > filters.maxPrice) {
        return false;
      }

      if (
        badge === 'featured' &&
        !product.badges?.includes('featured')
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          product.name,
          product.style,
          product.shortDescription,
          product.description,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });

    const sorted = [...filtered];

    if (sort === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    }

    if (sort === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    }

    if (sort === 'newest') {
      sorted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }

    if (sort === 'popular') {
      sorted.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }

    if (sort === 'featured') {
      sorted.sort(
        (a, b) =>
          Number(b.badges?.includes('featured')) -
          Number(a.badges?.includes('featured'))
      );
    }

    return sorted;
  }, [productList, filters, sort, query, badge]);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });

    window.history.replaceState(null, '', `?${next.toString()}`);
  };

  return (
    <>
      <ShopHero productType={productType} />

      <div className="mx-auto max-w-page gap-8 px-4 pb-8 sm:gap-10 sm:px-8 sm:pb-10 lg:flex lg:pb-14">
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-28">
            <ShopFilters
              value={filters}
              onChange={setFilters}
              resultCount={results.length}
              availableCategories={categories}
              availableHairStyles={hairstyles}
              showHairStyles={productType === 'wig'}
              showDefaultCategories={productType === 'wig'}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between gap-3 py-3 lg:justify-end">
            <Button
              variant="secondary"
              size="sm"
              className="lg:hidden"
              onClick={() => setDrawerOpen(true)}
            >
              <SlidersHorizontalIcon width={14} height={14} />
              Filters
            </Button>

            <SelectField
              label="Sort by"
              hideLabel
              value={sort}
              options={sortOptions}
              onChange={(event) => {
                const value = event.target.value;
                setSort(value);
                updateParams({ sort: value });
              }}
              className="w-36 sm:w-44"
            />
          </div>

          {!isLoading && currentLoadError && results.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-ink/15 bg-white px-6 py-14 text-center sm:px-8 sm:py-16">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600">
                <AlertCircleIcon width={24} height={24} />
              </div>

              <h2 className="font-serif text-xl text-ink sm:text-2xl">
                Could not load collection
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
                We encountered an issue connecting to our shop catalogue. Please check your internet connection and try again.
              </p>

              <Button className="mt-7" onClick={loadData}>
                Retry Loading
              </Button>
            </div>
          ) : !isLoading && results.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-ink/15 bg-white px-6 py-14 text-center sm:px-8 sm:py-16">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 text-chestnut">
                <SearchXIcon width={22} height={22} />
              </div>

              <h2 className="font-serif text-xl text-ink sm:text-2xl">
                No pieces match those filters
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
                Try widening the price range or clearing a filter. Our team can
                also recommend something close to what you have in mind.
              </p>

              <Button
                className="mt-7"
                onClick={() => {
                  setFilters(emptyFilters);
                  window.history.replaceState(null, '', shopPath);
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <ProductGrid products={results} loading={isLoading} />
          )}
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[65] lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-ink/55"
          />

          <div className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto bg-cream px-4 pb-6 pt-5 shadow-panel sm:px-5">
            <ShopFilters
              value={filters}
              onChange={setFilters}
              onClose={() => setDrawerOpen(false)}
              resultCount={results.length}
              availableCategories={categories}
              availableHairStyles={hairstyles}
              showHairStyles={productType === 'wig'}
              showDefaultCategories={productType === 'wig'}
            />

            <Button
              size="lg"
              className="mt-2 w-full"
              onClick={() => setDrawerOpen(false)}
            >
              Show {results.length} Pieces
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
