'use client';

import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Maximize2,
  Users,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';
import { Product } from '@/data/products';
import { ProductVisual } from './ProductVisual';

interface SingleProductFeatureHeroProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
}

export const SingleProductFeatureHero: React.FC<SingleProductFeatureHeroProps> = ({
  product,
  onAddToCart,
  onQuickView,
}) => {
  const features = [
    {
      title: 'سازگار با محیط زیست',
      desc: 'فرمولاسیون پایه آب بدون حلال‌های فرار (VOC Free) و ایمن برای فضاهای بسته.',
      icon: ShieldCheck,
    },
    {
      title: 'پیگمنت‌های اروپایی',
      desc: 'پوشش مات مخملی یکدست با ثبات رنگ بالا در برابر تابش نور خورشید.',
      icon: CheckCircle2,
    },
    {
      title: 'تنوع حجم بسته‌بندی',
      desc: 'عرضه در قوطی ۱ کیلویی، گالن ۴ لیتری و حلب ۲۰ کیلویی برای پروژه‌ها.',
      icon: Maximize2,
    },
    {
      title: 'ضمانت تطابق فام RAL',
      desc: 'مشاوره فنی رایگان و امکان تعویض شید رنگی طبق کاتالوگ استاندارد.',
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-8 lg:p-12 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
        <div className="md:col-span-5">
          <div className="aspect-1/1.1 max-w-xs mx-auto md:max-w-none rounded-xl overflow-hidden bg-[var(--pedestal)]">
            <ProductVisual product={product} />
          </div>
        </div>

        <div className="md:col-span-7 space-y-4 sm:space-y-5">
          <p className="text-xs font-medium text-[var(--accent)]">
            معرفی محصول شاخص · {product.sku}
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--ink)] leading-snug">
            {product.title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed max-w-xl">
            {product.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="text-lg sm:text-xl font-bold text-[var(--ink)] tabular-nums w-full sm:w-auto">
              {product.price.toLocaleString('fa-IR')}{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">
                تومان
              </span>
            </div>

            <button
              onClick={() => onAddToCart(product)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 min-h-[44px] px-5 sm:px-6 rounded-lg text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>افزودن به سبد خرید</span>
            </button>

            <button
              onClick={() => onQuickView(product)}
              className="inline-flex items-center justify-center gap-1.5 text-xs text-[var(--ink)] font-medium border border-[var(--hairline)] min-h-[44px] px-4 rounded-lg hover:bg-[var(--pedestal)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>مشخصات فنی</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {features.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div
              key={idx}
              className="bg-[var(--surface)] border border-[var(--hairline)] p-5 sm:p-6 rounded-xl space-y-2"
            >
              <Icon className="w-5 h-5 text-[var(--ink)]" />
              <h4 className="text-sm font-bold text-[var(--ink)]">{feat.title}</h4>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                {feat.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
