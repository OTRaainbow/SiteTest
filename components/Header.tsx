'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  ShoppingBag,
  Sun,
  Moon,
  Menu,
  X,
  User,
  Heart,
  ChevronLeft,
  Code2,
  Palette,
  Calculator,
  LayoutGrid,
  Settings,
  Headphones,
  BookOpen,
} from 'lucide-react';
import type { BrandSettings, CategoryItem, NavigationSettings } from '@/types/cms';
import type { NavMenuItem } from '@/types/admin';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface HeaderProps {
  brand?: BrandSettings;
  categories?: CategoryItem[];
  navigation?: NavigationSettings;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategorySelect: (catId: string) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenCodeModal: () => void;
  onOpenColorPicker: () => void;
  onOpenAuth: () => void;
  onOpenSupport?: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  brand = CLEAN_BASE_SITE_CONFIG.brand,
  categories = CLEAN_BASE_SITE_CONFIG.categories,
  navigation = CLEAN_BASE_SITE_CONFIG.navigation,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategorySelect,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenCodeModal,
  onOpenColorPicker,
  onOpenAuth,
  onOpenSupport,
  isDark,
  onToggleTheme,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileDrawerOpen]);

  const scrollToSection = (id: string) => {
    setMobileDrawerOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const hasValidLogo =
    Boolean(brand.logoUrl) && failedLogoUrl !== brand.logoUrl;
  const showLogoImage =
    hasValidLogo && (brand.logoMode === 'image' || brand.logoMode === 'both');
  const showWordmark =
    brand.logoMode === 'wordmark' ||
    brand.logoMode === 'both' ||
    !hasValidLogo;

  const headerLinks = (
    navigation?.headerLinks || CLEAN_BASE_SITE_CONFIG.navigation?.headerLinks || []
  ).filter((item) => item.visible !== false);

  const handleModalNav = (item: NavMenuItem) => {
    setMobileDrawerOpen(false);
    if (item.targetSlug === 'ral-studio') onOpenColorPicker();
    else if (item.targetSlug === 'wp-code') onOpenCodeModal();
    else if (item.targetSlug === 'support' && onOpenSupport) onOpenSupport();
    else scrollToSection('products-section');
  };

  const renderNavLink = (item: NavMenuItem) => {
    const baseClass =
      'hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[var(--ink)] cursor-pointer';

    if (item.type === 'modal') {
      return (
        <button key={item.id} onClick={() => handleModalNav(item)} className={baseClass}>
          {item.label}
        </button>
      );
    }
    if (item.type === 'anchor' || item.href.startsWith('#')) {
      const targetId = item.href.replace(/^#/, '');
      return (
        <a
          key={item.id}
          href={item.href}
          onClick={(e) => {
            e.preventDefault();
            scrollToSection(targetId);
          }}
          className={baseClass}
        >
          {item.label}
        </a>
      );
    }
    return (
      <Link key={item.id} href={item.href} className={baseClass}>
        {item.label}
      </Link>
    );
  };

  const renderBrandMark = (compact = false) => (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      {showLogoImage && (
        <img
          src={brand.logoUrl}
          alt={brand.logoAlt || brand.siteName}
          referrerPolicy="no-referrer"
          onError={() => setFailedLogoUrl(brand.logoUrl)}
          className={`${compact ? 'h-7' : 'h-8 sm:h-9'} w-auto max-w-[140px] object-contain rounded`}
        />
      )}
      {showWordmark && (
        <span
          className={`${
            compact ? 'text-lg' : 'text-xl sm:text-2xl'
          } font-extrabold tracking-tight text-[var(--ink)] font-mono-tech`}
        >
          {brand.wordmark || 'molino'}
        </span>
      )}
    </span>
  );

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--canvas)]/92 backdrop-blur-md border-b border-[var(--hairline)]">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[var(--ink)] hover:bg-[var(--pedestal)] rounded-lg transition-colors cursor-pointer"
              aria-label="باز کردن منوی کناری"
            >
              <Menu className="w-5 h-5" />
            </button>

            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={brand.siteName}
              className="whitespace-nowrap shrink-0"
            >
              {renderBrandMark(false)}
            </a>
          </div>

          <nav
            aria-label="منوی اصلی"
            className="hidden md:flex items-center gap-4 lg:gap-6 text-[13px] font-medium text-[var(--ink-muted)] overflow-x-auto no-scrollbar"
          >
            {headerLinks.slice(0, 6).map((item) => renderNavLink(item))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
              aria-label="جستجوی محصولات"
              title="جستجو"
            >
              <Search className="w-4 h-4" />
            </button>

            {onOpenSupport && (
              <button
                onClick={onOpenSupport}
                className="hidden lg:flex min-w-[38px] min-h-[38px] rounded-lg items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                aria-label="پشتیبانی و ثبت تیکت"
                title="پشتیبانی مشتریان"
              >
                <Headphones className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onToggleTheme}
              className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
              aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              title={isDark ? 'حالت روشن' : 'حالت تاریک'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={onOpenAuth}
              className="hidden sm:flex min-w-[38px] min-h-[38px] rounded-lg items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer relative"
              aria-label="حساب کاربری و علاقه‌مندی‌ها"
              title="حساب کاربری"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[9px] font-bold text-[var(--accent)] tabular-nums leading-none">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenCart}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 min-h-[40px] sm:min-h-[38px] px-3 sm:px-4 rounded-lg text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              aria-label={`سبد خرید با ${cartCount} کالا`}
            >
              <ShoppingBag className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden xs:inline sm:inline">سبد خرید</span>
              <span>({cartCount.toLocaleString('fa-IR')})</span>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-[var(--hairline)] bg-[var(--surface)] px-4 sm:px-6 py-3">
            <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
              <div className="flex-1 flex items-center gap-2 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[44px]">
                <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (e.target.value.trim().length > 0) {
                      document
                        .getElementById('products-section')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                  }}
                  placeholder="جستجوی رنگ اکریلیک، اپوکسی، کد RAL یا ابزار..."
                  className="w-full bg-transparent text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-hidden"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] px-2 py-1 cursor-pointer whitespace-nowrap"
                  >
                    پاک کردن
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    onCategorySelect(e.target.value);
                    scrollToSection('products-section');
                  }}
                  aria-label="فیلتر دسته‌بندی"
                  className="flex-1 sm:flex-none bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[44px] text-xs text-[var(--ink)] outline-hidden cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => setSearchOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="منوی ناوبری موبایل"
        >
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
          />

          <aside className="fixed inset-y-0 right-0 w-[85vw] max-w-xs bg-[var(--surface)] text-[var(--ink)] border-l border-[var(--hairline)] shadow-2xl flex flex-col">
            <div className="px-5 h-14 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
              {renderBrandMark(true)}
              <button
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="بستن منو"
                className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
              <div className="space-y-1">
                <p className="px-2 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
                  دسترسی اصلی
                </p>

                <button
                  onClick={() => scrollToSection('products-section')}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <LayoutGrid className="w-4 h-4 text-[var(--ink-muted)]" />
                    <span>کاتالوگ محصولات</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </button>

                <button
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenColorPicker();
                  }}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Palette className="w-4 h-4 text-[var(--ink-muted)]" />
                    <span>استودیو رنگ RAL</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </button>

                <button
                  onClick={() => scrollToSection('studio-tools-section')}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Calculator className="w-4 h-4 text-[var(--ink-muted)]" />
                    <span>محاسبه‌گر متراژ و لیتراژ</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </button>

                <Link
                  href="/blog"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <BookOpen className="w-4 h-4 text-[var(--ink-muted)]" />
                    <span>مجله و مقالات فنی</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </Link>

                <Link
                  href="/pages/faq"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Headphones className="w-4 h-4 text-[var(--ink-muted)]" />
                    <span>سوالات متداول و تماس</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </Link>

                <button
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenCodeModal();
                  }}
                  className="w-full min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Code2 className="w-4 h-4 text-[var(--accent)]" />
                    <span>پکیج قالب وردپرس (ZIP)</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </button>
              </div>

              <div className="space-y-1 pt-2 border-t border-[var(--hairline)]">
                <p className="px-2 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
                  دسته‌بندی‌های تخصصی
                </p>
                {categories
                  .filter((c) => c.id !== 'all')
                  .map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          onCategorySelect(cat.id);
                          scrollToSection('products-section');
                        }}
                        className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--pedestal)] text-[var(--ink)] font-bold'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)]/60'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span className="tabular-nums text-[11px]">{cat.count}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="p-4 border-t border-[var(--hairline)] bg-[var(--pedestal)]/60 space-y-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Link
                href="/admin"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] flex items-center justify-between text-xs font-semibold text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[var(--accent)]" />
                  <span>پنل مدیریت و حسابداری</span>
                </span>
                <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
              </Link>

              {onOpenSupport && (
                <button
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenSupport();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] flex items-center justify-between text-xs font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[var(--accent)]" />
                    <span>ثبت تیکت پشتیبانی</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                </button>
              )}

              <button
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenAuth();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] flex items-center justify-between text-xs font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span>حساب کاربری / همکاران</span>
                </span>
                {wishlistCount > 0 && (
                  <span className="text-[var(--accent)] tabular-nums">
                    {wishlistCount} علاقه‌مندی
                  </span>
                )}
              </button>

              <button
                onClick={onToggleTheme}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] flex items-center justify-between text-xs font-medium cursor-pointer"
              >
                <span>{isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}</span>
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
