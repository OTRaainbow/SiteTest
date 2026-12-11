'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import type { CategoryItem, ClassicHeroSlide } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface ClassicHomeHeroProps {
  brandName?: string;
  slides?: ClassicHeroSlide[];
  categories?: CategoryItem[];
  contactPhone?: string;
  onCategorySelect: (catId: string) => void;
  selectedCategory: string;
  onOpenColorPicker: () => void;
}

export const ClassicHomeHero: React.FC<ClassicHomeHeroProps> = ({
  brandName = CLEAN_BASE_SITE_CONFIG.brand.siteName,
  slides = [],
  categories = CLEAN_BASE_SITE_CONFIG.categories,
  contactPhone = '',
  onCategorySelect,
  selectedCategory,
  onOpenColorPicker,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const hasSlides = slides.length > 0;
  const activeIdx = hasSlides ? currentSlide % slides.length : 0;
  const current = hasSlides ? slides[activeIdx] : null;
  const sidebarCategories = categories.filter((c) => c.id !== 'all');

  return (
    <div className="space-y-4">
      <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {sidebarCategories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                onCategorySelect(cat.id);
                document
                  .getElementById('products-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                  : 'bg-[var(--surface)] text-[var(--ink-muted)] border-[var(--hairline)] hover:text-[var(--ink)]'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <aside className="lg:col-span-3 hidden lg:flex flex-col justify-between classic-home-menu">
          <div>
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-[var(--hairline)] px-2">
              <h3 className="text-xs font-bold text-[var(--ink)]">دسته‌بندی تخصصی</h3>
              <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                {sidebarCategories.length.toLocaleString('fa-IR')} گروه
              </span>
            </div>

            <ul>
              {sidebarCategories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <li key={cat.id}>
                    <a
                      href="#products-section"
                      onClick={(e) => {
                        e.preventDefault();
                        onCategorySelect(cat.id);
                        document
                          .getElementById('products-section')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={
                        isSelected
                          ? '!text-[var(--ink)] !bg-[var(--pedestal)] font-semibold'
                          : ''
                      }
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {cat.count}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--hairline)] px-2 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[var(--ink-muted)]">مشاوره رنگ و پروژه</div>
              {contactPhone ? (
                <div
                  className="text-sm font-bold text-[var(--ink)] mt-0.5 tabular-nums"
                  dir="ltr"
                >
                  {contactPhone}
                </div>
              ) : (
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  ارتباط از طریق پنل
                </div>
              )}
            </div>
            <button
              onClick={onOpenColorPicker}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
            >
              استودیو RAL
            </button>
          </div>
        </aside>

        {current ? (
          <div className="lg:col-span-9 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-6 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 order-2 md:order-1">
              <div className="space-y-3 sm:space-y-4">
                {current.kicker && (
                  <p className="text-xs font-medium text-[var(--accent)]">
                    {current.kicker}
                  </p>
                )}
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--ink)] leading-[1.25] max-w-lg">
                  {current.title || brandName}
                </h1>
                {current.subtitle && (
                  <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-md">
                    {current.subtitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--hairline)]">
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  <button
                    onClick={() => {
                      onCategorySelect('all');
                      document
                        .getElementById('products-section')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 min-h-[44px] px-4 sm:px-5 rounded-lg text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <span>{current.cta || 'مشاهده کاتالوگ محصولات'}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={onOpenColorPicker}
                    className="min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    پیش‌نمایش دیوار
                  </button>
                </div>

                {slides.length > 1 && (
                  <div className="flex items-center gap-1.5 mr-auto sm:mr-0">
                    <button
                      onClick={() =>
                        setCurrentSlide(
                          (prev) => (prev - 1 + slides.length) % slides.length
                        )
                      }
                      aria-label="اسلاید قبلی"
                      className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums px-1">
                      {activeIdx + 1} / {slides.length}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentSlide((prev) => (prev + 1) % slides.length)
                      }
                      aria-label="اسلاید بعدی"
                      className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-6 relative h-56 sm:h-72 md:h-auto md:min-h-[380px] bg-[var(--pedestal)] order-1 md:order-2 flex items-center justify-center">
              {current.image ? (
                <img
                  src={current.image}
                  alt={current.title || brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center text-xs text-[var(--ink-muted)]">
                  تصویر اسلاید در بخش مدیریت محتوا تنظیم می‌شود.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-9 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
                <Layers className="w-4 h-4" />
                <span>ساختار پایه فروشگاه</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] leading-snug">
                {brandName}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                هنوز اسلاید یا بنر تبلیغاتی در پایگاه داده ثبت نشده است. تمامی بنرها و محصولات از طریق پنل مدیریت و بخش محتوا قابل افزودن هستند.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--hairline)]">
              <button
                onClick={() => {
                  onCategorySelect('all');
                  document
                    .getElementById('products-section')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 min-h-[42px] px-5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <span>مشاهده کاتالوگ محصولات</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg border border-[var(--hairline)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--pedestal)]"
              >
                تنظیم اسلایدها در پنل مدیریت
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
