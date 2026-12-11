'use client';

import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Store,
  Image as ImageIcon,
  Package,
  Palette,
  FileText,
  Database,
  Save,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Check,
  LogOut,
  ExternalLink,
  Sun,
  Moon,
  Upload,
  Search,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import type { Product, SiteConfig, StorefrontPayload } from '@/types/cms';
import { DEFAULT_SITE_CONFIG } from '@/data/defaultConfig';
import { STUDIO_MEDIA } from '@/data/products';
import { SUPABASE_SCHEMA_SQL } from '@/lib/schemaSql';
import { AdminAuthGate, type AuthStatusInfo } from './AdminAuthGate';
import { AdminProductDrawer } from './AdminProductDrawer';

type AdminTabId =
  | 'brand'
  | 'heroes'
  | 'products'
  | 'catalog-ral'
  | 'footer'
  | 'supabase';

const ADMIN_TABS: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'brand', label: 'برند، لوگو و اعلان', icon: Store },
  { id: 'heroes', label: 'بنرها و ویترین اصلی', icon: ImageIcon },
  { id: 'products', label: 'مدیریت محصولات', icon: Package },
  { id: 'catalog-ral', label: 'دسته‌ها و کالیته RAL', icon: Palette },
  { id: 'footer', label: 'پاورقی و خدمات', icon: FileText },
  { id: 'supabase', label: 'Supabase و امنیت', icon: Database },
];

const HERO_IMAGE_PRESETS = [
  { label: 'فضای معماری', url: STUDIO_MEDIA.heroArchitectural },
  { label: 'اکریلیک مات', url: STUDIO_MEDIA.acrylicPaint },
  { label: 'روغنی آلکیدی', url: STUDIO_MEDIA.alkydEnamel },
  { label: 'اپوکسی صنعتی', url: STUDIO_MEDIA.epoxyCoating },
  { label: 'اسپری حرارتی', url: STUDIO_MEDIA.sprayCan },
  { label: 'غلطک و قلم‌مو', url: STUDIO_MEDIA.rollerBrush },
];

const subscribeTheme = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('molino-theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('molino-theme-change', callback);
  };
};

const getThemeSnapshot = () =>
  window.localStorage.getItem('molino-theme') === 'dark';

const getServerThemeSnapshot = () => false;

