'use client';

import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Product } from '@/data/products';
import { ProductVisual } from './ProductVisual';

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (productId: number, newQty: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [discountPercent, setDiscountPercent] = useState(0);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [formError, setFormError] = useState('');
  const [orderNumber, setOrderNumber] = useState('MLN-1042');

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const freeShippingThreshold = 700000;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotal / freeShippingThreshold) * 100)
  );
  const shippingCost = remainingForFreeShipping === 0 || items.length === 0 ? 0 : 45000;
  const total = subtotal - discountAmount + shippingCost;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponCode.trim().toLowerCase();
    if (cleaned === 'molino' || cleaned === 'مولینو') {
      setDiscountPercent(15);
      setCouponFeedback({
        type: 'success',
        message: 'کد تخفیف ۱۵ درصدی با موفقیت اعمال شد.',
      });
    } else {
      setCouponFeedback({
        type: 'error',
        message: 'کد معتبر نیست. برای تست از کد molino استفاده کنید.',
      });
    }
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setFormError('لطفاً نام، شماره تماس و نشانی تحویل را تکمیل نمایید.');
      return;
    }
    setFormError('');
    setOrderNumber(`MLN-${Math.floor(1040 + Math.random() * 900)}`);
    setStep('confirmed');
  };

  const resetAndClose = () => {
    if (step === 'confirmed') {
      onClearCart();
      setStep('bag');
      setDiscountPercent(0);
      setCouponCode('');
      setCouponFeedback(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="سبد خرید و تسویه حساب"
    >
      {/* Backdrop */}
      <div
        onClick={resetAndClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
      />

      {/* Bottom Sheet on Phones / Side Drawer on Tablets & Desktops */}
      <div className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-0 sm:right-auto max-w-full flex">
        <div className="w-full sm:w-screen sm:max-w-md max-h-[90dvh] sm:max-h-full rounded-t-2xl sm:rounded-none bg-[var(--surface)] text-[var(--ink)] shadow-2xl border-t sm:border-t-0 sm:border-r border-[var(--hairline)] flex flex-col">
          {/* Mobile Drag Handle */}
          <div
            className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
            aria-hidden="true"
          />

          {/* Header */}
          <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-[var(--ink)]" />
              <h2 className="text-sm font-bold">
                {step === 'checkout'
                  ? 'تکمیل اطلاعات ارسال'
                  : step === 'confirmed'
                  ? 'تاییدیه ثبت سفارش'
                  : 'سبد خرید'}
              </h2>
              {step === 'bag' && (
                <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                  ({items.length.toLocaleString('fa-IR')} کالا)
                </span>
              )}
            </div>
            <button
              onClick={resetAndClose}
              aria-label="بستن سبد خرید"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          {step === 'bag' && (
            <div className="px-5 sm:px-6 py-3 bg-[var(--pedestal)] border-b border-[var(--hairline)] text-xs shrink-0">
              {remainingForFreeShipping > 0 ? (
                <p className="text-[var(--ink-muted)] mb-2">
                  <span className="font-bold text-[var(--accent)] tabular-nums">
                    {remainingForFreeShipping.toLocaleString('fa-IR')} تومان
                  </span>{' '}
                  دیگر تا ارسال رایگان سفارش
                </p>
              ) : (
                <p className="text-emerald-700 dark:text-emerald-400 font-semibold mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>سفارش شما مشمول ارسال رایگان شد</span>
                </p>
              )}
              <div className="w-full bg-[var(--hairline)] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[var(--accent)] h-full rounded-full transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
            {step === 'confirmed' ? (
              <div className="py-8 space-y-5 text-center">
                <div className="w-14 h-14 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
                    سفارش #{orderNumber} ثبت شد
                  </div>
                  <h3 className="text-lg font-bold text-[var(--ink)]">
                    در حال آماده‌سازی و بسته‌بندی ایمن
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-xs mx-auto">
                    کارشناسان رنگ مولینو پیش از ارسال جهت تطابق نهایی فام و زمان تحویل با شماره{' '}
                    <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                      {customerPhone}
                    </span>{' '}
                    تماس می‌گیرند.
                  </p>
                </div>

                <div className="bg-[var(--pedestal)] border border-[var(--hairline)] rounded-xl p-4 text-right text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">تحویل‌گیرنده:</span>
                    <span className="font-semibold">{customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">مبلغ نهایی (پرداخت در محل):</span>
                    <span className="font-bold tabular-nums">
                      {total.toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                </div>

                <button
                  onClick={resetAndClose}
                  className="w-full min-h-[44px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 rounded-lg text-xs font-bold cursor-pointer"
                >
                  بازگشت به گالری محصولات
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <ShoppingBag className="w-10 h-10 text-[var(--ink-muted)] mx-auto opacity-50" />
                <p className="text-sm font-semibold text-[var(--ink)]">
                  سبد خرید خالی است
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  محصولات یا فام‌های مورد نظر خود را از گالری انتخاب کنید.
                </p>
                <button
                  onClick={onClose}
                  className="mt-2 inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold min-h-[44px] px-5 rounded-lg cursor-pointer"
                >
                  <span>مشاهده کاتالوگ</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : step === 'checkout' ? (
              <form id="checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>بازگشت به سبد خرید</span>
                </button>

                <div className="p-3.5 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] text-xs flex justify-between items-center">
                  <span className="text-[var(--ink-muted)]">روش تسویه:</span>
                  <span className="font-semibold">پرداخت در محل یا باربری (COD)</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                      نام و نام خانوادگی *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: علی احمدی"
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                      شماره تماس همراه *
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="09120000000"
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                      نشانی دقیق ارسال *
                    </label>
                    <textarea
                      rows={3}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="شهر، خیابان، پلاک و واحد"
                      className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] resize-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                      کد پستی (اختیاری)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="1234567890"
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-[var(--accent)] font-medium">{formError}</p>
                )}
              </form>
            ) : (
              items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center gap-3 p-3 bg-[var(--canvas)] border border-[var(--hairline)] rounded-xl"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-[var(--pedestal)] shrink-0">
                    <ProductVisual product={item.product} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-[var(--ink)] truncate">
                      {item.product.title}
                    </h4>
                    <span className="text-[11px] text-[var(--ink-muted)] block mt-0.5 truncate">
                      {item.selectedColor || item.product.colors[0]?.name} ·{' '}
                      {item.product.volume}
                    </span>
                    <div className="text-xs font-bold text-[var(--ink)] mt-1 tabular-nums">
                      {(item.product.price * item.quantity).toLocaleString('fa-IR')}{' '}
                      <span className="text-[10px] font-normal text-[var(--ink-muted)]">
                        تومان
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center border border-[var(--hairline)] rounded-lg bg-[var(--surface)] shrink-0">
                    <button
                      onClick={() =>
                        onUpdateQuantity(item.product.id, item.quantity + 1)
                      }
                      aria-label="افزایش تعداد"
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-1.5 text-xs font-semibold tabular-nums">
                      {item.quantity.toLocaleString('fa-IR')}
                    </span>
                    <button
                      onClick={() =>
                        onUpdateQuantity(
                          item.product.id,
                          Math.max(1, item.quantity - 1)
                        )
                      }
                      aria-label="کاهش تعداد"
                      className="min-w-[36px] min-h-[38px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => onRemoveItem(item.product.id)}
                    aria-label="حذف کالا"
                    className="min-w-[36px] min-h-[38px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer */}
          {step !== 'confirmed' && items.length > 0 && (
            <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-[var(--pedestal)] border-t border-[var(--hairline)] space-y-3.5 shrink-0">
              {step === 'bag' && (
                <div className="space-y-1.5">
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="کد تخفیف (کد تست: molino)"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="flex-1 min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink)] px-3.5 rounded-lg text-xs font-semibold hover:bg-[var(--canvas)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      اعمال کد
                    </button>
                  </form>
                  {couponFeedback && (
                    <p
                      className={`text-[11px] ${
                        couponFeedback.type === 'success'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--accent)]'
                      }`}
                    >
                      {couponFeedback.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5 text-xs text-[var(--ink-muted)] tabular-nums">
                <div className="flex justify-between">
                  <span>جمع کل کالاها:</span>
                  <span>{subtotal.toLocaleString('fa-IR')} تومان</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>تخفیف ({discountPercent.toLocaleString('fa-IR')}٪):</span>
                    <span>- {discountAmount.toLocaleString('fa-IR')} تومان</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>ارسال:</span>
                  <span>
                    {shippingCost === 0
                      ? 'رایگان'
                      : `${shippingCost.toLocaleString('fa-IR')} تومان`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[var(--ink)] border-t border-[var(--hairline)] pt-2">
                  <span>مبلغ قابل پرداخت:</span>
                  <span>{total.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>

              {step === 'bag' ? (
                <button
                  onClick={() => setStep('checkout')}
                  className="w-full min-h-[46px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 rounded-lg text-xs font-bold transition-opacity cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>ادامه و ثبت اطلاعات ارسال</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  form="checkout-form"
                  className="w-full min-h-[46px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 rounded-lg text-xs font-bold transition-opacity cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>ثبت نهایی سفارش</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
