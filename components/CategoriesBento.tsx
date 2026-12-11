'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import type { BentoCardItem, CategoryItem } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface CategoriesBentoProps {
  items?: BentoCardItem[];
  categories?: CategoryItem[];
  onCategorySelect: (catId: string) => void;
}

export const CategoriesBento: React.FC<CategoriesBentoProps> = ({
  items = [],
  categories = CLEAN_BASE_SITE_CONFIG.categories,
  onCategorySelect,
}) => {
  if (items.length === 0) {
    const cleanCats = categories.filter((c) => c.id !== 'all').slice(0, 3);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cleanCats.map((cat) => (
            <div
              key={cat.id}
              onClick={() => {
                onCategorySelect(cat.id);
                document
                  .getElementById('products-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-6 flex flex-col justify-between gap-4 cursor-pointer hover:border-[var(--ink-muted)] transition-colors"
            >
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <LayoutGrid className="w-4 h-4 text-[var(--accent)]" />
                <span className="tabular-nums">{cat.count} محصول</span>
              </div>
              <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                {cat.name}
              </h3>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--hairline)] text-xs font-semibold text-[var(--ink)]">
                <span>مشاهده دسته</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
        <div className="text-center">
          <Link href="/admin" className="text-xs text-[var(--ink-muted)] hover:text-[var(--accent)]">
            کارت‌های تصویری بنتو از پنل مدیریت قابل افزودن هستند
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {items.map((item, idx) => (
        <div
          key={idx}
          onClick={() => {
            onCategorySelect(item.catId);
            document
              .getElementById('products-section')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="group bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-6 flex flex-col justify-between gap-6 cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--ink-muted)]">{item.subtitle}</p>
            <h3 className="text-lg font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
              {item.title}
            </h3>
          </div>

          {item.image && (
            <div className="aspect-4/3 rounded-lg overflow-hidden bg-[var(--pedestal)]">
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-[var(--hairline)] text-xs font-semibold text-[var(--ink)]">
            <span>{item.tag || 'مشاهده دسته'}</span>
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </div>
      ))}
    </div>
  );
};