interface AdminDashboardProps {
  initialStorefront: StorefrontPayload;
  initialAuthStatus: AuthStatusInfo;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialStorefront,
  initialAuthStatus,
}) => {
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleToggleTheme = () => {
    const next = !isDark;
    window.localStorage.setItem('molino-theme', next ? 'dark' : 'light');
    window.dispatchEvent(new Event('molino-theme-change'));
  };

  // Auth token kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo>(initialAuthStatus);
  const [token, setToken] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>('brand');
  const [config, setConfig] = useState<SiteConfig>(initialStorefront.config);
  const [products, setProducts] = useState<Product[]>(initialStorefront.products);
  const [dataSource, setDataSource] = useState(initialStorefront.source);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Product editor drawer state
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductDrawerOpen, setIsProductDrawerOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Supabase SQL & Seed controls
  const [copiedSql, setCopiedSql] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Admin password change
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const updateConfig = (updater: (prev: SiteConfig) => SiteConfig) => {
    setConfig((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const refreshStorefront = async () => {
    const res = await fetch('/api/storefront', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as StorefrontPayload;
      setConfig(data.config);
      setProducts(data.products);
      setDataSource(data.source);
      setAuthStatus((prev) => ({
        ...prev,
        supabaseConnected: data.supabaseConfigured,
        tablesReady: data.tablesReady,
      }));
      setHasUnsavedChanges(false);
    }
  };

  const handleAuthenticated = async (newToken: string) => {
    setToken(newToken);
    setAuthStatus((prev) => ({ ...prev, configured: true }));
    await refreshStorefront();
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/auth', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }
    setToken(null);
  };

  const handleSaveSettings = async () => {
    if (!token) return;
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(config),
      });

      const data = (await res.json().catch(() => ({}))) as {
        config?: SiteConfig;
        source?: 'supabase' | 'memory-preview';
        error?: string;
      };

      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) {
        showToast('error', data.error || 'خطا در ذخیره‌سازی تنظیمات.');
        return;
      }

      if (data.config) setConfig(data.config);
      if (data.source) setDataSource(data.source);
      setHasUnsavedChanges(false);
      showToast(
        'success',
        data.source === 'supabase'
          ? 'تغییرات با موفقیت در Supabase ذخیره شد.'
          : 'تغییرات در حالت پیش‌نمایش موقت ذخیره شد.'
      );
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveProduct = async (
    payload: Omit<Product, 'id'> & { id?: number }
  ) => {
    if (!token) return;
    setSavingProduct(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        product?: Product;
        source?: 'supabase' | 'memory-preview';
        error?: string;
      };

      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok || !data.product) {
        showToast('error', data.error || 'خطا در ذخیره محصول.');
        return;
      }

      const saved = data.product;
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [...prev, saved];
      });
      if (data.source) setDataSource(data.source);
      setIsProductDrawerOpen(false);
      setEditingProduct(null);
      showToast('success', 'اطلاعات محصول با موفقیت ذخیره شد.');
    } catch {
      showToast('error', 'خطا در ثبت محصول.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDuplicateProduct = async (prod: Product) => {
    await handleSaveProduct({
      ...prod,
      id: undefined,
      title: `${prod.title} (کپی)`,
      sku: `${prod.sku}-COPY`,
    });
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/products?id=${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = (await res.json().catch(() => ({}))) as {
        source?: 'supabase' | 'memory-preview';
        error?: string;
      };

      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) {
        showToast('error', data.error || 'خطا در حذف محصول.');
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setConfirmDeleteId(null);
      if (data.source) setDataSource(data.source);
      showToast('success', 'محصول با موفقیت حذف شد.');
    } catch {
      showToast('error', 'خطا در حذف محصول.');
    }
  };

  const handleSeedDatabase = async () => {
    if (!token) return;
    setSeeding(true);
    try {
      const res = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) {
        showToast('error', data.error || 'خطا در بازنشانی داده‌ها.');
        return;
      }

      await refreshStorefront();
      setConfirmSeed(false);
      showToast('success', 'تمامی داده‌های پیش‌فرض با موفقیت بازنشانی و ثبت شدند.');
    } catch {
      showToast('error', 'خطا در بازنشانی داده‌ها.');
    } finally {
      setSeeding(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setChangingPass(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'change-password',
          currentPassword: currPass,
          newPassword: newPass,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        showToast('error', data.error || 'تغییر رمز ناموفق بود.');
        return;
      }

      setCurrPass('');
      setNewPass('');
      showToast('success', 'رمز عبور پنل مدیریت با موفقیت به‌روزرسانی شد.');
    } catch {
      showToast('error', 'خطا در ارتباط با سرور.');
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      showToast('error', 'فرمت لوگو باید PNG، JPG، WEBP یا GIF باشد.');
      return;
    }
    if (file.size > 600 * 1024) {
      showToast('error', 'حجم تصویر لوگو باید کمتر از ۶۰۰ کیلوبایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateConfig((prev) => ({
          ...prev,
          brand: {
            ...prev.brand,
            logoUrl: reader.result as string,
            logoMode:
              prev.brand.logoMode === 'wordmark' ? 'both' : prev.brand.logoMode,
          },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        productCatFilter === 'all' || p.categorySlug === productCatFilter;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, productSearch, productCatFilter]);

  if (!token) {
    return (
      <AdminAuthGate
        status={authStatus}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col md:flex-row">
      {/* Desktop & Tablet Sidebar Navigation */}
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 bg-[var(--surface)] border-l border-[var(--hairline)] flex-col justify-between p-4 sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-2 pt-1 pb-4 border-b border-[var(--hairline)]">
            <div className="text-lg font-extrabold font-mono-tech text-[var(--ink)]">
              {config.brand.wordmark || 'molino'}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] mt-1">
              پنل مدیریت محتوا و کاتالوگ
            </p>
          </div>

          <nav aria-label="بخش‌های پنل مدیریت" className="space-y-1">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full min-h-[44px] px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[var(--hairline)]">
          <Link
            href="/"
            className="w-full min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)]/60 hover:bg-[var(--pedestal)] flex items-center justify-between text-xs font-semibold text-[var(--ink)] transition-colors"
          >
            <span>مشاهده فروشگاه</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={handleLogout}
            className="w-full min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] hover:bg-[var(--pedestal)] flex items-center justify-between text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <span>خروج از پنل</span>
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="sticky top-0 z-30 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--hairline)]">
          <div className="px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-bold truncate">
                {ADMIN_TABS.find((t) => t.id === activeTab)?.label}
              </span>
              <span className="hidden sm:inline text-[var(--hairline)]">/</span>
              <span className="hidden sm:inline text-[11px] text-[var(--ink-muted)] truncate">
                {dataSource === 'supabase'
                  ? 'متصل به Supabase'
                  : 'پیش‌نمایش موقت (بدون Supabase)'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={handleToggleTheme}
                aria-label={isDark ? 'حالت روشن' : 'حالت تاریک'}
                className="min-w-[42px] min-h-[42px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <Link
                href="/"
                className="md:hidden min-h-[40px] px-3 rounded-lg border border-[var(--hairline)] inline-flex items-center gap-1.5 text-xs font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فروشگاه</span>
              </Link>

              <button
                onClick={handleLogout}
                aria-label="خروج از پنل"
                title="خروج از پنل"
                className="md:hidden min-w-[40px] min-h-[40px] rounded-lg border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>

              {activeTab !== 'products' && (
                <button
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className={`min-h-[42px] px-4 rounded-lg inline-flex items-center gap-2 text-xs font-bold transition-opacity cursor-pointer whitespace-nowrap ${
                    hasUnsavedChanges
                      ? 'bg-[var(--accent)] text-white hover:opacity-90'
                      : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingSettings
                      ? 'در حال ذخیره...'
                      : hasUnsavedChanges
                      ? 'ذخیره تغییرات*'
                      : 'ذخیره تنظیمات'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Horizontal Section Scroller */}
          <div className="md:hidden flex items-center gap-1.5 px-4 pb-2.5 overflow-x-auto no-scrollbar">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] px-3 rounded-lg flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold'
                      : 'bg-[var(--pedestal)] text-[var(--ink-muted)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Feedback Banner */}
        {notice && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              role="status"
              className={`p-3.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
                notice.type === 'success'
                  ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              <span>{notice.text}</span>
              <button
                onClick={() => setNotice(null)}
                className="text-xs underline cursor-pointer shrink-0"
              >
                بستن
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* TAB 1: BRAND, LOGO & ANNOUNCEMENT */}
          {activeTab === 'brand' && (
            <div className="space-y-6">
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--hairline)]">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">هویت برند و لوگو</h2>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      نام سایت، نشان متنی هدر و لوگوی تصویری فروشگاه را ویرایش کنید
                    </p>
                  </div>

                  {/* Live Brand Preview */}
                  <div className="px-4 py-2.5 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] inline-flex items-center gap-2.5 self-start">
                    {config.brand.logoUrl &&
                      (config.brand.logoMode === 'image' ||
                        config.brand.logoMode === 'both') && (
                        <img
                          src={config.brand.logoUrl}
                          alt={config.brand.logoAlt}
                          referrerPolicy="no-referrer"
                          className="h-7 w-auto max-w-[100px] object-contain"
                        />
                      )}
                    {(config.brand.logoMode !== 'image' ||
                      !config.brand.logoUrl) && (
                      <span className="text-lg font-extrabold font-mono-tech">
                        {config.brand.wordmark || 'molino'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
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
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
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
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm font-mono-tech outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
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
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs sm:text-sm outline-hidden cursor-pointer"
                    >
                      <option value="wordmark">فقط نام برند متنی</option>
                      <option value="image">فقط لوگوی تصویری</option>
                      <option value="both">تصویر لوگو + نام برند</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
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
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm tabular-nums text-left outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <label className="block text-xs font-medium text-[var(--ink-muted)]">
                      لینک تصویر لوگو (URL یا آپلود مستقیم)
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
                        placeholder="https://example.com/logo.png"
                        className="flex-1 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs text-left outline-hidden focus:border-[var(--ink)]"
                      />
                      <label className="min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود لوگو</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleLogoFileUpload}
                          className="sr-only"
                        />
                      </label>
                      {config.brand.logoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig((prev) => ({
                              ...prev,
                              brand: {
                                ...prev.brand,
                                logoUrl: '',
                                logoMode: 'wordmark',
                              },
                            }))
                          }
                          className="min-h-[44px] px-3 rounded-lg border border-[var(--hairline)] text-xs text-red-600 dark:text-red-400 cursor-pointer"
                        >
                          حذف لوگو
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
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
                      placeholder="لوگو فروشگاه رنگ مولینو"
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      عنوان تب مرورگر (SEO Title)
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
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      توضیحات متای موتور جستجو
                    </label>
                    <input
                      type="text"
                      value={config.brand.metaDescription}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          brand: {
                            ...prev.brand,
                            metaDescription: e.target.value,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden focus:border-[var(--ink)]"
                    />
                  </div>
                </div>
              </div>

              {/* Top Announcement Strip */}
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">نوار اعلان بالای صفحه</h2>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      متن اطلاع‌رسانی ارسال رایگان و نمایش اطلاعات تماس در بالای سایت
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((prev) => ({
                        ...prev,
                        announcement: {
                          ...prev.announcement,
                          enabled: !prev.announcement.enabled,
                        },
                      }))
                    }
                    className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      config.announcement.enabled
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                        : 'bg-[var(--pedestal)] text-[var(--ink-muted)] border-[var(--hairline)]'
                    }`}
                  >
                    {config.announcement.enabled ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      متن ابتدایی اعلان
                    </label>
                    <input
                      type="text"
                      value={config.announcement.text}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            text: e.target.value,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      بخش برجسته (مثلاً مبلغ)
                    </label>
                    <input
                      type="text"
                      value={config.announcement.highlightText}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            highlightText: e.target.value,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                      متن انتهایی
                    </label>
                    <input
                      type="text"
                      value={config.announcement.suffixText}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            suffixText: e.target.value,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--hairline)] text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer min-h-[38px]">
                    <input
                      type="checkbox"
                      checked={config.announcement.showPhone}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            showPhone: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--accent)]"
                    />
                    <span>نمایش شماره تماس در نوار بالا</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer min-h-[38px]">
                    <input
                      type="checkbox"
                      checked={config.announcement.showAccountLink}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          announcement: {
                            ...prev.announcement,
                            showAccountLink: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--accent)]"
                    />
                    <span>نمایش دکمه حساب کاربری در نوار بالا</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HEROES & BANNERS */}
          {activeTab === 'heroes' && (
            <div className="space-y-6">
              {/* Classic Slides */}
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">اسلایدر اصلی (دموی کلاسیک)</h2>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      متون، دکمه‌ها و تصاویر اسلایدهای ویترین اصلی صفحه نخست
                    </p>
                  </div>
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
                              subtitle: 'توضیح کوتاه اسلاید فروشگاه رنگ...',
                              cta: 'مشاهده محصولات',
                              image: STUDIO_MEDIA.heroArchitectural,
                            },
                          ],
                        },
                      }))
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن اسلاید</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {config.heroes.classicSlides.map((slide, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold tabular-nums">
                          اسلاید {idx + 1}
                        </span>
                        {config.heroes.classicSlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({
                                ...prev,
                                heroes: {
                                  ...prev.heroes,
                                  classicSlides: prev.heroes.classicSlides.filter(
                                    (_, i) => i !== idx
                                  ),
                                },
                              }))
                            }
                            className="text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                          >
                            حذف اسلاید
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={slide.kicker}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              heroes: {
                                ...prev.heroes,
                                classicSlides: prev.heroes.classicSlides.map(
                                  (s, i) =>
                                    i === idx ? { ...s, kicker: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          placeholder="عنوان فرعی (Kicker)"
                          className="min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                        />
                        <input
                          type="text"
                          value={slide.cta}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              heroes: {
                                ...prev.heroes,
                                classicSlides: prev.heroes.classicSlides.map(
                                  (s, i) =>
                                    i === idx ? { ...s, cta: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          placeholder="متن دکمه CTA"
                          className="min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                        />
                        <input
                          type="text"
                          value={slide.title}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              heroes: {
                                ...prev.heroes,
                                classicSlides: prev.heroes.classicSlides.map(
                                  (s, i) =>
                                    i === idx ? { ...s, title: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          placeholder="تیتر اصلی اسلاید"
                          className="sm:col-span-2 min-h-[42px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs font-semibold outline-hidden"
                        />
                        <textarea
                          rows={2}
                          value={slide.subtitle}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              heroes: {
                                ...prev.heroes,
                                classicSlides: prev.heroes.classicSlides.map(
                                  (s, i) =>
                                    i === idx ? { ...s, subtitle: e.target.value } : s
                                ),
                              },
                            }))
                          }
                          placeholder="توضیح اسلاید"
                          className="sm:col-span-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-3 text-xs outline-hidden"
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
                                  classicSlides: prev.heroes.classicSlides.map(
                                    (s, i) =>
                                      i === idx ? { ...s, image: e.target.value } : s
                                  ),
                                },
                              }))
                            }
                            placeholder="URL تصویر اسلاید"
                            className="flex-1 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs text-left outline-hidden"
                          />
                          <select
                            value=""
                            onChange={(e) => {
                              if (!e.target.value) return;
                              updateConfig((prev) => ({
                                ...prev,
                                heroes: {
                                  ...prev.heroes,
                                  classicSlides: prev.heroes.classicSlides.map(
                                    (s, i) =>
                                      i === idx ? { ...s, image: e.target.value } : s
                                  ),
                                },
                              }));
                            }}
                            className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
                          >
                            <option value="">انتخاب از تصاویر استودیو...</option>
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
              </div>

              {/* Bento 3-Card Showcase + Featured Product */}
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-sm sm:text-base font-bold pb-3 border-b border-[var(--hairline)]">
                  کارت‌های بنتو و محصول شاخص (دموهای ۲ تا ۵)
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {config.heroes.bentoItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2.5"
                    >
                      <div className="text-xs font-bold">کارت بنتو {idx + 1}</div>
                      <input
                        type="text"
                        value={item.title}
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
                        placeholder="عنوان کارت"
                        className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                      <input
                        type="text"
                        value={item.subtitle}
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
                        placeholder="زیرعنوان"
                        className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                      <input
                        type="text"
                        value={item.tag}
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
                        placeholder="متن لینک پایین کارت"
                        className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                      <select
                        value={item.catId}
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
                        className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden cursor-pointer"
                      >
                        {config.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            لینک دسته: {cat.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        dir="ltr"
                        value={item.image}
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
                        placeholder="URL تصویر کارت"
                        className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs text-left outline-hidden"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              bentoItems: prev.heroes.bentoItems.map((b, i) =>
                                i === idx ? { ...b, image: e.target.value } : b
                              ),
                            },
                          }));
                        }}
                        className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden cursor-pointer"
                      >
                        <option value="">انتخاب تصویر آماده...</option>
                        {HERO_IMAGE_PRESETS.map((p) => (
                          <option key={p.label} value={p.url}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                {/* Modern & Decorative Hero Copy */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3">
                  <div className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-3">
                    <div className="text-xs font-bold">بنر معماری مدرن (دمو ۳)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={config.heroes.modernHero.kicker}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              modernHero: {
                                ...prev.heroes.modernHero,
                                kicker: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="عنوان فرعی (Kicker)"
                        className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                      <input
                        type="text"
                        value={config.heroes.modernHero.ctaText}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              modernHero: {
                                ...prev.heroes.modernHero,
                                ctaText: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="متن دکمه CTA"
                        className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                    </div>
                    <input
                      type="text"
                      value={config.heroes.modernHero.title}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            modernHero: {
                              ...prev.heroes.modernHero,
                              title: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="تیتر بنر مدرن"
                      className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                    />
                    <textarea
                      rows={2}
                      value={config.heroes.modernHero.subtitle}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            modernHero: {
                              ...prev.heroes.modernHero,
                              subtitle: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="توضیحات بنر مدرن"
                      className="w-full bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-2.5 text-xs outline-hidden"
                    />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={config.heroes.modernHero.image}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              modernHero: {
                                ...prev.heroes.modernHero,
                                image: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="URL تصویر پس‌زمینه"
                        className="flex-1 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs text-left outline-hidden"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              modernHero: {
                                ...prev.heroes.modernHero,
                                image: e.target.value,
                              },
                            },
                          }));
                        }}
                        className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden cursor-pointer"
                      >
                        <option value="">تصویر استودیو...</option>
                        {HERO_IMAGE_PRESETS.map((p) => (
                          <option key={p.label} value={p.url}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pt-2 border-t border-[var(--hairline)] space-y-2">
                      <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                        ۴ کارت دسته‌بندی سریع زیر بنر مدرن
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {config.heroes.modernHero.quickCategories.map((qc, qIdx) => (
                          <div
                            key={qIdx}
                            className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)] space-y-1.5"
                          >
                            <input
                              type="text"
                              value={qc.title}
                              onChange={(e) =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  heroes: {
                                    ...prev.heroes,
                                    modernHero: {
                                      ...prev.heroes.modernHero,
                                      quickCategories:
                                        prev.heroes.modernHero.quickCategories.map(
                                          (item, i) =>
                                            i === qIdx
                                              ? { ...item, title: e.target.value }
                                              : item
                                        ),
                                    },
                                  },
                                }))
                              }
                              placeholder="عنوان کارت"
                              className="w-full min-h-[36px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded px-2 text-xs outline-hidden"
                            />
                            <select
                              value={qc.catId}
                              onChange={(e) =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  heroes: {
                                    ...prev.heroes,
                                    modernHero: {
                                      ...prev.heroes.modernHero,
                                      quickCategories:
                                        prev.heroes.modernHero.quickCategories.map(
                                          (item, i) =>
                                            i === qIdx
                                              ? { ...item, catId: e.target.value }
                                              : item
                                        ),
                                    },
                                  },
                                }))
                              }
                              className="w-full min-h-[34px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded px-2 text-[11px] outline-hidden cursor-pointer"
                            >
                              {config.categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              dir="ltr"
                              value={qc.image}
                              onChange={(e) =>
                                updateConfig((prev) => ({
                                  ...prev,
                                  heroes: {
                                    ...prev.heroes,
                                    modernHero: {
                                      ...prev.heroes.modernHero,
                                      quickCategories:
                                        prev.heroes.modernHero.quickCategories.map(
                                          (item, i) =>
                                            i === qIdx
                                              ? { ...item, image: e.target.value }
                                              : item
                                        ),
                                    },
                                  },
                                }))
                              }
                              placeholder="URL تصویر کارت"
                              className="w-full min-h-[34px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded px-2 text-[11px] text-left outline-hidden"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-3">
                    <div className="text-xs font-bold">بنر دکوراتیو داخلی (دمو ۴) و محصول شاخص (دمو ۵)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={config.heroes.decorativeHero.kicker}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              decorativeHero: {
                                ...prev.heroes.decorativeHero,
                                kicker: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="عنوان فرعی (Kicker)"
                        className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                      <input
                        type="text"
                        value={config.heroes.decorativeHero.ctaText}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              decorativeHero: {
                                ...prev.heroes.decorativeHero,
                                ctaText: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="متن دکمه CTA"
                        className="min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                    </div>
                    <input
                      type="text"
                      value={config.heroes.decorativeHero.title}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            decorativeHero: {
                              ...prev.heroes.decorativeHero,
                              title: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="تیتر بنر دکوراتیو"
                      className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                    />
                    <textarea
                      rows={2}
                      value={config.heroes.decorativeHero.subtitle}
                      onChange={(e) =>
                        updateConfig((prev) => ({
                          ...prev,
                          heroes: {
                            ...prev.heroes,
                            decorativeHero: {
                              ...prev.heroes.decorativeHero,
                              subtitle: e.target.value,
                            },
                          },
                        }))
                      }
                      placeholder="توضیحات بنر دکوراتیو"
                      className="w-full bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-2.5 text-xs outline-hidden"
                    />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={config.heroes.decorativeHero.image}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              decorativeHero: {
                                ...prev.heroes.decorativeHero,
                                image: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="URL تصویر بنر دکوراتیو"
                        className="flex-1 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs text-left outline-hidden"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          updateConfig((prev) => ({
                            ...prev,
                            heroes: {
                              ...prev.heroes,
                              decorativeHero: {
                                ...prev.heroes.decorativeHero,
                                image: e.target.value,
                              },
                            },
                          }));
                        }}
                        className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden cursor-pointer"
                      >
                        <option value="">تصویر استودیو...</option>
                        {HERO_IMAGE_PRESETS.map((p) => (
                          <option key={p.label} value={p.url}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="pt-2 border-t border-[var(--hairline)]">
                      <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                        محصول انتخاب‌شده در دموی تک‌محصول (دمو ۵)
                      </label>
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
                        className="w-full min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} ({p.sku})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRODUCTS MANAGEMENT */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1 flex items-center gap-2 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[44px]">
                    <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="جستجو در نام محصول یا SKU..."
                      className="w-full bg-transparent text-xs outline-hidden"
                    />
                  </div>

                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
                  >
                    {config.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setIsProductDrawerOpen(true);
                  }}
                  className="min-h-[44px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن محصول جدید</span>
                </button>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold">محصولی یافت نشد.</p>
                  <button
                    onClick={() => {
                      setProductSearch('');
                      setProductCatFilter('all');
                    }}
                    className="text-xs text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                  >
                    نمایش همه محصولات
                  </button>
                </div>
              ) : (
                <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--hairline)] bg-[var(--pedestal)]/60 text-[var(--ink-muted)]">
                          <th className="py-3 px-4 font-semibold">محصول</th>
                          <th className="py-3 px-3 font-semibold hidden sm:table-cell">SKU</th>
                          <th className="py-3 px-3 font-semibold hidden md:table-cell">دسته‌بندی</th>
                          <th className="py-3 px-3 font-semibold">قیمت</th>
                          <th className="py-3 px-3 font-semibold hidden lg:table-cell">وضعیت</th>
                          <th className="py-3 px-4 font-semibold text-left">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--hairline)]">
                        {filteredProducts.map((product) => (
                          <tr
                            key={product.id}
                            className="hover:bg-[var(--pedestal)]/40 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] overflow-hidden shrink-0 flex items-center justify-center">
                                  {product.image ? (
                                    <img
                                      src={product.image}
                                      alt={product.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span
                                      className="w-5 h-5 rounded-full border border-black/15"
                                      style={{
                                        backgroundColor:
                                          product.colors[0]?.hex || '#849178',
                                      }}
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-[var(--ink)] line-clamp-1">
                                    {product.title}
                                  </div>
                                  <div className="text-[11px] text-[var(--ink-muted)] sm:hidden font-mono-tech">
                                    {product.sku}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td
                              className="py-3 px-3 font-mono-tech text-[var(--ink-muted)] hidden sm:table-cell whitespace-nowrap"
                              dir="ltr"
                            >
                              {product.sku}
                            </td>
                            <td className="py-3 px-3 text-[var(--ink-muted)] hidden md:table-cell whitespace-nowrap">
                              {product.category}
                            </td>
                            <td className="py-3 px-3 font-bold tabular-nums whitespace-nowrap">
                              {product.price.toLocaleString('fa-IR')}{' '}
                              <span className="font-normal text-[var(--ink-muted)]">
                                تومان
                              </span>
                            </td>
                            <td className="py-3 px-3 hidden lg:table-cell whitespace-nowrap">
                              <span
                                className={
                                  product.inStock
                                    ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                                    : 'text-red-600 dark:text-red-400 font-medium'
                                }
                              >
                                {product.inStock ? 'موجود در انبار' : 'ناموجود'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setIsProductDrawerOpen(true);
                                  }}
                                  aria-label={`ویرایش ${product.title}`}
                                  title="ویرایش"
                                  className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => handleDuplicateProduct(product)}
                                  aria-label={`کپی ${product.title}`}
                                  title="تکثیر محصول"
                                  className="min-w-[38px] min-h-[38px] rounded-lg hidden sm:flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                                >
                                  <Copy className="w-4 h-4" />
                                </button>

                                {confirmDeleteId === product.id ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleDeleteProduct(product.id)}
                                      className="px-2.5 min-h-[34px] rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                      حذف قطعی
                                    </button>
                                    <button
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 min-h-[34px] rounded border border-[var(--hairline)] text-[11px] cursor-pointer"
                                    >
                                      لغو
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setConfirmDeleteId(product.id)}
                                    aria-label={`حذف ${product.title}`}
                                    title="حذف"
                                    className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-[var(--pedestal)] cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CATEGORIES & RAL STUDIO */}
          {activeTab === 'catalog-ral' && (
            <div className="space-y-6">
              {/* Categories Editor */}
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">دسته‌بندی‌های فروشگاه</h2>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      ویرایش عنوان و شناسه گروه‌های رنگی منو و فیلتر کاتالوگ
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((prev) => ({
                        ...prev,
                        categories: [
                          ...prev.categories,
                          {
                            id: `cat-${Date.now().toString().slice(-4)}`,
                            name: 'دسته جدید',
                            count: 0,
                          },
                        ],
                      }))
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>دسته جدید</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {config.categories.map((cat, idx) => (
                    <div
                      key={`${cat.id}-${idx}`}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-lg bg-[var(--pedestal)]/70 border border-[var(--hairline)]"
                    >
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
                        className="flex-1 min-w-[160px] min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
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
                        className="w-40 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs font-mono-tech text-left disabled:opacity-60 outline-hidden"
                      />
                      <input
                        type="number"
                        min="0"
                        dir="ltr"
                        value={cat.count}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            categories: prev.categories.map((c, i) =>
                              i === idx
                                ? { ...c, count: Number(e.target.value) || 0 }
                                : c
                            ),
                          }))
                        }
                        className="w-20 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs tabular-nums text-left outline-hidden"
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
                        aria-label="حذف دسته‌بندی"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-500 disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* RAL Palette Swatches */}
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">شیدهای کالیته RAL</h2>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      شیدهای فعال در استودیو شبیه‌سازی نور و کالیته سریع
                    </p>
                  </div>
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
                    className="min-h-[38px] px-3 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن فام RAL</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {config.ralPalettes.map((sw, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={sw.hex}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, hex: e.target.value } : item
                              ),
                            }))
                          }
                          className="w-10 h-10 rounded border border-[var(--hairline)] bg-transparent cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={sw.name}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              ),
                            }))
                          }
                          className="flex-1 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs font-semibold outline-hidden"
                        />
                        {config.ralPalettes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({
                                ...prev,
                                ralPalettes: prev.ralPalettes.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={sw.ral}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, ral: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="RAL"
                          className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2 text-xs font-mono-tech text-left outline-hidden"
                        />
                        <input
                          type="text"
                          value={sw.finish}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, finish: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="فینیش"
                          className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2 text-xs outline-hidden"
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          dir="ltr"
                          value={sw.lrv}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx
                                  ? { ...item, lrv: Number(e.target.value) || 0 }
                                  : item
                              ),
                            }))
                          }
                          placeholder="LRV%"
                          className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2 text-xs tabular-nums text-left outline-hidden"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={sw.category}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, category: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="سبک (مدرن، گرم...)"
                          className="min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2 text-xs outline-hidden"
                        />
                        <input
                          type="text"
                          value={sw.notes}
                          onChange={(e) =>
                            updateConfig((prev) => ({
                              ...prev,
                              ralPalettes: prev.ralPalettes.map((item, i) =>
                                i === idx ? { ...item, notes: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="کاربرد و یادداشت طراح..."
                          className="sm:col-span-2 min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: FOOTER & TRUST PILLARS */}
          {activeTab === 'footer' && (
            <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-6">
              <h2 className="text-sm sm:text-base font-bold pb-3 border-b border-[var(--hairline)]">
                اطلاعات پاورقی، نشانی و ستون‌های اعتماد
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    متن معرفی برند در پاورقی
                  </label>
                  <textarea
                    rows={2}
                    value={config.footer.aboutText}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: { ...prev.footer, aboutText: e.target.value },
                      }))
                    }
                    className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 text-xs outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    نشانی فروشگاه
                  </label>
                  <input
                    type="text"
                    value={config.footer.address}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: { ...prev.footer, address: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    شماره تماس پاورقی
                  </label>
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
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs tabular-nums text-left outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    عنوان خبرنامه
                  </label>
                  <input
                    type="text"
                    value={config.footer.newsletterTitle}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: {
                          ...prev.footer,
                          newsletterTitle: e.target.value,
                        },
                      }))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    متن کپی‌رایت
                  </label>
                  <input
                    type="text"
                    value={config.footer.copyrightText}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: { ...prev.footer, copyrightText: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                    توضیحات خبرنامه در پاورقی
                  </label>
                  <input
                    type="text"
                    value={config.footer.newsletterDesc}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        footer: {
                          ...prev.footer,
                          newsletterDesc: e.target.value,
                        },
                      }))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
                <h3 className="text-xs font-bold">۴ ستون خدمات و اعتماد بالای پاورقی</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {config.footer.servicePillars.map((pillar, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[var(--pedestal)]/60 border border-[var(--hairline)] space-y-2"
                    >
                      <input
                        type="text"
                        value={pillar.title}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              servicePillars: prev.footer.servicePillars.map(
                                (sp, i) =>
                                  i === idx ? { ...sp, title: e.target.value } : sp
                              ),
                            },
                          }))
                        }
                        className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs font-semibold outline-hidden"
                      />
                      <input
                        type="text"
                        value={pillar.desc}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              servicePillars: prev.footer.servicePillars.map(
                                (sp, i) =>
                                  i === idx ? { ...sp, desc: e.target.value } : sp
                              ),
                            },
                          }))
                        }
                        className="w-full min-h-[38px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SUPABASE, VERCEL & SECURITY */}
          {activeTab === 'supabase' && (
            <div className="space-y-6">
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-sm sm:text-base font-bold pb-3 border-b border-[var(--hairline)]">
                  اتصال Supabase و راهنمای استقرار روی GitHub / Vercel
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                  <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] space-y-1">
                    <div className="text-[var(--ink-muted)]">کلیدهای محیطی Supabase</div>
                    <div className="font-bold">
                      {authStatus.supabaseConnected ? 'تنظیم شده' : 'هنوز تنظیم نشده'}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] space-y-1">
                    <div className="text-[var(--ink-muted)]">وضعیت جداول Postgres</div>
                    <div className="font-bold">
                      {authStatus.tablesReady ? 'آماده و فعال' : 'در انتظار اجرای SQL'}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] space-y-1">
                    <div className="text-[var(--ink-muted)]">منبع فعلی داده‌ها</div>
                    <div className="font-bold">
                      {dataSource === 'supabase'
                        ? 'Supabase PostgreSQL'
                        : dataSource === 'memory-preview'
                        ? 'حافظه موقت پیش‌نمایش'
                        : 'مقادیر پیش‌فرض قالب'}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[var(--ink-muted)] leading-relaxed">
                  <p>
                    <strong className="text-[var(--ink)]">مرحله ۱:</strong> یک پروژه در Supabase بسازید و اسکریپت SQL زیر را در بخش <code dir="ltr">SQL Editor</code> اجرا کنید.
                  </p>
                  <p>
                    <strong className="text-[var(--ink)]">مرحله ۲:</strong> هنگام استقرار روی Vercel، متغیرهای{' '}
                    <code dir="ltr" className="text-[var(--ink)] font-mono-tech">
                      SUPABASE_URL
                    </code>{' '}
                    و{' '}
                    <code dir="ltr" className="text-[var(--ink)] font-mono-tech">
                      SUPABASE_SERVICE_ROLE_KEY
                    </code>{' '}
                    را در تنظیمات Environment Variables وارد کنید.
                  </p>
                </div>

                {/* Copyable SQL Block */}
                <div className="rounded-xl border border-[var(--hairline)] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[var(--pedestal)] border-b border-[var(--hairline)] flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tech font-semibold" dir="ltr">
                      supabase/schema.sql
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                        setCopiedSql(true);
                        setTimeout(() => setCopiedSql(false), 1800);
                      }}
                      className="min-h-[34px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--hairline)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    >
                      {copiedSql ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی اسکریپت SQL</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre
                    dir="ltr"
                    className="p-4 bg-[#0d0d0f] text-gray-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-64"
                  >
                    {SUPABASE_SCHEMA_SQL}
                  </pre>
                </div>

                {/* Seed / Reset Action */}
                <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold">بارگذاری داده‌های اولیه در Supabase</h3>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      تمام محصولات و تنظیمات پیش‌فرض مولینو را در جداول ثبت یا بازنشانی می‌کند.
                    </p>
                  </div>

                  {confirmSeed ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedDatabase}
                        className="min-h-[42px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold cursor-pointer"
                      >
                        {seeding ? 'در حال ثبت...' : 'تایید بازنشانی کامل'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmSeed(false)}
                        className="min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] text-xs cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSeed(true)}
                      className="min-h-[42px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ثبت / بازنشانی داده‌های پیش‌فرض</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Password Management */}
              {!authStatus.envLocked && (
                <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-[var(--hairline)]">
                    <KeyRound className="w-4 h-4 text-[var(--accent)]" />
                    <h2 className="text-sm sm:text-base font-bold">تغییر رمز عبور پنل مدیریت</h2>
                  </div>

                  <form
                    onSubmit={handleChangePassword}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                        رمز عبور فعلی
                      </label>
                      <input
                        type="password"
                        required
                        dir="ltr"
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs text-left outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                        رمز عبور جدید (حداقل ۶ کاراکتر)
                      </label>
                      <input
                        type="password"
                        required
                        dir="ltr"
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs text-left outline-hidden"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={changingPass}
                      className="min-h-[44px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold hover:opacity-90 cursor-pointer"
                    >
                      {changingPass ? 'در حال ثبت...' : 'به‌روزرسانی رمز عبور'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Product Create / Edit Drawer */}
      <AdminProductDrawer
        key={editingProduct ? `edit-${editingProduct.id}` : 'new-product'}
        isOpen={isProductDrawerOpen}
        initialProduct={editingProduct}
        categories={config.categories || DEFAULT_SITE_CONFIG.categories}
        saving={savingProduct}
        onClose={() => {
          setIsProductDrawerOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />
    </div>
  );
};
