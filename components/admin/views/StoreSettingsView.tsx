'use client';

import React from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import type { SiteConfig } from '@/types/cms';
import type { AdminLang } from '../adminI18n';

interface StoreSettingsViewProps {
  lang: AdminLang;
  config: SiteConfig;
  updateConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onSaveSettings: () => Promise<void>;
  saving: boolean;
}

export const StoreSettingsView: React.FC<StoreSettingsViewProps> = ({
  lang,
  config,
  updateConfig,
  onSaveSettings,
  saving,
}) => {
  const s = config.storeSettings;

  const patchSettings = (partial: Partial<SiteConfig['storeSettings']>) => {
    updateConfig((prev) => ({
      ...prev,
      storeSettings: { ...prev.storeSettings, ...partial },
    }));
  };

  return (
    <div className="space-y-6 text-xs">
      {/* General, Currency, Tax & Maintenance */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <h2 className="text-sm font-bold">
            {lang === 'fa' ? 'پیکربندی عمومی، واحد پول و مالیات' : 'Store Currency, Tax & Maintenance'}
          </h2>
          <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={Boolean(s.maintenanceMode)}
              onChange={(e) => patchSettings({ maintenanceMode: e.target.checked })}
              className="w-4 h-4 accent-red-600"
            />
            <span className={s.maintenanceMode ? 'text-red-600' : 'text-[var(--ink-muted)]'}>
              حالت تعمیرات فروشگاه (Maintenance Mode)
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">نام نمایشی واحد پول</label>
            <input
              type="text"
              value={s.currencyLabel}
              onChange={(e) => patchSettings({ currencyLabel: e.target.value })}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">کد استاندارد ارز</label>
            <select
              value={s.currencyCode}
              onChange={(e) =>
                patchSettings({ currencyCode: e.target.value as 'IRT' | 'IRR' | 'USD' })
              }
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
            >
              <option value="IRT">IRT (تومان)</option>
              <option value="IRR">IRR (ریال)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">ایمیل رسمی تماس فروشگاه</label>
            <input
              type="email"
              dir="ltr"
              value={s.contactEmail}
              onChange={(e) => patchSettings({ contactEmail: e.target.value })}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[var(--ink-muted)] mb-1">نرخ مالیات ارزش افزوده (%)</label>
            <input
              type="number"
              min={0}
              max={30}
              dir="ltr"
              value={s.taxRatePercent}
              onChange={(e) => patchSettings({ taxRatePercent: Number(e.target.value) || 0 })}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">شناسه اقتصادی / مالیاتی فاکتور</label>
            <input
              type="text"
              dir="ltr"
              value={s.taxId}
              onChange={(e) => patchSettings({ taxId: e.target.value })}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">حداقل مبلغ ارسال رایگان</label>
            <input
              type="number"
              min={0}
              dir="ltr"
              value={s.freeShippingThreshold}
              onChange={(e) =>
                patchSettings({ freeShippingThreshold: Number(e.target.value) || 0 })
              }
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={s.taxEnabled}
            onChange={(e) => patchSettings({ taxEnabled: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent)]"
          />
          <span>محاسبه خودکار مالیات ارزش افزوده در فاکتور و سبد خرید</span>
        </label>
      </div>

      {/* Shipping Methods */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <h3 className="text-sm font-bold">روش‌ها و تعرفه‌های ارسال</h3>
          <button
            type="button"
            onClick={() =>
              patchSettings({
                shippingMethods: [
                  ...s.shippingMethods,
                  {
                    id: `ship-${s.shippingMethods.length + 1}`,
                    name: 'روش ارسال جدید',
                    cost: 150000,
                    estimatedDays: '۲ تا ۴ روز',
                    enabled: true,
                  },
                ],
              })
            }
            className="min-h-[34px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>روش ارسال جدید</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {s.shippingMethods.map((m, idx) => (
            <div
              key={m.id}
              className="p-3 rounded-lg bg-[var(--pedestal)]/60 border border-[var(--hairline)] flex flex-wrap items-center gap-2.5"
            >
              <input
                type="checkbox"
                checked={m.enabled}
                onChange={(e) =>
                  patchSettings({
                    shippingMethods: s.shippingMethods.map((x, i) =>
                      i === idx ? { ...x, enabled: e.target.checked } : x
                    ),
                  })
                }
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <input
                type="text"
                value={m.name}
                onChange={(e) =>
                  patchSettings({
                    shippingMethods: s.shippingMethods.map((x, i) =>
                      i === idx ? { ...x, name: e.target.value } : x
                    ),
                  })
                }
                className="flex-1 min-w-[140px] min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 outline-hidden"
              />
              <input
                type="number"
                dir="ltr"
                value={m.cost}
                onChange={(e) =>
                  patchSettings({
                    shippingMethods: s.shippingMethods.map((x, i) =>
                      i === idx ? { ...x, cost: Number(e.target.value) || 0 } : x
                    ),
                  })
                }
                className="w-28 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 text-left outline-hidden"
              />
              <input
                type="text"
                value={m.estimatedDays}
                onChange={(e) =>
                  patchSettings({
                    shippingMethods: s.shippingMethods.map((x, i) =>
                      i === idx ? { ...x, estimatedDays: e.target.value } : x
                    ),
                  })
                }
                className="w-36 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 outline-hidden"
              />
              <button
                type="button"
                onClick={() =>
                  patchSettings({
                    shippingMethods: s.shippingMethods.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Gateways & Email/SMS Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">درگاه‌های پرداخت</h3>
          {s.paymentGateways.map((gw, idx) => (
            <div
              key={gw.id}
              className="p-3 rounded-lg bg-[var(--pedestal)]/60 border border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2"
            >
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={gw.enabled}
                  onChange={(e) =>
                    patchSettings({
                      paymentGateways: s.paymentGateways.map((x, i) =>
                        i === idx ? { ...x, enabled: e.target.checked } : x
                      ),
                    })
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>{gw.name}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={gw.sandbox}
                  onChange={(e) =>
                    patchSettings({
                      paymentGateways: s.paymentGateways.map((x, i) =>
                        i === idx ? { ...x, sandbox: e.target.checked } : x
                      ),
                    })
                  }
                />
                <span>حالت آزمایشی (Sandbox)</span>
              </label>
            </div>
          ))}
        </div>

        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">اعلان‌های ایمیل و پیامک</h3>
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={s.emailNotifications.onOrder}
                onChange={(e) =>
                  patchSettings({
                    emailNotifications: { ...s.emailNotifications, onOrder: e.target.checked },
                  })
                }
              />
              <span>ارسال ایمیل به مدیر هنگام ثبت سفارش جدید</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={s.emailNotifications.onLowStock}
                onChange={(e) =>
                  patchSettings({
                    emailNotifications: { ...s.emailNotifications, onLowStock: e.target.checked },
                  })
                }
              />
              <span>هشدار ایمیلی کمبود موجودی کالا</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={s.smsNotifications.enabled}
                onChange={(e) =>
                  patchSettings({
                    smsNotifications: { ...s.smsNotifications, enabled: e.target.checked },
                  })
                }
              />
              <span>فعال‌سازی سرویس پیامک وضعیت سفارش به خریدار</span>
            </label>
            <input
              type="text"
              dir="ltr"
              value={s.smsNotifications.senderNumber}
              onChange={(e) =>
                patchSettings({
                  smsNotifications: { ...s.smsNotifications, senderNumber: e.target.value },
                })
              }
              placeholder="شماره خط ارسال پیامک"
              className="w-full min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Terms and Conditions */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold">قوانین و مقررات خرید و مرجوعی (نمایش در سبد خرید و پاورقی)</h3>
        <textarea
          rows={4}
          value={s.termsAndConditions}
          onChange={(e) => patchSettings({ termsAndConditions: e.target.value })}
          className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 leading-relaxed outline-hidden"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveSettings}
            className="min-h-[44px] px-6 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات فروشگاه'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
