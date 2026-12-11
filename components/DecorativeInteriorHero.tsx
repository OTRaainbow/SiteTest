'use client';

import React from 'react';
import { ArrowLeft, Palette, Brush, Layers, Home, Box } from 'lucide-react';
import type { HeroSettings } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface DecorativeInteriorHeroProps {
  brandName?: string;
  decorativeHero?: HeroSettings['decorativeHero'];
  onCategorySelect: (catId: string) => void;
  onOpenColorPicker: () => void;
}

export const DecorativeInteriorHero: React.FC<DecorativeInteriorHeroProps> = ({
  brandName = CLEAN_BASE_SITE_CONFIG.brand.siteName,
  decorativeHero = CLEAN_BASE_SITE_CONFIG.heroes.decorativeHero,
  onCategorySelect,
  onOpenColorPicker,
}) => {
  const quickShortcuts = [
    { name: 'رنگ‌های ساختمانی', icon: Layers, catId: 'architectural-paint' },
    { name: 'رنگ روغنی و چوب', icon: Home, catId: 'oil-paint' },
    { name: 'اپوکسی و صنعتی', icon: Box, catId: 'industrial-epoxy' },
    { name: 'ابزار و قلم‌مو', icon: Brush, catId: 'tools-brushes' },
    { name: 'استودیو شید RAL', icon: Palette, isColorModal: true },
  ];

  const heroTitle = decorativeHero.title || brandName;

  return (
    <div className="space-y-5 sm:space-y-8">
      <div className="rounded-xl overflow-hidden bg-[var(--pedestal)] border border-[var(--hairline)] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div
          className={`${
            decorativeHero.image ? 'md:col-span-6' : 'md:col-span-12'
          } p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4 order-2 md:order-1`}
        >
          {decorativeHero.kicker && (
            <p className="text-xs font-medium text-[var(--accent)]">
              {decorativeHero.kicker}
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--ink)] leading-snug">
            {heroTitle}
          </h1>
          {decorativeHero.subtitle && (
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-md">
              {decorativeHero.subtitle}
            </p>
          )}
          <div className="pt-1 sm:pt-2">
            <a
              href="#products-section"
              className="inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 text-xs font-semibold min-h-[44px] px-6 rounded-lg transition-opacity"
            >
              <span>{decorativeHero.ctaText || 'مشاهده کاتالوگ محصولات'}</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {decorativeHero.image && (
          <div className="md:col-span-6 h-56 sm:h-72 md:h-auto md:min-h-[380px] order-1 md:order-2">
            <img
              src={decorativeHero.image}
              alt={heroTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        {quickShortcuts.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              onClick={() => {
                if (item.isColorModal) {
                  onOpenColorPicker();
                } else if (item.catId) {
                  onCategorySelect(item.catId);
                  document
                    .getElementById('products-section')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className={`min-h-[76px] flex flex-col items-center justify-center gap-2 p-3.5 sm:p-4 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer group ${
                idx === quickShortcuts.length - 1 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <Icon className="w-5 h-5 text-[var(--ink-muted)] group-hover:text-[var(--ink)] transition-colors" />
              <span className="text-xs font-medium text-[var(--ink)] whitespace-nowrap">
                {item.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
