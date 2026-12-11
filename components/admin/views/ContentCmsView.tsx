'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  RotateCcw,
  Pencil,
  Save,
  X,
} from 'lucide-react';
import type { Product, SiteConfig } from '@/types/cms';
import type {
  BlogPostRecord,
  CmsPageRecord,
  ContentRevisionRecord,
  FaqRecord,
  NavMenuItem,
  PublishStatus,
} from '@/types/admin';
import { STUDIO_MEDIA } from '@/data/products';
import type { AdminLang } from '../adminI18n';

interface ContentCmsViewProps {
  lang: AdminLang;
  token: string;
  config: SiteConfig;
  products: Product[];
  pages: CmsPageRecord[];
  blogPosts: BlogPostRecord[];
  faqs: FaqRecord[];
  revisions: ContentRevisionRecord[];
  updateConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onSaveSettings: () => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

type ContentSubTab =
  | 'brand'
  | 'heroes'
  | 'catalog-ral'
  | 'menus-footer'
  | 'pages'
  | 'blog'
  | 'revisions';

const HERO_IMAGE_PRESETS = [
  { label: 'فضای معماری', url: STUDIO_MEDIA.heroArchitectural },
  { label: 'اکریلیک مات', url: STUDIO_MEDIA.acrylicPaint },
  { label: 'روغنی آلکیدی', url: STUDIO_MEDIA.alkydEnamel },
  { label: 'اپوکسی صنعتی', url: STUDIO_MEDIA.epoxyCoating },
  { label: 'اسپری حرارتی', url: STUDIO_MEDIA.sprayCan },
  { label: 'غلطک و قلم‌مو', url: STUDIO_MEDIA.rollerBrush },
];

export const ContentCmsView: React.FC<ContentCmsViewProps> = ({
  lang,
  token,
  config,
  products,
  pages,
  blogPosts,
  faqs,
  revisions,
  updateConfig,
  onSaveSettings,
  onReloadWorkspace,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<ContentSubTab>('brand');

  // CMS Page editor state
  const [editingPage, setEditingPage] = useState<Partial<CmsPageRecord> | null>(null);
  // Blog post editor state
  const [editingPost, setEditingPost] = useState<Partial<BlogPostRecord> | null>(null);
  // FAQ editor state
  const [editingFaq, setEditingFaq] = useState<Partial<FaqRecord> | null>(null);
  const [savingEntity, setSavingEntity] = useState(false);

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      onToast('error', 'فرمت لوگو باید PNG، JPG، WEBP یا GIF باشد.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      onToast('error', 'حجم تصویر لوگو باید کمتر از ۴.۵ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      let resolvedUrl = dataUrl;

      if (token) {
        try {
          const res = await fetch('/api/admin/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              dataUrl,
              folder: 'branding',
              fileName: file.name,
              altText: config.brand.logoAlt || config.brand.siteName,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            url?: string;
            storageBacked?: boolean;
          };
          if (res.ok && data.url) {
            resolvedUrl = data.url;
            onToast(
              'success',
              data.storageBacked
                ? 'لوگو در Supabase Storage ذخیره شد. برای اعمال نهایی روی دکمه ذخیره تغییرات کلیک کنید.'
                : 'لوگو آماده شد. برای اعمال نهایی روی دکمه ذخیره تغییرات کلیک کنید.'
            );
          }
        } catch {
          // keep dataUrl fallback
        }
      }

      updateConfig((prev) => ({
        ...prev,
        brand: {
          ...prev.brand,
          logoUrl: resolvedUrl,
          logoMode: prev.brand.logoMode === 'wordmark' ? 'both' : prev.brand.logoMode,
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveContentEntity = async (
    entity: 'page' | 'blog' | 'faq',
    data: Record<string, unknown>
  ) => {
    setSavingEntity(true);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ entity, data }),
      });
      if (!res.ok) {
        onToast('error', 'ذخیره‌سازی محتوا با خطا مواجه شد.');
        return;
      }
      await onReloadWorkspace();
      setEditingPage(null);
      setEditingPost(null);
      setEditingFaq(null);
      onToast('success', 'محتوا با موفقیت ثبت و ذخیره شد.');
    } finally {
      setSavingEntity(false);
    }
  };

  const handleDeleteContentEntity = async (entity: 'page' | 'blog' | 'faq', id: number) => {
    const res = await fetch(`/api/admin/content?entity=${entity}&id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'محتوا حذف شد.');
    }
  };

  const handleRestoreRevision = async (revisionId: number) => {
    setSavingEntity(true);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ entity: 'restore-revision', revisionId }),
      });
      if (!res.ok) {
        onToast('error', 'بازگردانی نسخه ناموفق بود.');
        return;
      }
      await onReloadWorkspace();
      onToast('success', 'نسخه تاریخچه انتخابی با موفقیت بازگردانی شد.');
    } finally {
      setSavingEntity(false);
    }
  };

  const updateNavList = (
    key: 'headerLinks' | 'footerLinks',
    updater: (list: NavMenuItem[]) => NavMenuItem[]
  ) => {
    updateConfig((prev) => ({
      ...prev,
      navigation: {
        ...prev.navigation,
        [key]: updater(prev.navigation?.[key] || []),
      },
    }));
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'brand', fa: 'برند، لوگو و اعلان', en: 'Brand & Header' },
              { id: 'heroes', fa: 'بنرها و صفحه اصلی', en: 'Home Heroes' },
              { id: 'catalog-ral', fa: 'دسته‌ها و کالیته RAL', en: 'Categories & RAL' },
              { id: 'menus-footer', fa: 'منوها و پاورقی', en: 'Menus & Footer' },
              { id: 'pages', fa: 'برگه‌ها و FAQ', en: 'Pages & FAQ' },
              { id: 'blog', fa: 'وبلاگ و مقالات', en: 'Blog Posts' },
              { id: 'revisions', fa: 'تاریخچه تغییرات', en: 'Revisions' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === t.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold'
                  : 'bg-[var(--pedestal)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {lang === 'fa' ? t.fa : t.en}
            </button>
          ))}
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="min-h-[36px] px-3 rounded-lg border border-[var(--hairline)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--pedestal)]"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>پیش‌نمایش زنده سایت</span>
        </a>
      </div>

      {/* 1. BRAND & ANNOUNCEMENT */}
      {subTab === 'brand' && (
        <div className="space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--hairline)]">
              <div>
                <h2 className="text-sm sm:text-base font-bold">هویت برند و لوگو</h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  نام سایت، نشان متنی هدر و لوگوی تصویری فروشگاه را ویرایش کنید
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] inline-flex items-center gap-2.5 self-start">
                {config.brand.logoUrl &&
                  (config.brand.logoMode === 'image' || config.brand.logoMode === 'both') && (
                    <img
                      src={config.brand.logoUrl}
                      alt={config.brand.logoAlt}
                      referrerPolicy="no-referrer"
                      className="h-7 w-auto max-w-[100px] object-contain"
                    />
                  )}
                {(config.brand.logoMode !== 'image' || !config.brand.logoUrl) && (
                  <span className="text-lg font-extrabold font-mono-tech">
                    {config.brand.wordmark || 'molino'}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  نام فارسی فروشگاه
                </label>
                <input
                  type="text"
                  value={config.brand.siteName}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, siteName: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 outline-hidden"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  نشان متنی هدر (Wordmark)
                </label>
                <input
                  type="text"
                  value={config.brand.wordmark}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, wordmark: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 font-mono-tech outline-hidden"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  حالت نمایش لوگو در هدر
                </label>
                <select
                  value={config.brand.logoMode}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: {
                        ...prev.brand,
                        logoMode: e.target.value as 'wordmark' | 'image' | 'both',
                      },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  <option value="wordmark">فقط نام برند متنی</option>
                  <option value="image">فقط لوگوی تصویری</option>
                  <option value="both">تصویر لوگو + نام برند</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  تلفن تماس پشتیبانی
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={config.brand.contactPhone}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, contactPhone: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-left tabular-nums outline-hidden"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block font-medium text-[var(--ink-muted)]">
                  لینک تصویر لوگو (URL یا آپلود)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={config.brand.logoUrl}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        brand: { ...prev.brand, logoUrl: e.target.value },
                      }))
                    }
                    className="flex-1 min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-left outline-hidden"
                  />
                  <label className="min-h-[42px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] inline-flex items-center justify-center gap-2 font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>آپلود لوگو</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleLogoFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  متن جایگزین لوگو (Alt Text)
                </label>
                <input
                  type="text"
                  value={config.brand.logoAlt}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, logoAlt: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 outline-hidden"
                />
              </div>

              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  عنوان مرورگر (Browser Title)
                </label>
                <input
                  type="text"
                  value={config.brand.browserTitle}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, browserTitle: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 outline-hidden"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1.5">
                  توضیحات متا (Meta Description)
                </label>
                <input
                  type="text"
                  value={config.brand.metaDescription}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, metaDescription: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Announcement Strip */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h2 className="text-sm font-bold">نوار اعلان بالای صفحه</h2>
              <button
                type="button"
                onClick={() =>
                  updateConfig((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, enabled: !prev.announcement.enabled },
                  }))
                }
                className={`min-h-[36px] px-3.5 rounded-lg border font-semibold cursor-pointer ${
                  config.announcement.enabled
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                    : 'bg-[var(--pedestal)] text-[var(--ink-muted)] border-[var(--hairline)]'
                }`}
              >
                {config.announcement.enabled ? 'فعال' : 'غیرفعال'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={config.announcement.text}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, text: e.target.value },
                  }))
                }
                placeholder="متن ابتدایی"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
              <input
                type="text"
                value={config.announcement.highlightText}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, highlightText: e.target.value },
                  }))
                }
                placeholder="مبلغ / بخش برجسته"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
              <input
                type="text"
                value={config.announcement.suffixText}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, suffixText: e.target.value },
                  }))
                }
                placeholder="متن انتهایی"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
            </div>
            <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--hairline)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.announcement.showPhone}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      announcement: { ...prev.announcement, showPhone: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>نمایش شماره تماس در نوار بالا</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.announcement.showAccountLink}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      announcement: { ...prev.announcement, showAccountLink: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>نمایش دکمه حساب کاربری</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* 2. HEROES & SLIDERS */}
      {subTab === 'heroes' && (
        <div className="space-y-6 text-xs">
          {/* Classic Slides */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h2 className="text-sm font-bold">اسلایدر اصلی (دمو ۱)</h2>
              <button
                type="button"
                onClick={() =>
                  updateConfig((prev) => ({
                    ...prev,
                    heroes: {
                      ...prev.heroes,
                      classicSlides: [
                        ...prev.heroes.classicSlides,
                        {
                          kicker: 'کلکسیون جدید',
                          title: 'عنوان اسلاید جدید',
                          subtitle: 'توضیح کوتاه اسلاید...',
                          cta: 'مشاهده محصولات',
                          image: STUDIO_MEDIA.heroArchitectural,
                        },
                      ],
                    },
                  }))
                }
                className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن اسلاید</span>
              </button>
            </div>

            {config.heroes.classicSlides.map((slide, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-3"
              >
                <div className="flex items-center justify-between font-bold">
                  <span>اسلاید {idx + 1}</span>
                  {config.heroes.classicSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            classicSlides: prev.heroes.classicSlides.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-red-600 dark:text-red-400 cursor-pointer"
                    >
                      حذف اسلاید
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={slide.kicker}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          classicSlides: prev.heroes.classicSlides.map((s, i) =>
                            i === idx ? { ...s, kicker: e.target.value } : s
                          ),
                        },
                      }))
                    }
                    placeholder="عنوان فرعی"
                    className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                  <input
                    type="text"
                    value={slide.cta}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          classicSlides: prev.heroes.classicSlides.map((s, i) =>
                            i === idx ? { ...s, cta: e.target.value } : s
                          ),
                        },
                      }))
                    }
                    placeholder="متن دکمه"
                    className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                  <input
                    type="text"
                    value={slide.title}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          classicSlides: prev.heroes.classicSlides.map((s, i) =>
                            i === idx ? { ...s, title: e.target.value } : s
                          ),
                        },
                      }))
                    }
                    placeholder="تیتر اسلاید"
                    className="sm:col-span-2 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 font-semibold outline-hidden"
                  />
                  <textarea
                    rows={2}
                    value={slide.subtitle}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          classicSlides: prev.heroes.classicSlides.map((s, i) =>
                            i === idx ? { ...s, subtitle: e.target.value } : s
                          ),
                        },
                      }))
                    }
                    className="sm:col-span-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                  />
                  <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={slide.image}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            classicSlides: prev.heroes.classicSlides.map((s, i) =>
                              i === idx ? { ...s, image: e.target.value } : s
                            ),
                          },
                        }))
                      }
                      className="flex-1 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                    />
                    <select
                      value=""
                      onChange={(e) => {
                        if (!e.target.value) return;
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            classicSlides: prev.heroes.classicSlides.map((s, i) =>
                              i === idx ? { ...s, image: e.target.value } : s
                            ),
                          },
                        }));
                      }}
                      className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                    >
                      <option value="">انتخاب تصویر استودیو...</option>
                      {HERO_IMAGE_PRESETS.map((p) => (
                        <option key={p.label} value={p.url}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bento + Modern Hero + Decorative Hero + Featured Product */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-5">
            <h2 className="text-sm font-bold pb-3 border-b border-[var(--hairline)]">
              کارت‌های بنتو، بنرهای مدرن/دکوراتیو و محصول شاخص
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {config.heroes.bentoItems.map((bento, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2"
                >
                  <div className="font-bold">کارت بنتو {idx + 1}</div>
                  <input
                    type="text"
                    value={bento.title}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          bentoItems: prev.heroes.bentoItems.map((b, i) =>
                            i === idx ? { ...b, title: e.target.value } : b
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                  />
                  <input
                    type="text"
                    value={bento.subtitle}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          bentoItems: prev.heroes.bentoItems.map((b, i) =>
                            i === idx ? { ...b, subtitle: e.target.value } : b
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                  />
                  <input
                    type="text"
                    value={bento.tag}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          bentoItems: prev.heroes.bentoItems.map((b, i) =>
                            i === idx ? { ...b, tag: e.target.value } : b
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                  />
                  <select
                    value={bento.catId}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          bentoItems: prev.heroes.bentoItems.map((b, i) =>
                            i === idx ? { ...b, catId: e.target.value } : b
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                  >
                    {config.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    dir="ltr"
                    value={bento.image}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        heroes: {
                          ...prev.heroes,
                          bentoItems: prev.heroes.bentoItems.map((b, i) =>
                            i === idx ? { ...b, image: e.target.value } : b
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-left outline-hidden"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2.5">
                <div className="font-bold">بنر معماری مدرن (دمو ۳)</div>
                <input
                  type="text"
                  value={config.heroes.modernHero.title}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        modernHero: { ...prev.heroes.modernHero, title: e.target.value },
                      },
                    }))
                  }
                  placeholder="تیتر بنر مدرن"
                  className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <textarea
                  rows={2}
                  value={config.heroes.modernHero.subtitle}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        modernHero: { ...prev.heroes.modernHero, subtitle: e.target.value },
                      },
                    }))
                  }
                  className="w-full bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={config.heroes.modernHero.image}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        modernHero: { ...prev.heroes.modernHero, image: e.target.value },
                      },
                    }))
                  }
                  className="w-full min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                />
              </div>

              <div className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2.5">
                <div className="font-bold">بنر دکوراتیو (دمو ۴) و محصول شاخص (دمو ۵)</div>
                <input
                  type="text"
                  value={config.heroes.decorativeHero.title}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        decorativeHero: { ...prev.heroes.decorativeHero, title: e.target.value },
                      },
                    }))
                  }
                  placeholder="تیتر بنر دکوراتیو"
                  className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <textarea
                  rows={2}
                  value={config.heroes.decorativeHero.subtitle}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        decorativeHero: { ...prev.heroes.decorativeHero, subtitle: e.target.value },
                      },
                    }))
                  }
                  className="w-full bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                />
                <select
                  value={config.heroes.featuredProductId}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      heroes: {
                        ...prev.heroes,
                        featuredProductId: Number(e.target.value) || 1,
                      },
                    }))
                  }
                  className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      محصول شاخص: {p.title} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. CATEGORIES & RAL */}
      {subTab === 'catalog-ral' && (
        <div className="space-y-6 text-xs">
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h2 className="text-sm font-bold">دسته‌بندی‌ها و زیردسته‌ها</h2>
              <button
                type="button"
                onClick={() =>
                  updateConfig((prev) => ({
                    ...prev,
                    categories: [
                      ...prev.categories,
                      { id: `cat-${prev.categories.length + 1}`, name: 'دسته جدید', count: 0, subcategories: [] },
                    ],
                  }))
                }
                className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>دسته جدید</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {config.categories.map((cat, idx) => (
                <div
                  key={`${cat.id}-${idx}`}
                  className="p-3 rounded-lg bg-[var(--pedestal)]/70 border border-[var(--hairline)] space-y-2"
                >
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          categories: prev.categories.map((c, i) =>
                            i === idx ? { ...c, name: e.target.value } : c
                          ),
                        }))
                      }
                      className="flex-1 min-w-[140px] min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      disabled={cat.id === 'all'}
                      value={cat.id}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          categories: prev.categories.map((c, i) =>
                            i === idx ? { ...c, id: e.target.value } : c
                          ),
                        }))
                      }
                      className="w-36 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 font-mono-tech text-left outline-hidden"
                    />
                    <button
                      type="button"
                      disabled={cat.id === 'all'}
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          categories: prev.categories.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-2 text-[var(--ink-muted)] hover:text-red-500 disabled:opacity-25 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {cat.id !== 'all' && (
                    <input
                      type="text"
                      value={(cat.subcategories || []).join('، ')}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          categories: prev.categories.map((c, i) =>
                            i === idx
                              ? {
                                  ...c,
                                  subcategories: e.target.value
                                    .split(/[،,]/)
                                    .map((x) => x.trim())
                                    .filter(Boolean),
                                }
                              : c
                          ),
                        }))
                      }
                      placeholder="زیردسته‌ها با کاما جدا کنید..."
                      className="w-full min-h-[34px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* RAL Swatches */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h2 className="text-sm font-bold">شیدهای کالیته RAL</h2>
              <button
                type="button"
                onClick={() =>
                  updateConfig((prev) => ({
                    ...prev,
                    ralPalettes: [
                      ...prev.ralPalettes,
                      {
                        name: 'فام جدید معماری',
                        ral: 'RAL 7035',
                        hex: '#C9CBC7',
                        category: 'مدرن',
                        lrv: 58,
                        finish: 'مات مخملی',
                        notes: 'مناسب فضاهای داخلی روشن',
                      },
                    ],
                  }))
                }
                className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن فام RAL</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {config.ralPalettes.map((sw, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={sw.hex}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          ralPalettes: prev.ralPalettes.map((it, i) =>
                            i === idx ? { ...it, hex: e.target.value } : it
                          ),
                        }))
                      }
                      className="w-9 h-9 rounded border border-[var(--hairline)] bg-transparent shrink-0"
                    />
                    <input
                      type="text"
                      value={sw.name}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          ralPalettes: prev.ralPalettes.map((it, i) =>
                            i === idx ? { ...it, name: e.target.value } : it
                          ),
                        }))
                      }
                      className="flex-1 min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 font-semibold outline-hidden"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={sw.ral}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          ralPalettes: prev.ralPalettes.map((it, i) =>
                            i === idx ? { ...it, ral: e.target.value } : it
                          ),
                        }))
                      }
                      className="w-24 min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2 font-mono-tech text-left outline-hidden"
                    />
                    {config.ralPalettes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig((prev) => ({
                            ...prev,
                            ralPalettes: prev.ralPalettes.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. NAVIGATION MENUS & FOOTER */}
      {subTab === 'menus-footer' && (
        <div className="space-y-6 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(
              [
                { key: 'headerLinks', title: 'منوی ناوبری هدر بالای سایت' },
                { key: 'footerLinks', title: 'لینک‌های سریع پاورقی سایت' },
              ] as const
            ).map(({ key, title }) => (
              <div
                key={key}
                className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <h3 className="text-sm font-bold">{title}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateNavList(key, (list) => [
                        ...list,
                        {
                          id: `nav-${list.length + 1}`,
                          label: 'لینک جدید',
                          href: '/pages/about-us',
                          type: 'page',
                          visible: true,
                        },
                      ])
                    }
                    className="min-h-[34px] px-2.5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن لینک</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(config.navigation?.[key] || []).map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="p-2.5 rounded-lg bg-[var(--pedestal)]/60 border border-[var(--hairline)] flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={item.visible}
                        onChange={(e) =>
                          updateNavList(key, (list) =>
                            list.map((it, i) =>
                              i === idx ? { ...it, visible: e.target.checked } : it
                            )
                          )
                        }
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          updateNavList(key, (list) =>
                            list.map((it, i) =>
                              i === idx ? { ...it, label: e.target.value } : it
                            )
                          )
                        }
                        className="flex-1 min-w-[110px] min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 outline-hidden"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={item.href}
                        onChange={(e) =>
                          updateNavList(key, (list) =>
                            list.map((it, i) =>
                              i === idx ? { ...it, href: e.target.value } : it
                            )
                          )
                        }
                        className="flex-1 min-w-[120px] min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 font-mono-tech text-left outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateNavList(key, (list) => list.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-bold pb-3 border-b border-[var(--hairline)]">
              تنظیمات پاورقی و ۴ ستون اعتماد
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[var(--ink-muted)] mb-1">معرفی برند در پاورقی</label>
                <textarea
                  rows={2}
                  value={config.footer.aboutText}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, aboutText: e.target.value },
                    }))
                  }
                  className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                />
              </div>
              <input
                type="text"
                value={config.footer.address}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, address: e.target.value },
                  }))
                }
                placeholder="نشانی فروشگاه"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
              <input
                type="text"
                dir="ltr"
                value={config.footer.phone}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, phone: e.target.value },
                  }))
                }
                placeholder="تلفن پاورقی"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
              />
              <input
                type="text"
                value={config.footer.newsletterTitle}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, newsletterTitle: e.target.value },
                  }))
                }
                placeholder="عنوان خبرنامه"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
              <input
                type="text"
                value={config.footer.copyrightText}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, copyrightText: e.target.value },
                  }))
                }
                placeholder="متن کپی‌رایت"
                className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {config.footer.servicePillars.map((pillar, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2"
                >
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: {
                          ...prev.footer,
                          servicePillars: prev.footer.servicePillars.map((sp, i) =>
                            i === idx ? { ...sp, title: e.target.value } : sp
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 font-semibold outline-hidden"
                  />
                  <input
                    type="text"
                    value={pillar.desc}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: {
                          ...prev.footer,
                          servicePillars: prev.footer.servicePillars.map((sp, i) =>
                            i === idx ? { ...sp, desc: e.target.value } : sp
                          ),
                        },
                      }))
                    }
                    className="w-full min-h-[36px] bg-[var(--surface)] border border-[var(--hairline)] rounded px-2.5 outline-hidden"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. CMS PAGES & FAQs */}
      {subTab === 'pages' && (
        <div className="space-y-6 text-xs">
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h3 className="text-sm font-bold">برگه‌های سایت (درباره ما، تماس با ما، قوانین، برگه‌های اختصاصی)</h3>
              <button
                type="button"
                onClick={() =>
                  setEditingPage({
                    title: '',
                    slug: '',
                    pageType: 'custom',
                    excerpt: '',
                    content: '',
                    status: 'draft',
                  })
                }
                className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>برگه جدید</span>
              </button>
            </div>

            <div className="divide-y divide-[var(--hairline)]">
              {pages.map((pg) => (
                <div key={pg.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold">
                      {pg.title} · <span className="font-mono-tech text-[var(--ink-muted)]">/pages/{pg.slug}</span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      وضعیت: <strong>{pg.status}</strong> · نوع: {pg.pageType}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`/pages/${pg.slug}?preview=1`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>پیش‌نمایش</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setEditingPage(pg)}
                      className="p-2 rounded hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteContentEntity('page', pg.id)}
                      className="p-2 rounded hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <h3 className="text-sm font-bold">سوالات متداول (FAQ)</h3>
              <button
                type="button"
                onClick={() =>
                  setEditingFaq({ question: '', answer: '', category: 'عمومی', sortOrder: faqs.length + 1, isPublished: true })
                }
                className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>سوال جدید</span>
              </button>
            </div>
            <div className="divide-y divide-[var(--hairline)]">
              {faqs.map((f) => (
                <div key={f.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{f.question}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 line-clamp-2">{f.answer}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingFaq(f)}
                      className="p-2 rounded hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteContentEntity('faq', f.id)}
                      className="p-2 rounded hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. BLOG POSTS */}
      {subTab === 'blog' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <h3 className="text-sm font-bold">مقالات و راهنمای رنگ‌آمیزی (وبلاگ)</h3>
            <button
              type="button"
              onClick={() =>
                setEditingPost({
                  title: '',
                  slug: '',
                  category: 'راهنمای خرید',
                  excerpt: '',
                  content: '',
                  author: 'تیم تحریریه مولینو',
                  tags: [],
                  status: 'draft',
                  readMinutes: 4,
                })
              }
              className="min-h-[36px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>مقاله جدید</span>
            </button>
          </div>
          <div className="divide-y divide-[var(--hairline)]">
            {blogPosts.map((post) => (
              <div key={post.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">{post.title}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {post.category} · {post.status} · /blog/{post.slug}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`/blog/${post.slug}?preview=1`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>پیش‌نمایش</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setEditingPost(post)}
                    className="p-2 rounded hover:bg-[var(--pedestal)] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteContentEntity('blog', post.id)}
                    className="p-2 rounded hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. CONTENT REVISION HISTORY */}
      {subTab === 'revisions' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold pb-3 border-b border-[var(--hairline)]">
            تاریخچه ویرایش‌های محتوا و بازگردانی تک‌کلیکی
          </h3>
          {revisions.length === 0 ? (
            <div className="py-8 text-center text-[var(--ink-muted)]">
              هنوز نسخه‌ای در تاریخچه ثبت نشده است (با هر ذخیره تنظیمات، یک نسخه ذخیره می‌شود).
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              {revisions.map((rev) => (
                <div key={rev.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold">{rev.title}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {rev.entityType} · توسط {rev.actorName} ·{' '}
                      {new Date(rev.createdAt).toLocaleString('fa-IR')}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingEntity}
                    onClick={() => handleRestoreRevision(rev.id)}
                    className="min-h-[36px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>بازگردانی</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Save SiteConfig Action Bar for Brand/Heroes/Categories/Menus */}
      {['brand', 'heroes', 'catalog-ral', 'menus-footer'].includes(subTab) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onSaveSettings}
            className="min-h-[44px] px-6 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>ذخیره و انتشار تغییرات این بخش</span>
          </button>
        </div>
      )}

      {/* Page Editor Modal */}
      {editingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingPage.id ? 'ویرایش برگه' : 'ایجاد برگه جدید'}</h3>
              <button type="button" onClick={() => setEditingPage(null)} className="p-2 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveContentEntity('page', editingPage as Record<string, unknown>);
              }}
              className="flex-1 overflow-y-auto p-5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={editingPage.title || ''}
                  onChange={(e) => setEditingPage((p) => ({ ...p, title: e.target.value }))}
                  placeholder="عنوان برگه"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={editingPage.slug || ''}
                  onChange={(e) => setEditingPage((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="slug-url"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
                />
                <select
                  value={editingPage.status || 'draft'}
                  onChange={(e) =>
                    setEditingPage((p) => ({ ...p, status: e.target.value as PublishStatus }))
                  }
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  <option value="draft">پیش‌نویس (Draft)</option>
                  <option value="published">منتشرشده (Published)</option>
                  <option value="scheduled">زمان‌بندی‌شده (Scheduled)</option>
                </select>
                <input
                  type="datetime-local"
                  dir="ltr"
                  value={(editingPage.scheduledAt || '').slice(0, 16)}
                  onChange={(e) =>
                    setEditingPage((p) => ({ ...p, scheduledAt: e.target.value }))
                  }
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
              <textarea
                rows={2}
                value={editingPage.excerpt || ''}
                onChange={(e) => setEditingPage((p) => ({ ...p, excerpt: e.target.value }))}
                placeholder="خلاصه کوتاه..."
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 outline-hidden"
              />
              <textarea
                rows={7}
                value={editingPage.content || ''}
                onChange={(e) => setEditingPage((p) => ({ ...p, content: e.target.value }))}
                placeholder="متن کامل برگه..."
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 leading-relaxed outline-hidden"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={savingEntity}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  {savingEntity ? 'در حال ذخیره...' : 'ذخیره برگه'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Blog Post Editor Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingPost.id ? 'ویرایش مقاله' : 'مقاله جدید'}</h3>
              <button type="button" onClick={() => setEditingPost(null)} className="p-2 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveContentEntity('blog', editingPost as Record<string, unknown>);
              }}
              className="flex-1 overflow-y-auto p-5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={editingPost.title || ''}
                  onChange={(e) => setEditingPost((p) => ({ ...p, title: e.target.value }))}
                  placeholder="تیتر مقاله"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={editingPost.slug || ''}
                  onChange={(e) => setEditingPost((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="blog-slug"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
                />
                <input
                  type="text"
                  value={editingPost.category || ''}
                  onChange={(e) => setEditingPost((p) => ({ ...p, category: e.target.value }))}
                  placeholder="دسته‌بندی مقاله"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <select
                  value={editingPost.status || 'draft'}
                  onChange={(e) =>
                    setEditingPost((p) => ({ ...p, status: e.target.value as PublishStatus }))
                  }
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  <option value="draft">پیش‌نویس</option>
                  <option value="published">منتشرشده</option>
                  <option value="scheduled">زمان‌بندی‌شده</option>
                </select>
              </div>
              <input
                type="text"
                dir="ltr"
                value={editingPost.coverImage || ''}
                onChange={(e) => setEditingPost((p) => ({ ...p, coverImage: e.target.value }))}
                placeholder="آدرس تصویر کاور مقاله"
                className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
              />
              <textarea
                rows={2}
                value={editingPost.excerpt || ''}
                onChange={(e) => setEditingPost((p) => ({ ...p, excerpt: e.target.value }))}
                placeholder="چکیده مقاله"
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 outline-hidden"
              />
              <textarea
                rows={7}
                value={editingPost.content || ''}
                onChange={(e) => setEditingPost((p) => ({ ...p, content: e.target.value }))}
                placeholder="متن کامل مقاله..."
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 outline-hidden"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={savingEntity}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  {savingEntity ? 'در حال ذخیره...' : 'ذخیره مقاله'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FAQ Editor Modal */}
      {editingFaq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">پرسش متداول</h3>
              <button type="button" onClick={() => setEditingFaq(null)} className="p-2 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveContentEntity('faq', editingFaq as Record<string, unknown>);
              }}
              className="p-5 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                value={editingFaq.question || ''}
                onChange={(e) => setEditingFaq((p) => ({ ...p, question: e.target.value }))}
                placeholder="صورت سوال"
                className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
              />
              <textarea
                rows={4}
                required
                value={editingFaq.answer || ''}
                onChange={(e) => setEditingFaq((p) => ({ ...p, answer: e.target.value }))}
                placeholder="پاسخ کامل"
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 outline-hidden"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={savingEntity}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  ذخیره
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
