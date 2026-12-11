'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Save, X } from 'lucide-react';
import type { Product, SiteConfig } from '@/types/cms';
import type { DiscountCodeRecord } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface MarketingDiscountsViewProps {
  lang: AdminLang;
  token: string;
  config: SiteConfig;
  products: Product[];
  discounts: DiscountCodeRecord[];
  updateConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onSaveSettings: () => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const MarketingDiscountsView: React.FC<MarketingDiscountsViewProps> = ({
  lang,
  token,
  config,
  products,
  discounts,
  updateConfig,
  onSaveSettings,
  onReloadWorkspace,
  onToast,
}) => {
  const [editing, setEditing] = useState<Partial<DiscountCodeRecord> | null>(null);
  const [saving, setSaving] = useState(false);
  const currency = config.storeSettings?.currencyLabel || 'تومان';

  const handleSaveDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.code?.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/discounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        onToast('error', 'خطا در ذخیره کد تخفیف.');
        return;
      }
      await onReloadWorkspace();
      setEditing(null);
      onToast('success', 'کد تخفیف با موفقیت ذخیره شد.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDiscount = async (id: number) => {
    const res = await fetch(`/api/admin/discounts?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'کد تخفیف حذف شد.');
    }
  };

  const toggleSpecialOfferProduct = (pid: number) => {
    const curr = config.marketing?.specialOfferProductIds || [];
    const next = curr.includes(pid) ? curr.filter((x) => x !== pid) : [...curr, pid];
    updateConfig((prev) => ({
      ...prev,
      marketing: { ...prev.marketing, specialOfferProductIds: next },
    }));
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Discount Codes */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-sm font-bold">
              {lang === 'fa' ? 'کدهای تخفیف و قوانین سبد خرید' : 'Discount Codes & Coupon Rules'}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              معتبر به‌صورت زنده هنگام تسویه‌حساب در سبد خرید مشتریان
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditing({
                code: '',
                title: '',
                type: 'percent',
                value: 10,
                minPurchase: 0,
                maxUses: 100,
                startDate: new Date().toISOString().slice(0, 10),
                endDate: '2026-12-29',
                appliesToCategory: '',
                isActive: true,
              })
            }
            className="min-h-[38px] px-3.5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>کد تخفیف جدید</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-2.5 px-3">کد</th>
                <th className="py-2.5 px-3">عنوان</th>
                <th className="py-2.5 px-3">تخفیف</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">حداقل خرید / دسته</th>
                <th className="py-2.5 px-3">مصرف</th>
                <th className="py-2.5 px-3 hidden md:table-cell">بازه اعتبار</th>
                <th className="py-2.5 px-3 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {discounts.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 px-3 font-mono-tech font-bold">{d.code}</td>
                  <td className="py-2.5 px-3">{d.title}</td>
                  <td className="py-2.5 px-3 font-mono-tech tabular-nums">
                    {d.type === 'percent' ? `${d.value}%` : `${d.value.toLocaleString('fa-IR')} ${currency}`}
                  </td>
                  <td className="py-2.5 px-3 hidden sm:table-cell text-[var(--ink-muted)]">
                    {d.minPurchase.toLocaleString('fa-IR')} {currency} · {d.appliesToCategory || 'همه دسته‌ها'}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tech tabular-nums">
                    {d.usedCount} / {d.maxUses}
                  </td>
                  <td className="py-2.5 px-3 hidden md:table-cell font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {d.startDate} → {d.endDate}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(d)}
                        className="p-2 rounded hover:bg-[var(--pedestal)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDiscount(d.id)}
                        className="p-2 rounded hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Storefront Promotional Campaign Banner + Special Offers */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-sm font-bold">بنر تبلیغاتی و پیشنهاد ویژه صفحه اول</h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              نمایش کمپین تبلیغاتی فعال در ویترین فروشگاه همراه با کد تخفیف
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateConfig((prev) => ({
                ...prev,
                marketing: {
                  ...prev.marketing,
                  activeCampaignEnabled: !prev.marketing?.activeCampaignEnabled,
                },
              }))
            }
            className={`min-h-[36px] px-3.5 rounded-lg border font-semibold cursor-pointer ${
              config.marketing?.activeCampaignEnabled
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                : 'bg-[var(--pedestal)] text-[var(--ink-muted)] border-[var(--hairline)]'
            }`}
          >
            {config.marketing?.activeCampaignEnabled ? 'کمپین فعال است' : 'غیرفعال'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <input
            type="text"
            value={config.marketing?.activeCampaignBadge || ''}
            onChange={(e) =>
              updateConfig((prev) => ({
                ...prev,
                marketing: { ...prev.marketing, activeCampaignBadge: e.target.value },
              }))
            }
            placeholder="برچسب کمپین (مثلاً جشنواره پاییزی)"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          />
          <input
            type="text"
            dir="ltr"
            value={config.marketing?.activeCampaignCode || ''}
            onChange={(e) =>
              updateConfig((prev) => ({
                ...prev,
                marketing: { ...prev.marketing, activeCampaignCode: e.target.value },
              }))
            }
            placeholder="کد تخفیف مرتبط (MOLINO10)"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
          />
          <input
            type="text"
            value={config.marketing?.activeCampaignTitle || ''}
            onChange={(e) =>
              updateConfig((prev) => ({
                ...prev,
                marketing: { ...prev.marketing, activeCampaignTitle: e.target.value },
              }))
            }
            placeholder="تیتر اصلی بنر کمپین"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          />
          <input
            type="text"
            value={config.marketing?.activeCampaignCta || ''}
            onChange={(e) =>
              updateConfig((prev) => ({
                ...prev,
                marketing: { ...prev.marketing, activeCampaignCta: e.target.value },
              }))
            }
            placeholder="متن دکمه بنر"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          />
          <input
            type="text"
            value={config.marketing?.activeCampaignSubtitle || ''}
            onChange={(e) =>
              updateConfig((prev) => ({
                ...prev,
                marketing: { ...prev.marketing, activeCampaignSubtitle: e.target.value },
              }))
            }
            placeholder="توضیح زیرتیتر کمپین"
            className="sm:col-span-2 min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          />
        </div>

        <div className="pt-2 border-t border-[var(--hairline)] space-y-2">
          <div className="font-semibold">انتخاب محصولات پیشنهاد ویژه (Special Offers):</div>
          <div className="flex flex-wrap gap-2">
            {products.map((p) => {
              const selected = (config.marketing?.specialOfferProductIds || []).includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleSpecialOfferProduct(p.id)}
                  className={`min-h-[34px] px-3 rounded-lg border cursor-pointer ${
                    selected
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent font-semibold'
                      : 'bg-[var(--pedestal)] border-[var(--hairline)] text-[var(--ink-muted)]'
                  }`}
                >
                  {p.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onSaveSettings}
            className="min-h-[42px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره تنظیمات کمپین و بنر</span>
          </button>
        </div>
      </div>

      {/* Discount Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">{editing.id ? 'ویرایش کد تخفیف' : 'کد تخفیف جدید'}</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveDiscount} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">کد تخفیف *</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editing.code || ''}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                    placeholder="SPRING15"
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">عنوان کمپین *</label>
                  <input
                    type="text"
                    required
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">نوع تخفیف</label>
                  <select
                    value={editing.type || 'percent'}
                    onChange={(e) =>
                      setEditing({ ...editing, type: e.target.value as 'percent' | 'fixed' })
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  >
                    <option value="percent">درصدی (%)</option>
                    <option value="fixed">مبلغ ثابت ({currency})</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">مقدار</label>
                  <input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={editing.value ?? 10}
                    onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">حداقل مبلغ خرید ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={editing.minPurchase ?? 0}
                    onChange={(e) => setEditing({ ...editing, minPurchase: Number(e.target.value) })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">سقف تعداد استفاده</label>
                  <input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={editing.maxUses ?? 100}
                    onChange={(e) => setEditing({ ...editing, maxUses: Number(e.target.value) })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">تاریخ شروع</label>
                  <input
                    type="date"
                    dir="ltr"
                    value={editing.startDate || ''}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">تاریخ انقضا</label>
                  <input
                    type="date"
                    dir="ltr"
                    value={editing.endDate || ''}
                    onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">محدود به دسته خاص (اختیاری)</label>
                <select
                  value={editing.appliesToCategory || ''}
                  onChange={(e) => setEditing({ ...editing, appliesToCategory: e.target.value })}
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  <option value="">اعمال روی همه محصولات فروشگاه</option>
                  {config.categories
                    .filter((c) => c.id !== 'all')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive !== false}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>کد تخفیف فعال باشد</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  {saving ? 'در حال ذخیره...' : 'ذخیره کد تخفیف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
