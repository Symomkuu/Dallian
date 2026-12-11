'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HeartIcon,
  ChevronDownIcon,
  LayoutDashboardIcon,
  MenuIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
  XIcon,
} from 'lucide-react';

import { brand } from '@/data/brand';
import { useStore } from '@/contexts/StoreContext';
import type { ProductType } from '@/types';
import { fetchStoreProductDetail } from '@/utils/api';
import { cx } from '@/utils/format';
import { Logo } from './Logo';
import { SearchOverlay } from './SearchOverlay';

const emptySubscribe = () => () => {};

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Shop Wigs', to: '/shop' },
  { label: 'Shop Outfits', to: '/shop/outfits' },
  { label: 'Training', to: '/academy' },
  { label: 'Services', to: '/services' },
  { label: 'Latest News', to: '/news' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

const desktopNavLinks = navLinks.filter(
  (link) => link.to !== '/news' && link.to !== '/about' && link.to !== '/contact'
);
const moreNavLinks = navLinks.filter(
  (link) => link.to === '/news' || link.to === '/about'
);

export function Navbar() {
  const { cartCount, wishlist, setCartOpen, user } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const moreMenuRef = useRef<HTMLLIElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const pathname = usePathname();
  const productSlug = pathname.startsWith('/product/')
    ? decodeURIComponent(pathname.slice('/product/'.length))
    : null;
  const [productTypeLookup, setProductTypeLookup] = useState<{
    slug: string;
    type: ProductType;
  } | null>(null);
  const activeProductType =
    productSlug && productTypeLookup?.slug === productSlug
      ? productTypeLookup.type
      : null;

  const isLinkActive = (to: string) => {
    if (to === '/') {
      return pathname === '/';
    }
    if (to === '/shop') {
      return (
        pathname === '/shop' ||
        pathname.startsWith('/category/') ||
        (Boolean(productSlug) && activeProductType === 'wig')
      );
    }
    if (to === '/shop/outfits') {
      return (
        pathname === '/shop/outfits' ||
        (Boolean(productSlug) && activeProductType === 'clothing')
      );
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  };
  const moreIsActive = moreNavLinks.some((link) => isLinkActive(link.to));

  useEffect(() => {
    if (!moreOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!moreMenuRef.current?.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [moreOpen]);

  useEffect(() => {
    if (!productSlug) return;
    let active = true;

    fetchStoreProductDetail(productSlug)
      .then((product) => {
        if (active) {
          setProductTypeLookup({ slug: productSlug, type: product.product_type });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error('Could not determine product type for navigation.', error);
        }
      });

    return () => {
      active = false;
    };
  }, [productSlug]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Top Announcement Bar - Continuous Looping Marquee Moving Left to Right */}
      <div className="relative overflow-hidden bg-black py-2.5 text-white select-none border-b border-white/5">
        <div className="animate-marquee-right">
          {Array.from({ length: 10 }).map((_, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-3 px-6 text-[10px] tracking-[0.25em] uppercase text-white/90 sm:text-[11px]"
            >
              <span>{brand.announcement}</span>
              <span className="inline-block h-1 w-1 rounded-full bg-amber-400" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      <header
        className={cx(
          'sticky top-0 z-50 w-full border-b bg-cream/95 backdrop-blur-md transition-[box-shadow,border-color] duration-300',
          scrolled ? 'border-ink/10 shadow-card' : 'border-transparent'
        )}
      >
        <div className="mx-auto flex max-w-page items-center justify-between gap-2 px-3.5 py-2.5 sm:px-8 sm:py-3.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 shrink min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="-ml-1 p-1.5 sm:p-2 text-ink xl:hidden shrink-0"
            >
              <MenuIcon width={20} height={20} />
            </button>

            <Logo className="shrink min-w-0" />
          </div>

          <nav aria-label="Main" className="ml-auto hidden xl:block">
            <ul className="flex items-center gap-6 2xl:gap-8">
              {desktopNavLinks.map((link) => {
                const isActive = isLinkActive(link.to);
                return (
                  <li key={link.label}>
                    <Link
                      href={link.to}
                      className={cx(
                        'label-luxe relative inline-flex flex-col items-center whitespace-nowrap py-2 transition-all duration-200',
                        isActive
                          ? 'text-[#8B3A2A] font-bold'
                          : 'text-ink/65 hover:text-ink'
                      )}
                    >
                      <span>{link.label}</span>
                      {isActive && (
                        <span className="absolute -bottom-1 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#D99B26] via-[#8B3A2A] to-[#D99B26] shadow-2xs" />
                      )}
                    </Link>
                  </li>
                );
              })}
              <li ref={moreMenuRef} className="relative">
                <button
                  ref={moreButtonRef}
                  type="button"
                  aria-expanded={moreOpen}
                  aria-controls="desktop-more-menu"
                  onClick={() => setMoreOpen((open) => !open)}
                  className={cx(
                    'label-luxe relative inline-flex items-center gap-1 whitespace-nowrap py-2 transition-all duration-200',
                    moreIsActive ? 'text-[#8B3A2A] font-bold' : 'text-ink/65 hover:text-ink'
                  )}
                >
                  More
                  <ChevronDownIcon
                    aria-hidden="true"
                    width={13}
                    height={13}
                    className={cx('transition-transform', moreOpen && 'rotate-180')}
                  />
                  {moreIsActive && (
                    <span className="absolute -bottom-1 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#D99B26] via-[#8B3A2A] to-[#D99B26] shadow-2xs" />
                  )}
                </button>
                <ul
                  id="desktop-more-menu"
                  hidden={!moreOpen}
                  className="absolute right-0 top-full z-50 mt-2 min-w-44 rounded-xl border border-ink/10 bg-cream p-2 shadow-panel"
                >
                  {moreNavLinks.map((link) => (
                    <li key={link.to}>
                      <Link
                        href={link.to}
                        onClick={() => setMoreOpen(false)}
                        className={cx(
                          'label-luxe block whitespace-nowrap rounded-lg px-3 py-2.5 transition-colors',
                          isLinkActive(link.to)
                            ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold'
                            : 'text-ink/70 hover:bg-ink/5 hover:text-ink'
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              <li>
                <Link
                  href="/contact"
                  className={cx(
                    'label-luxe relative inline-flex flex-col items-center whitespace-nowrap py-2 transition-all duration-200',
                    isLinkActive('/contact')
                      ? 'text-[#8B3A2A] font-bold'
                      : 'text-ink/65 hover:text-ink'
                  )}
                >
                  <span>Contact</span>
                  {isLinkActive('/contact') && (
                    <span className="absolute -bottom-1 inset-x-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#D99B26] via-[#8B3A2A] to-[#D99B26] shadow-2xs" />
                  )}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1.5 lg:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="p-1.5 sm:p-2 text-ink transition-colors duration-200 hover:text-chestnut"
            >
              <SearchIcon width={20} height={20} className="sm:w-[21px] sm:h-[21px]" />
            </button>
            <Link
              href="/wishlist"
              aria-label={mounted && wishlist.length > 0 ? `Wishlist, ${wishlist.length} items` : 'Wishlist'}
              suppressHydrationWarning
              className="relative p-1.5 sm:p-2 text-ink transition-colors duration-200 hover:text-chestnut"
            >
              <HeartIcon width={20} height={20} className="sm:w-[23px] sm:h-[23px]" />
              {mounted && wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 sm:h-5 sm:min-w-5 items-center justify-center rounded-full bg-chestnut px-1 text-[10px] sm:text-[11px] font-bold text-cream shadow-xs ring-2 ring-cream">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={mounted && cartCount > 0 ? `Shopping bag, ${cartCount} items` : 'Shopping bag'}
              suppressHydrationWarning
              className="relative p-1.5 sm:p-2 text-ink transition-colors duration-200 hover:text-chestnut"
            >
              <ShoppingBagIcon width={22} height={22} strokeWidth={2} className="sm:w-[25px] sm:h-[25px]" />
              {mounted && cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 sm:-right-1 flex h-4 min-w-4 sm:h-5 sm:min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] sm:text-[11px] font-bold text-ink shadow-sm ring-2 ring-cream">
                  {cartCount}
                </span>
              )}
            </button>
            {mounted && user ? (
              <Link
                href={user.role === 'staff' ? '/admin/dashboard' : '/customer/dashboard'}
                aria-label="Dashboard"
                className="flex items-center gap-1.5 rounded-full border border-ink/20 bg-white/90 p-1.5 sm:px-3.5 sm:py-1.5 text-xs font-semibold tracking-wider uppercase text-ink shadow-2xs transition-all duration-200 hover:border-chestnut hover:bg-white hover:text-chestnut"
              >
                <LayoutDashboardIcon width={16} height={16} className="text-chestnut" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
            ) : (
              <Link
                href="/login"
                aria-label="Sign in / Account"
                className="flex items-center justify-center p-1.5 sm:p-2 text-ink transition-colors duration-200 hover:text-chestnut"
              >
                <UserIcon width={20} height={20} className="sm:w-[22px] sm:h-[22px]" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] xl:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/60"
          />

          <div className="relative flex h-full w-[86%] max-w-sm flex-col bg-cream shadow-panel">
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
              <Logo compact />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="p-2"
              >
                <XIcon width={20} height={20} />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 py-4">
              <ul className="space-y-1.5">
                {navLinks.map((link) => {
                  const isActive = isLinkActive(link.to);
                  return (
                    <li key={link.label}>
                      <Link
                        href={link.to}
                        onClick={() => setMenuOpen(false)}
                        className={cx(
                          'label-luxe flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-150',
                          isActive
                            ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold border-l-4 border-[#D99B26] shadow-2xs'
                            : 'text-ink/80 hover:bg-ink/5 hover:text-chestnut'
                        )}
                      >
                        <span>{link.label}</span>
                        {isActive && (
                          <span className="h-2 w-2 rounded-full bg-[#D99B26] shadow-xs" />
                        )}
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href="/wishlist"
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'label-luxe flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-150',
                      pathname === '/wishlist'
                        ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold border-l-4 border-[#D99B26] shadow-2xs'
                        : 'text-ink/80 hover:bg-ink/5 hover:text-chestnut'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <HeartIcon width={16} height={16} className={pathname === '/wishlist' ? 'text-[#8B3A2A]' : 'text-ink/70'} />
                      <span>Saved / Wishlist</span>
                    </span>
                    {mounted && wishlist.length > 0 ? (
                      <span className="rounded-full bg-chestnut px-2 py-0.5 text-[10px] font-bold text-cream">
                        {wishlist.length}
                      </span>
                    ) : (
                      pathname === '/wishlist' && (
                        <span className="h-2 w-2 rounded-full bg-[#D99B26] shadow-xs" />
                      )
                    )}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/track"
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'label-luxe flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-150',
                      pathname === '/track'
                        ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold border-l-4 border-[#D99B26] shadow-2xs'
                        : 'text-ink/80 hover:bg-ink/5 hover:text-chestnut'
                    )}
                  >
                    <span>Track Order</span>
                    {pathname === '/track' && (
                      <span className="h-2 w-2 rounded-full bg-[#D99B26] shadow-xs" />
                    )}
                  </Link>
                </li>
                <li>
                  <Link
                    href={mounted && user ? (user.role === 'staff' ? '/admin/dashboard' : '/customer/dashboard') : '/login'}
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'label-luxe flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-150',
                      (pathname === '/login' || pathname.startsWith('/admin') || pathname.startsWith('/customer'))
                        ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold border-l-4 border-[#D99B26] shadow-2xs'
                        : 'text-ink/80 hover:bg-ink/5 hover:text-chestnut'
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      {mounted && user ? (
                        <LayoutDashboardIcon width={16} height={16} className="text-chestnut" />
                      ) : (
                        <UserIcon width={16} height={16} />
                      )}
                      <span>{mounted && user ? 'Dashboard' : 'Sign In / Account'}</span>
                    </span>
                    {mounted && user ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {user.role === 'staff' ? 'Admin' : 'Member'}
                      </span>
                    ) : (
                      pathname === '/login' && (
                        <span className="h-2 w-2 rounded-full bg-[#D99B26] shadow-xs" />
                      )
                    )}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/faq"
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'label-luxe flex items-center justify-between py-3.5 px-4 rounded-xl transition-all duration-150',
                      pathname === '/faq'
                        ? 'bg-[#D99B26]/15 text-[#8B3A2A] font-bold border-l-4 border-[#D99B26] shadow-2xs'
                        : 'text-ink/80 hover:bg-ink/5 hover:text-chestnut'
                    )}
                  >
                    <span>FAQ</span>
                    {pathname === '/faq' && (
                      <span className="h-2 w-2 rounded-full bg-[#D99B26] shadow-xs" />
                    )}
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="border-t border-ink/10 px-5 py-5">
              <a
                href={`tel:${brand.phone.replace(/\s/g, '')}`}
                className="block font-serif text-lg text-ink"
              >
                {brand.phone}
              </a>
              <p className="mt-1 text-xs text-ink/55">
                {brand.addressLine1}, {brand.addressLine2}
              </p>
            </div>
          </div>
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default Navbar;