'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { BentoCardItem } from '@/types/cms';
import { DEFAULT_SITE_CONFIG } from '@/data/defaultConfig';

interface CategoriesBentoProps {
  items?: BentoCardItem[];
  onCategorySelect: (catId: string) => void;
}

export const CategoriesBento: React.FC<CategoriesBentoProps> = ({
  items = DEFAULT_SITE_CONFIG.heroes.bentoItems,
  onCategorySelect,
}) => {
  const safeItems =
    items.length > 0 ? items : DEFAULT_SITE_CONFIG.heroes.bentoItems;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {safeItems.map((item, idx) => (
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

          <div className="aspect-4/3 rounded-lg overflow-hidden bg-[var(--pedestal)]">
            <img
              src={item.image || DEFAULT_SITE_CONFIG.heroes.bentoItems[0].image}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--hairline)] text-xs font-semibold text-[var(--ink)]">
            <span>{item.tag}</span>
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </div>
      ))}
    </div>
  );
};
