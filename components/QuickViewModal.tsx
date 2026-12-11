'use client';

import React, { useState } from 'react';
import {
  X,
  Star,
  Check,
  ShoppingBag,
  ShieldCheck,
  Droplets,
  Clock,
  Layers,
  Plus,
  Minus,
} from 'lucide-react';
import { Product } from '@/data/products';
import { ProductVisual } from './ProductVisual';

interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, selectedColorName?: string, qty?: number) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  if (!isOpen || !product) return null;

  const activeColor = product.colors[selectedColorIdx] || product.colors[0];

  const handleAdd = () => {
    if (!product.inStock) return;
    onAddToCart(product, activeColor?.name, quantity);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      setQuantity(1);
      onClose();
    }, 950);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden border border-[var(--hairline)] flex flex-col max-h-[90dvh]">
        {/* Mobile Bottom Sheet Drag Handle */}
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)] shrink-0">
          <div className="text-xs text-[var(--ink-muted)] font-medium truncate">
            {product.category} · <span className="font-mono-tech">{product.sku}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="بستن جزئیات محصول"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content (Stacked on Phone, 2-Column Split on Tablet & Desktop) */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Visual Pedestal (5 cols on tablet/desktop) */}
          <div className="md:col-span-5 md:sticky md:top-0 space-y-3">
            <div className="w-full max-w-[260px] mx-auto md:max-w-none aspect-1/1.1 rounded-xl overflow-hidden bg-[var(--pedestal)] border border-[var(--hairline)]">
              <ProductVisual product={product} accentHex={activeColor?.hex} />
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[var(--ink-muted)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>دارای گواهی استاندارد ملی و تضمین تطابق فام</span>
            </div>
          </div>

          {/* Right Purchase Details (7 cols on tablet/desktop) */}
          <div className="md:col-span-7 space-y-4 sm:space-y-5 text-right">
            <div className="space-y-2">
              <h2
                id="pdp-modal-title"
                className="text-lg sm:text-2xl font-extrabold text-[var(--ink)] leading-snug"
              >
                {product.title}
              </h2>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--ink-muted)]">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span className="text-[var(--ink)] font-semibold tabular-nums">
                    {product.rating}.0
                  </span>
                </div>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.reviewsCount} دیدگاه</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-medium ${
                    product.inStock
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {product.inStock ? 'موجود در انبار' : 'ناموجود'}
                </span>
              </div>
            </div>

            {/* Price Box */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] flex items-baseline justify-between">
              <span className="text-xs text-[var(--ink-muted)]">قیمت مصرف‌کننده</span>
              <div className="flex items-baseline gap-2 tabular-nums">
                {product.oldPrice && (
                  <del className="text-xs text-[var(--ink-muted)] line-through">
                    {product.oldPrice.toLocaleString('fa-IR')}
                  </del>
                )}
                <span className="text-lg sm:text-xl font-extrabold text-[var(--ink)]">
                  {product.price.toLocaleString('fa-IR')}{' '}
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    تومان
                  </span>
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
              {product.description}
            </p>

            {/* Color Variant Selection */}
            {product.colors.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[var(--ink)]">
                  فام انتخابی:{' '}
                  <span className="text-[var(--accent)]">
                    {activeColor?.name}
                    {activeColor?.ral ? ` (${activeColor.ral})` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.colors.map((col, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedColorIdx(idx)}
                      className={`min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        selectedColorIdx === idx
                          ? 'border-[var(--ink)] bg-[var(--pedestal)] font-semibold'
                          : 'border-[var(--hairline)] hover:bg-[var(--pedestal)]/60'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/20 dark:border-white/25"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Technical Specs */}
            <div className="border border-[var(--hairline)] rounded-xl p-4 space-y-2.5 bg-[var(--canvas)]">
              <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>مشخصات فنی و اجرایی</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--ink-muted)]">
                <div>
                  بسته‌بندی:{' '}
                  <span className="font-medium text-[var(--ink)]">{product.volume}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>پوشش:</span>
                  <span className="font-medium text-[var(--ink)]">{product.coverage}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>زمان خشک شدن:</span>
                  <span className="font-medium text-[var(--ink)]">
                    {product.dryingTime}
                  </span>
                </div>
                <div>
                  جلای نهایی:{' '}
                  <span className="font-medium text-[var(--ink)]">
                    {product.finishType}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Purchase Bar (Thumb Reach + Safe Area) */}
        <div className="px-5 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-[var(--surface)] border-t border-[var(--hairline)] flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center border border-[var(--hairline)] rounded-lg bg-[var(--pedestal)]">
            <button
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="افزایش تعداد"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-sm font-bold tabular-nums">
              {quantity.toLocaleString('fa-IR')}
            </span>
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="کاهش تعداد"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleAdd}
            disabled={!product.inStock}
            className={`flex-1 min-h-[44px] px-5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
              !product.inStock
                ? 'bg-[var(--pedestal)] text-[var(--ink-muted)] border border-[var(--hairline)] cursor-not-allowed'
                : isAdded
                ? 'bg-emerald-700 text-white cursor-pointer'
                : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 cursor-pointer'
            }`}
          >
            {!product.inStock ? (
              <span>ناموجود در انبار</span>
            ) : isAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>به سبد خرید اضافه شد</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>افزودن به سبد خرید</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
