'use client';

import React, { useState } from 'react';
import { ExternalLink, Plus, Trash2, Save } from 'lucide-react';
import type { Product, SiteConfig } from '@/types/cms';
import type { CmsPageRecord, MediaAssetRecord, SeoRedirectRecord } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface SeoManagerViewProps {
  lang: AdminLang;
  token: string;
  config: SiteConfig;
  products: Product[];
  pages: CmsPageRecord[];
  mediaAssets: MediaAssetRecord[];
  redirects: SeoRedirectRecord[];
  updateConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onSaveSettings: () => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const SeoManagerView: React.FC<SeoManagerViewProps> = ({
  lang,
  token,
  config,
  products,
  pages,
  mediaAssets,
  redirects,
  updateConfig,
  onSaveSettings,
  onReloadWorkspace,
  onToast,
}) => {
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [statusCode, setStatusCode] = useState<301 | 302>(301);
  const [savingRule, setSavingRule] = useState(false);

  const handleAddRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromPath.trim() || !toPath.trim()) return;
    setSavingRule(true);
    try {
      const res = await fetch('/api/admin/seo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fromPath: fromPath.trim(),
          toPath: toPath.trim(),
          statusCode,
          isActive: true,
        }),
      });
      if (!res.ok) {
        onToast('error', 'خطا در ثبت قانون ریدایرکت.');
        return;
      }
      setFromPath('');
      setToPath('');
      await onReloadWorkspace();
      onToast('success', 'قانون ریدایرکت ثبت شد.');
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRedirect = async (id: number) => {
    const res = await fetch(`/api/admin/seo?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'ریدایرکت حذف شد.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Global SEO, OpenGraph, Canonical & Sitemap */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-sm font-bold">
              {lang === 'fa' ? 'تنظیمات سئو سراسری، Open Graph و Sitemap' : 'Global SEO, Open Graph & XML Sitemap'}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              پیکربندی Canonical، ربات‌های ایندکس و خروجی خودکار XML Sitemap
            </p>
          </div>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="min-h-[36px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] inline-flex items-center gap-1.5 font-mono-tech font-semibold"
          >
            <span>/sitemap.xml</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">آدرس دامنه سایت (Site URL)</label>
            <input
              type="text"
              dir="ltr"
              value={config.seo?.siteUrl || ''}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, siteUrl: e.target.value },
                }))
              }
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">Canonical Base URL</label>
            <input
              type="text"
              dir="ltr"
              value={config.seo?.canonicalBase || ''}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, canonicalBase: e.target.value },
                }))
              }
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[var(--ink-muted)] mb-1">تصویر پیش‌فرض شبکه‌های اجتماعی (Open Graph Image)</label>
            <input
              type="text"
              dir="ltr"
              value={config.seo?.defaultOgImage || ''}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, defaultOgImage: e.target.value },
                }))
              }
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--hairline)]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.seo?.robotsIndex !== false}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, robotsIndex: e.target.checked },
                }))
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>اجازه ایندکس شدن سایت در گوگل (Index / Follow)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.seo?.sitemapIncludePages !== false}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, sitemapIncludePages: e.target.checked },
                }))
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>درج برگه‌ها در Sitemap</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.seo?.sitemapIncludeBlog !== false}
              onChange={(e) =>
                updateConfig((prev) => ({
                  ...prev,
                  seo: { ...prev.seo, sitemapIncludeBlog: e.target.checked },
                }))
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>درج مقالات وبلاگ در Sitemap</span>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSaveSettings}
            className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره تنظیمات سئو</span>
          </button>
        </div>
      </div>

      {/* URL Redirects (301/302) */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold pb-3 border-b border-[var(--hairline)]">
          مدیریت ریدایرکت‌های آدرس (URL Redirects 301 / 302)
        </h3>
        <form onSubmit={handleAddRedirect} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            dir="ltr"
            required
            value={fromPath}
            onChange={(e) => setFromPath(e.target.value)}
            placeholder="/old-path"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
          />
          <input
            type="text"
            dir="ltr"
            required
            value={toPath}
            onChange={(e) => setToPath(e.target.value)}
            placeholder="/pages/about-us"
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
          />
          <select
            value={statusCode}
            onChange={(e) => setStatusCode(Number(e.target.value) as 301 | 302)}
            className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          >
            <option value={301}>301 انتقال دائمی</option>
            <option value={302}>302 انتقال موقت</option>
          </select>
          <button
            type="submit"
            disabled={savingRule}
            className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن ریدایرکت</span>
          </button>
        </form>

        <div className="divide-y divide-[var(--hairline)]">
          {redirects.map((r) => (
            <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="font-mono-tech">
                <span className="font-bold">{r.statusCode}</span> · {r.fromPath} → {r.toPath}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteRedirect(r.id)}
                className="p-1.5 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Indexing Audit */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
          پایش وضعیت ایندکس، Slug و Alt تصاویر
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="font-semibold text-[var(--ink-muted)]">برگه‌ها و محصولات ({pages.length + products.length})</div>
            {pages.map((pg) => (
              <div key={pg.id} className="flex items-center justify-between py-1 border-b border-[var(--hairline)]">
                <span>/pages/{pg.slug}</span>
                <span className={pg.noIndex ? 'text-amber-600' : 'text-emerald-600'}>
                  {pg.noIndex ? 'noindex' : 'indexable'}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-[var(--ink-muted)]">وضعیت Alt Text تصاویر رسانه ({mediaAssets.length})</div>
            {mediaAssets.slice(0, 6).map((m) => (
              <div key={m.id} className="flex items-center justify-between py-1 border-b border-[var(--hairline)]">
                <span className="truncate">{m.name}</span>
                <span className={m.altText ? 'text-emerald-600' : 'text-red-600'}>
                  {m.altText ? 'دارای Alt' : 'فاقد Alt'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
