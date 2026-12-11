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
  Loader2,
} from 'lucide-react';
import type { Product } from '@/data/products';
import type { StoreSettingsConfig } from '@/types/admin';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';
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
  storeSettings?: StoreSettingsConfig;
  suggestedCouponCode?: string;
  onUpdateQuantity: (productId: number, newQty: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onOrderComplete?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  storeSettings = CLEAN_BASE_SITE_CONFIG.storeSettings,
  suggestedCouponCode,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderComplete,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [couponInput, setCouponInput] = useState<string | null>(null);
  const couponCode = couponInput ?? (suggestedCouponCode || '');
  const [couponFeedback, setCouponFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | undefined>(undefined);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const enabledShipping = (storeSettings?.shippingMethods || []).filter((s) => s.enabled);
  const enabledGateways = (storeSettings?.paymentGateways || []).filter((p) => p.enabled);

  const [selectedShippingId, setSelectedShippingId] = useState<string>(
    enabledShipping[0]?.id || 'standard'
  );
  const [selectedPaymentName, setSelectedPaymentName] = useState<string>(
    enabledGateways[0]?.name || 'پرداخت در محل یا باربری (COD)'
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [formError, setFormError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderNumber, setOrderNumber] = useState('MLN-1405-1042');
  const [finalTotalPaid, setFinalTotalPaid] = useState<number | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const currencyLabel = storeSettings?.currencyLabel || 'تومان';
  const freeShippingThreshold = storeSettings?.freeShippingThreshold ?? 700000;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
      : 100;

  const activeShippingObj =
    enabledShipping.find((s) => s.id === selectedShippingId) || enabledShipping[0];
  const baseShippingCost = activeShippingObj?.cost ?? 65000;
  const shippingCost = remainingForFreeShipping === 0 || items.length === 0 ? 0 : baseShippingCost;

  const effectiveDiscount = Math.min(subtotal, discountAmount);
  const taxableBase = Math.max(0, subtotal - effectiveDiscount);
  const taxRate = storeSettings?.taxEnabled ? storeSettings.taxRatePercent : 0;
  const taxAmount = Math.round((taxableBase * taxRate) / 100);
  const total = taxableBase + taxAmount + shippingCost;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCheckingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await fetch('/api/storefront/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode.trim(),
          subtotal,
          categorySlugs: items.map((i) => i.product.categorySlug),
          productIds: items.map((i) => i.product.id),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setDiscountAmount(0);
        setDiscountPercent(0);
        setAppliedCouponCode(undefined);
        setCouponFeedback({
          type: 'error',
          message: data?.error || 'کد تخفیف معتبر نیست.',
        });
        return;
      }
      setAppliedCouponCode(data.code);
      setDiscountAmount(Number(data.discountAmount || 0));
      setDiscountPercent(Number(data.discountPercent || 0));
      setCouponFeedback({
        type: 'success',
        message: `کد «${data.code}» (${data.title}) با موفقیت اعمال شد.`,
      });
    } catch {
      setCouponFeedback({
        type: 'error',
        message: 'خطا در بررسی کد تخفیف.',
      });
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setFormError('لطفاً نام، شماره تماس و نشانی تحویل را تکمیل نمایید.');
      return;
    }
    setFormError('');
    setSubmittingOrder(true);

    try {
      const res = await fetch('/api/storefront/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress: customerAddress,
          postalCode,
          paymentMethod: selectedPaymentName,
          shippingMethod: activeShippingObj?.name || 'ارسال استاندارد',
          couponCode: appliedCouponCode,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            selectedColor: i.selectedColor,
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setFormError(data?.error || 'ثبت نهایی سفارش با خطا مواجه شد.');
        return;
      }
      setOrderNumber(data.order.orderNumber);
      setFinalTotalPaid(data.order.total);
      setStep('confirmed');
      if (onOrderComplete) onOrderComplete();
    } catch {
      setFormError('خطا در اتصال به سرور تسویه حساب.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const resetAndClose = () => {
    if (step === 'confirmed') {
      onClearCart();
      setStep('bag');
      setDiscountPercent(0);
      setDiscountAmount(0);
      setAppliedCouponCode(undefined);
      setCouponInput(null);
      setCouponFeedback(null);
      setFinalTotalPaid(null);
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
      <div
        onClick={resetAndClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-0 sm:right-auto max-w-full flex">
        <div className="w-full sm:w-screen sm:max-w-md max-h-[90dvh] sm:max-h-full rounded-t-2xl sm:rounded-none bg-[var(--surface)] text-[var(--ink)] shadow-2xl border-t sm:border-t-0 sm:border-r border-[var(--hairline)] flex flex-col">
          <div
            className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
            aria-hidden="true"
          />

          <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-[var(--ink)]" />
              <h2 className="text-sm font-bold">
                {step === 'checkout'
                  ? 'تکمیل اطلاعات ارسال و پرداخت'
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

          {step === 'bag' && (
            <div className="px-5 sm:px-6 py-3 bg-[var(--pedestal)] border-b border-[var(--hairline)] text-xs shrink-0">
              {remainingForFreeShipping > 0 ? (
                <p className="text-[var(--ink-muted)] mb-2">
                  <span className="font-bold text-[var(--accent)] tabular-nums">
                    {remainingForFreeShipping.toLocaleString('fa-IR')} {currencyLabel}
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

          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
            {step === 'confirmed' ? (
              <div className="py-8 space-y-5 text-center">
                <div className="w-14 h-14 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
                    سفارش #{orderNumber} در سیستم مالی ثبت شد
                  </div>
                  <h3 className="text-lg font-bold text-[var(--ink)]">
                    در حال آماده‌سازی و بسته‌بندی ایمن
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-xs mx-auto">
                    سفارش شما با موفقیت در پنل مدیریت ثبت و موجودی انبار به‌روزرسانی شد. پیگیری از طریق شماره{' '}
                    <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                      {customerPhone}
                    </span>{' '}
                    انجام می‌شود.
                  </p>
                </div>

                <div className="bg-[var(--pedestal)] border border-[var(--hairline)] rounded-xl p-4 text-right text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">تحویل‌گیرنده:</span>
                    <span className="font-semibold">{customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">روش پرداخت:</span>
                    <span className="font-medium">{selectedPaymentName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">مبلغ نهایی فاکتور:</span>
                    <span className="font-bold tabular-nums">
                      {(finalTotalPaid ?? total).toLocaleString('fa-IR')} {currencyLabel}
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
                      className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                        ایمیل (اختیاری)
                      </label>
                      <input
                        type="email"
                        dir="ltr"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="mail@domain.com"
                        className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                      نشانی دقیق ارسال *
                    </label>
                    <textarea
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="شهر، خیابان، پلاک و واحد"
                      className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] resize-none"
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
                      className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                    />
                  </div>

                  {enabledShipping.length > 0 && (
                    <div>
                      <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                        روش ارسال
                      </label>
                      <select
                        value={selectedShippingId}
                        onChange={(e) => setSelectedShippingId(e.target.value)}
                        className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs text-[var(--ink)] outline-hidden"
                      >
                        {enabledShipping.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.estimatedDays}) ·{' '}
                            {remainingForFreeShipping === 0
                              ? 'رایگان'
                              : `${s.cost.toLocaleString('fa-IR')} ${currencyLabel}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {enabledGateways.length > 0 && (
                    <div>
                      <label className="text-xs font-medium text-[var(--ink-muted)] block mb-1">
                        درگاه / روش پرداخت
                      </label>
                      <select
                        value={selectedPaymentName}
                        onChange={(e) => setSelectedPaymentName(e.target.value)}
                        className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs text-[var(--ink)] outline-hidden"
                      >
                        {enabledGateways.map((g) => (
                          <option key={g.id} value={g.name}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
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
                        {currencyLabel}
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

          {step !== 'confirmed' && items.length > 0 && (
            <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-[var(--pedestal)] border-t border-[var(--hairline)] space-y-3.5 shrink-0">
              {step === 'bag' && (
                <div className="space-y-1.5">
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="کد تخفیف (مثال: MOLINO یا PRO500)"
                      value={couponCode}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="flex-1 min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                    />
                    <button
                      type="submit"
                      disabled={checkingCoupon}
                      className="min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink)] px-3.5 rounded-lg text-xs font-semibold hover:bg-[var(--canvas)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {checkingCoupon ? '...' : 'اعمال کد'}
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
                  <span>
                    {subtotal.toLocaleString('fa-IR')} {currencyLabel}
                  </span>
                </div>
                {effectiveDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>تخفیف ({discountPercent.toLocaleString('fa-IR')}٪):</span>
                    <span>
                      - {effectiveDiscount.toLocaleString('fa-IR')} {currencyLabel}
                    </span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div className="flex justify-between">
                    <span>مالیات بر ارزش افزوده ({taxRate.toLocaleString('fa-IR')}٪):</span>
                    <span>
                      {taxAmount.toLocaleString('fa-IR')} {currencyLabel}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>ارسال ({activeShippingObj?.name || 'استاندارد'}):</span>
                  <span>
                    {shippingCost === 0
                      ? 'رایگان'
                      : `${shippingCost.toLocaleString('fa-IR')} ${currencyLabel}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[var(--ink)] border-t border-[var(--hairline)] pt-2">
                  <span>مبلغ قابل پرداخت:</span>
                  <span>
                    {total.toLocaleString('fa-IR')} {currencyLabel}
                  </span>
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
                  disabled={submittingOrder}
                  className="w-full min-h-[46px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 rounded-lg text-xs font-bold transition-opacity cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submittingOrder ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ثبت نهایی سفارش...</span>
                    </>
                  ) : (
                    <>
                      <span>ثبت نهایی سفارش</span>
                      <CheckCircle2 className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
