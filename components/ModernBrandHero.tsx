'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { HeroSettings } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface ModernBrandHeroProps {
  brandName?: string;
  modernHero?: HeroSettings['modernHero'];
  onCategorySelect: (catId: string) => void;
}

export const ModernBrandHero: React.FC<ModernBrandHeroProps> = ({
  brandName = CLEAN_BASE_SITE_CONFIG.brand.siteName,
  modernHero = CLEAN_BASE_SITE_CONFIG.heroes.modernHero,
  onCategorySelect,
}) => {
  const quickCategories = modernHero.quickCategories || [];
  const heroTitle = modernHero.title || brandName;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="relative w-full min-h-[280px] sm:min-h-[340px] lg:min-h-[400px] rounded-xl overflow-hidden bg-[#141413] flex items-end p-5 sm:p-10 lg:p-12">
        {modernHero.image && (
          <img
            src={modernHero.image}
            alt={heroTitle}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-2xl space-y-3 sm:space-y-4">
          {modernHero.kicker && (
            <p className="text-xs font-medium text-white/80">
              {modernHero.kicker}
            </p>
          )}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
            {heroTitle}
          </h1>
          {modernHero.subtitle && (
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-lg">
              {modernHero.subtitle}
            </p>
          )}
          <div className="pt-1 sm:pt-2">
            <a
              href="#products-section"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#141413] hover:bg-neutral-100 font-semibold min-h-[44px] px-6 rounded-lg text-xs transition-colors"
            >
              <span>{modernHero.ctaText || 'مشاهده کاتالوگ محصولات'}</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {quickCategories.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickCategories.map((cat, idx) => (
            <div
              key={idx}
              onClick={() => {
                onCategorySelect(cat.catId);
                document
                  .getElementById('products-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group bg-[var(--surface)] border border-[var(--hairline)] p-4 rounded-xl text-center cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
            >
              {cat.image && (
                <div className="w-full aspect-4/3 rounded-lg overflow-hidden bg-[var(--pedestal)] mb-3">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <h4 className="text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                {cat.title}
              </h4>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
