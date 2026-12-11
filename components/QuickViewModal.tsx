'use client';

import React, { useState, useEffect } from 'react';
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
  MessageSquare,
  Send,
} from 'lucide-react';
import type { Product } from '@/data/products';
import type { ProductReviewRecord } from '@/types/admin';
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
  const [activeGalleryUrl, setActiveGalleryUrl] = useState<string | null>(null);

  const [reviews, setReviews] = useState<ProductReviewRecord[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewKind, setReviewKind] = useState<'review' | 'question'>('review');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSentMsg, setReviewSentMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !product) return;
    let active = true;
    fetch(`/api/storefront/reviews?productId=${product.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.reviews) setReviews(d.reviews);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const activeColor = product.colors[selectedColorIdx] || product.colors[0];
  const displayProduct = activeGalleryUrl
    ? { ...product, image: activeGalleryUrl, visualVariant: 'photo' as const }
    : product;
  const galleryImages = [
    ...(product.image ? [product.image] : []),
    ...(product.gallery || []),
  ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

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

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    const res = await fetch('/api/storefront/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        productTitle: product.title,
        authorName: reviewAuthor || 'مشتری مولینو',
        rating: reviewRating,
        comment: reviewComment,
        kind: reviewKind,
      }),
    });
    if (res.ok) {
      setReviewComment('');
      setReviewAuthor('');
      setShowReviewForm(false);
      setReviewSentMsg('دیدگاه شما ثبت شد و پس از تایید مدیر منتشر می‌شود.');
    }
  };

  const stockQty = product.stockQty ?? (product.inStock ? 25 : 0);
  const lowStock = product.inStock && stockQty <= (product.lowStockThreshold ?? 5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden border border-[var(--hairline)] flex flex-col max-h-[90dvh]">
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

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

        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="md:col-span-5 md:sticky md:top-0 space-y-3">
            <div className="w-full max-w-[260px] mx-auto md:max-w-none aspect-1/1.1 rounded-xl overflow-hidden bg-[var(--pedestal)] border border-[var(--hairline)]">
              <ProductVisual product={displayProduct} accentHex={activeColor?.hex} />
            </div>

            {galleryImages.length > 1 && (
              <div className="flex items-center justify-center md:justify-start gap-2 overflow-x-auto pb-1">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveGalleryUrl(imgUrl)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border cursor-pointer shrink-0 ${
                      (activeGalleryUrl || product.image) === imgUrl
                        ? 'border-[var(--ink)]'
                        : 'border-[var(--hairline)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.title} - تصویر ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[var(--ink-muted)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>دارای گواهی استاندارد ملی و تضمین تطابق فام</span>
            </div>
          </div>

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
                    !product.inStock
                      ? 'text-red-600 dark:text-red-400'
                      : lowStock
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {!product.inStock
                    ? 'ناموجود'
                    : lowStock
                    ? `موجودی محدود (${stockQty.toLocaleString('fa-IR')} عدد)`
                    : 'موجود در انبار'}
                </span>
              </div>
            </div>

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

            {/* Live Approved Reviews & Q&A Section */}
            <div className="border-t border-[var(--hairline)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>دیدگاه‌ها و پرسش‌های مشتریان ({reviews.length.toLocaleString('fa-IR')})</span>
                </div>
                <button
                  onClick={() => setShowReviewForm((v) => !v)}
                  className="text-xs text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                >
                  {showReviewForm ? 'انصراف' : 'ثبت نظر یا پرسش'}
                </button>
              </div>

              {reviewSentMsg && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {reviewSentMsg}
                </p>
              )}

              {showReviewForm && (
                <form
                  onSubmit={handleSubmitReview}
                  className="p-3 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] space-y-2.5 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="نام شما"
                      className="rounded-lg bg-[var(--surface)] border border-[var(--hairline)] px-2.5 py-2 outline-hidden"
                    />
                    <select
                      value={reviewKind}
                      onChange={(e) => setReviewKind(e.target.value as 'review' | 'question')}
                      className="rounded-lg bg-[var(--surface)] border border-[var(--hairline)] px-2.5 py-2 outline-hidden"
                    >
                      <option value="review">ثبت دیدگاه</option>
                      <option value="question">پرسش فنی</option>
                    </select>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="rounded-lg bg-[var(--surface)] border border-[var(--hairline)] px-2.5 py-2 outline-hidden"
                    >
                      <option value={5}>۵ ستاره</option>
                      <option value={4}>۴ ستاره</option>
                      <option value={3}>۳ ستاره</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="تجربه مصرف یا سوال فنی خود را بنویسید..."
                    className="w-full rounded-lg bg-[var(--surface)] border border-[var(--hairline)] p-2.5 outline-hidden resize-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>ارسال برای تایید</span>
                  </button>
                </form>
              )}

              {reviews.length > 0 && (
                <div className="space-y-2">
                  {reviews.slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--hairline)] text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                        <span className="font-semibold text-[var(--ink)]">
                          {rev.authorName} · {rev.kind === 'question' ? 'پرسش فنی' : `${rev.rating} از ۵`}
                        </span>
                        <span>{new Date(rev.createdAt).toLocaleDateString('fa-IR')}</span>
                      </div>
                      <p className="text-[var(--ink)] leading-relaxed">{rev.comment}</p>
                      {rev.adminReply && (
                        <div className="pr-3 border-r-2 border-[var(--accent)] text-[11px] text-[var(--ink-muted)]">
                          پاسخ مولینو: {rev.adminReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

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
