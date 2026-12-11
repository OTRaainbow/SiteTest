'use client';

import React, { useState } from 'react';
import { Product } from '@/data/products';
import { Eye, Heart, ShoppingBag, Check } from 'lucide-react';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, selectedColorName?: string) => void;
  onQuickView: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  isWishlisted: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  onQuickView,
  onToggleWishlist,
  isWishlisted,
}) => {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [isAdded, setIsAdded] = useState(false);

  const activeColor = product.colors[selectedColorIdx] || product.colors[0];

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    onAddToCart(product, activeColor?.name);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  return (
    <li className="product product-card group relative list-none flex flex-col justify-between text-right transition-transform duration-200 md:hover:-translate-y-0.5">
      <div>
        {/* Studio Pedestal Frame */}
        <div className="relative overflow-hidden rounded-xl mb-2.5 sm:mb-3.5">
          <div
            onClick={() => onQuickView(product)}
            className="product-image-container relative w-full aspect-1/1.1 rounded-xl overflow-hidden cursor-pointer border border-[var(--hairline)]"
          >
            <ProductVisual product={product} accentHex={activeColor?.hex} />

            {/* Floating Quick Actions (Always accessible on touchscreens, hover reveal on desktop) */}
            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex flex-col gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleWishlist(product);
                }}
                className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[var(--surface)]/95 border border-[var(--hairline)] shadow-xs flex items-center justify-center transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
                aria-label="افزودن به علاقه‌مندی‌ها"
                title="افزودن به علاقه‌مندی‌ها"
              >
                <Heart className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>

              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onQuickView(product);
                }}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[var(--surface)]/95 border border-[var(--hairline)] shadow-xs flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                aria-label="مشاهده سریع محصول"
                title="مشاهده جزئیات و مشخصات فنی"
              >
                <Eye className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            {/* Desktop Hover Quick-Add CTA */}
            <button
              onClick={handleAddToCart}
              disabled={!product.inStock}
              className={`buy-btn hidden md:flex absolute bottom-3 inset-x-3 py-2.5 rounded-lg text-xs font-semibold items-center justify-center gap-1.5 opacity-0 translate-y-1 transition-all duration-200 z-20 whitespace-nowrap ${
                !product.inStock
                  ? 'bg-[var(--pedestal)] text-[var(--ink-muted)] border border-[var(--hairline)] cursor-not-allowed'
                  : isAdded
                  ? '!opacity-100 !translate-y-0 bg-emerald-700 text-white cursor-pointer'
                  : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-95 cursor-pointer'
              }`}
            >
              {!product.inStock ? (
                <span>ناموجود</span>
              ) : isAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>به سبد اضافه شد</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>افزودن به سبد</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Unboxed Clean Metadata Line */}
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[var(--ink-muted)] mb-1">
          <span className="truncate">
            {product.category}
            {product.badge ? ` · ${product.badge}` : ''}
          </span>
          <span className="hidden sm:inline font-mono-tech text-[10px] shrink-0">
            {product.sku}
          </span>
        </div>

        {/* Title */}
        <h4
          onClick={() => onQuickView(product)}
          className="woocommerce-loop-product__title text-[13px] sm:text-[15px] font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer line-clamp-2 sm:line-clamp-1 mb-1.5 leading-snug"
          title={product.title}
        >
          {product.title}
        </h4>
      </div>

      <div className="space-y-2.5">
        {/* Price & Swatches Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="price flex items-baseline gap-1.5 tabular-nums">
            <span className="woocommerce-Price-amount amount text-[13px] sm:text-[14px] font-bold text-[var(--ink)]">
              {product.price.toLocaleString('fa-IR')}{' '}
              <span className="woocommerce-Price-currencySymbol text-[10px] sm:text-[11px] font-normal text-[var(--ink-muted)]">
                تومان
              </span>
            </span>
            {product.oldPrice && (
              <del className="hidden sm:inline text-[var(--ink-muted)] text-[11px] font-normal line-through opacity-75">
                {product.oldPrice.toLocaleString('fa-IR')}
              </del>
            )}
          </div>

          {product.colors && product.colors.length > 1 && (
            <div className="flex items-center gap-0.5 shrink-0">
              {product.colors.slice(0, 4).map((col, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedColorIdx(idx);
                  }}
                  aria-label={`انتخاب رنگ ${col.name}`}
                  title={`${col.name}${col.ral ? ` (${col.ral})` : ''}`}
                  className="p-1 cursor-pointer flex items-center justify-center"
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full border transition-transform block ${
                      selectedColorIdx === idx
                        ? 'ring-2 ring-[var(--ink)] ring-offset-1 ring-offset-[var(--canvas)] scale-110 border-transparent'
                        : 'border-black/20 dark:border-white/25'
                    }`}
                    style={{ backgroundColor: col.hex }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Always-Visible Mobile / Touch Quick-Add Button */}
        <button
          onClick={handleAddToCart}
          disabled={!product.inStock}
          className={`flex md:hidden w-full min-h-[42px] rounded-lg text-xs font-semibold items-center justify-center gap-1.5 transition-colors ${
            !product.inStock
              ? 'bg-[var(--pedestal)] text-[var(--ink-muted)] border border-[var(--hairline)] cursor-not-allowed'
              : isAdded
              ? 'bg-emerald-700 text-white cursor-pointer'
              : 'bg-[var(--cta-bg)] text-[var(--cta-text)] cursor-pointer active:scale-[0.98]'
          }`}
        >
          {!product.inStock ? (
            <span>ناموجود</span>
          ) : isAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>اضافه شد</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>افزودن به سبد</span>
            </>
          )}
        </button>
      </div>
    </li>
  );
};
