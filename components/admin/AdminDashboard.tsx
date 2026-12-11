'use client';

import React, { useState, useMemo, useEffect, useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  FileText,
  Image as ImageIcon,
  Tag,
  Globe,
  BarChart3,
  Settings,
  MessageSquare,
  Shield,
  Server,
  Database,
  Save,
  LogOut,
  ExternalLink,
  Sun,
  Moon,
  Search,
  Bell,
  Menu,
  X,
  Plus,
  Languages,
} from 'lucide-react';
import type { Product, SiteConfig, StorefrontPayload } from '@/types/cms';
import type {
  AdminPermissionKey,
  AdminRoleKey,
  CronJobRecord,
  EnterpriseWorkspacePayload,
  SystemHealthSnapshot,
  SystemLogRecord,
} from '@/types/admin';
import { DEFAULT_SITE_CONFIG } from '@/data/defaultConfig';
import { AdminAuthGate, type AuthStatusInfo } from './AdminAuthGate';
import { AdminProductDrawer } from './AdminProductDrawer';
import { AdminCommandModal } from './AdminCommandModal';
import {
  ADMIN_NAV_ITEMS,
  ROLE_LABELS,
  type AdminLang,
  type AdminModuleId,
} from './adminI18n';
import { DashboardView } from './views/DashboardView';
import { ProductsView } from './views/ProductsView';
import { OrdersView } from './views/OrdersView';
import { CustomersView } from './views/CustomersView';
import { ReportsAnalyticsView } from './views/ReportsAnalyticsView';
import { ContentCmsView } from './views/ContentCmsView';
import { MediaLibraryView } from './views/MediaLibraryView';
import { MarketingDiscountsView } from './views/MarketingDiscountsView';
import { SeoManagerView } from './views/SeoManagerView';
import { StoreSettingsView } from './views/StoreSettingsView';
import { SupportReviewsView } from './views/SupportReviewsView';
import { SecurityAccessView } from './views/SecurityAccessView';
import { SystemToolsView } from './views/SystemToolsView';
import { BackupRestoreView } from './views/BackupRestoreView';

const NAV_ICONS: Record<AdminModuleId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  products: Package,
  orders: ShoppingBag,
  customers: Users,
  content: FileText,
  media: ImageIcon,
  marketing: Tag,
  seo: Globe,
  reports: BarChart3,
  settings: Settings,
  support: MessageSquare,
  security: Shield,
  system: Server,
  backups: Database,
};

interface ActiveAdminUser {
  id: number;
  username: string;
  displayName: string;
  role: AdminRoleKey;
  permissions: AdminPermissionKey[];
  twoFactorEnabled: boolean;
}

const subscribeTheme = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('molino-theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('molino-theme-change', callback);
  };
};

const getThemeSnapshot = () => window.localStorage.getItem('molino-theme') === 'dark';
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

  // Auth token held strictly in React state
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo>(initialAuthStatus);
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ActiveAdminUser | null>(null);

  const [lang, setLang] = useState<AdminLang>('fa');
  const [activeTab, setActiveTab] = useState<AdminModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const [config, setConfig] = useState<SiteConfig>(initialStorefront.config);
  const [products, setProducts] = useState<Product[]>(initialStorefront.products);
  const [dataSource, setDataSource] = useState<string>(initialStorefront.source);
  const [workspace, setWorkspace] = useState<EnterpriseWorkspacePayload | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealthSnapshot | null>(null);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Product drawer
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductDrawerOpen, setIsProductDrawerOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadWorkspace = useCallback(async (authToken: string) => {
    const res = await fetch('/api/admin/workspace', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    if (!res.ok) return;

    const data = (await res.json()) as {
      storefront: StorefrontPayload;
      workspace: EnterpriseWorkspacePayload;
      systemHealth: SystemHealthSnapshot | null;
      user: ActiveAdminUser;
    };

    setConfig(data.storefront.config);
    setProducts(data.storefront.products);
    setDataSource(data.storefront.source);
    setWorkspace(data.workspace);
    setSystemHealth(data.systemHealth);
    setCurrentUser(data.user);
    setAuthStatus((prev) => ({
      ...prev,
      supabaseConnected: data.storefront.supabaseConfigured,
      tablesReady: data.storefront.tablesReady,
      twoFactorEnabled: data.user?.twoFactorEnabled,
    }));
    setHasUnsavedChanges(false);
  }, []);

  const handleReloadWorkspace = useCallback(async () => {
    if (!token) return;
    await loadWorkspace(token);
  }, [token, loadWorkspace]);

  const handleAuthenticated = async (newToken: string) => {
    setToken(newToken);
    setAuthStatus((prev) => ({ ...prev, configured: true }));
    await loadWorkspace(newToken);
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/auth', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }
    setToken(null);
    setWorkspace(null);
    setCurrentUser(null);
  };

  // Global Ctrl+K shortcut for Command Search
  useEffect(() => {
    if (!token) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [token]);

  const updateConfig = useCallback((updater: (prev: SiteConfig) => SiteConfig) => {
    setConfig((prev) => updater(prev));
    setHasUnsavedChanges(true);
  }, []);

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
        source?: string;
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
      await loadWorkspace(token);
      showToast('success', 'تنظیمات و محتوای فروشگاه با موفقیت ذخیره شد.');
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
        error?: string;
      };
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok || !data.product) {
        showToast('error', data.error || 'خطا در ثبت محصول.');
        return;
      }
      setIsProductDrawerOpen(false);
      setEditingProduct(null);
      await loadWorkspace(token);
      showToast('success', 'اطلاعات محصول ذخیره شد.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDuplicateProduct = async (prod: Product) => {
    if (!token) return;
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: 'duplicate', id: prod.id }),
    });
    if (res.ok) {
      await loadWorkspace(token);
      showToast('success', 'نسخه کپی از محصول ایجاد شد.');
    } else {
      showToast('error', 'خطا در تکثیر محصول.');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!token) return;
    const res = await fetch(`/api/admin/products?id=${productId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadWorkspace(token);
      showToast('success', 'محصول حذف شد.');
    } else {
      showToast('error', 'حذف محصول ناموفق بود.');
    }
  };

  const allowedNavItems = useMemo(() => {
    const perms = currentUser?.permissions;
    if (!perms || currentUser?.role === 'super_admin') return ADMIN_NAV_ITEMS;
    return ADMIN_NAV_ITEMS.filter((item) => perms.includes(item.permission));
  }, [currentUser]);

  const allowedModules = useMemo(
    () => allowedNavItems.map((i) => i.id),
    [allowedNavItems]
  );

  const groupedNav = useMemo(() => {
    const groups: { title: string; items: typeof allowedNavItems }[] = [];
    for (const item of allowedNavItems) {
      const gTitle = lang === 'fa' ? item.groupFa : item.groupEn;
      let g = groups.find((x) => x.title === gTitle);
      if (!g) {
        g = { title: gTitle, items: [] };
        groups.push(g);
      }
      g.items.push(item);
    }
    return groups;
  }, [allowedNavItems, lang]);

  const notifications = useMemo(() => {
    if (!workspace) return [];
    const list: { id: string; text: string; target: AdminModuleId }[] = [];
    const pendingOrders = workspace.orders.filter(
      (o) => o.status === 'pending' || o.status === 'processing'
    ).length;
    if (pendingOrders > 0) {
      list.push({
        id: 'notif-orders',
        text: `${pendingOrders} سفارش در انتظار پردازش`,
        target: 'orders',
      });
    }
    const lowOrOut = products.filter(
      (p) => !p.inStock || (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 5)
    ).length;
    if (lowOrOut > 0) {
      list.push({
        id: 'notif-stock',
        text: `${lowOrOut} کالا نیازمند تامین موجودی`,
        target: 'products',
      });
    }
    const pendingReviews = workspace.reviews.filter((r) => r.status === 'pending').length;
    if (pendingReviews > 0) {
      list.push({
        id: 'notif-reviews',
        text: `${pendingReviews} دیدگاه در انتظار تایید`,
        target: 'support',
      });
    }
    const openTickets = workspace.tickets.filter((t) => t.status === 'open').length;
    if (openTickets > 0) {
      list.push({
        id: 'notif-tickets',
        text: `${openTickets} تیکت پشتیبانی باز`,
        target: 'support',
      });
    }
    if (workspace.backupSchedule?.lastFailedNotice) {
      list.push({
        id: 'notif-backup',
        text: workspace.backupSchedule.lastFailedNotice,
        target: 'backups',
      });
    }
    return list;
  }, [workspace, products]);

  const handleUpdateSystemData = (payload: {
    systemHealth?: SystemHealthSnapshot;
    cronJobs?: CronJobRecord[];
    systemLogs?: SystemLogRecord[];
  }) => {
    if (payload.systemHealth) setSystemHealth(payload.systemHealth);
    if (payload.cronJobs || payload.systemLogs) {
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              cronJobs: payload.cronJobs ?? prev.cronJobs,
              systemLogs: payload.systemLogs ?? prev.systemLogs,
            }
          : prev
      );
    }
  };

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

  const activeNavMeta = ADMIN_NAV_ITEMS.find((i) => i.id === activeTab);

  const renderSidebarContent = () => (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-5 overflow-y-auto pl-1">
        <div className="px-2 pt-1 pb-4 border-b border-[var(--hairline)]">
          <div className="text-lg font-extrabold font-mono-tech text-[var(--ink)]">
            {config.brand.wordmark || 'molino'}
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
            {lang === 'fa' ? 'کنسول حسابداری و مدیریت کل' : 'Accounting & Store Console'}
          </p>
        </div>

        <nav aria-label="ناوبری پنل مدیریت" className="space-y-4">
          {groupedNav.map((grp) => (
            <div key={grp.title} className="space-y-1">
              <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                {grp.title}
              </div>
              {grp.items.map((item) => {
                const Icon = NAV_ICONS[item.id];
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full min-h-[40px] px-2.5 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {lang === 'fa' ? item.labelFa : item.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-[var(--hairline)] shrink-0">
        {currentUser && (
          <div className="px-2.5 py-2 rounded-lg bg-[var(--pedestal)]/70 text-[11px]">
            <div className="font-bold truncate">{currentUser.displayName}</div>
            <div className="text-[var(--ink-muted)]">
              {ROLE_LABELS[currentUser.role]?.[lang] || currentUser.role}
            </div>
          </div>
        )}

        <Link
          href="/"
          className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--hairline)] hover:bg-[var(--pedestal)] flex items-center justify-between text-xs font-semibold"
        >
          <span>{lang === 'fa' ? 'مشاهده فروشگاه' : 'Storefront'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--hairline)] hover:bg-[var(--pedestal)] flex items-center justify-between text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <span>{lang === 'fa' ? 'خروج از پنل' : 'Sign Out'}</span>
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col md:flex-row">
      {/* Desktop / Tablet Sidebar */}
      <aside className="no-print hidden md:flex md:w-64 shrink-0 bg-[var(--surface)] border-l border-[var(--hairline)] p-4 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Out Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--surface)] h-full p-4 border-l border-[var(--hairline)] shadow-2xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="بستن منو"
                className="p-2 text-[var(--ink-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="h-[calc(100%-3rem)]">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="no-print sticky top-0 z-30 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--hairline)]">
          <div className="px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="منوی مدیریت"
                className="md:hidden min-w-[40px] min-h-[40px] rounded-lg border border-[var(--hairline)] flex items-center justify-center cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-xs sm:text-sm font-bold truncate">
                  {activeNavMeta
                    ? lang === 'fa'
                      ? activeNavMeta.labelFa
                      : activeNavMeta.labelEn
                    : 'داشبورد'}
                </h1>
                <div className="text-[11px] text-[var(--ink-muted)] truncate hidden sm:block">
                  {dataSource === 'supabase' ? 'Supabase PostgreSQL' : 'Preview Mode'} ·{' '}
                  {currentUser?.displayName || 'Admin'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Global Search (Ctrl+K) */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="min-h-[38px] px-2.5 sm:px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-2 text-xs text-[var(--ink-muted)] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">
                  {lang === 'fa' ? 'جستجو...' : 'Search...'}
                </span>
                <kbd className="hidden sm:inline font-mono-tech text-[10px] opacity-75" dir="ltr">
                  Ctrl+K
                </kbd>
              </button>

              {/* Quick Actions */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen((p) => !p);
                    setNotifOpen(false);
                  }}
                  title="دسترسی سریع"
                  className="min-w-[38px] min-h-[38px] px-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'fa' ? 'سریع' : 'Quick'}</span>
                </button>
                {quickAddOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-48 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl shadow-xl p-1.5 z-40 text-xs space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        setEditingProduct(null);
                        setIsProductDrawerOpen(true);
                      }}
                      className="w-full text-right px-3 py-2 rounded-lg hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      + افزودن محصول جدید
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        setActiveTab('marketing');
                      }}
                      className="w-full text-right px-3 py-2 rounded-lg hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      + ساخت کد تخفیف
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        setActiveTab('content');
                      }}
                      className="w-full text-right px-3 py-2 rounded-lg hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      + مدیریت برگه‌ها و بلاگ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddOpen(false);
                        setActiveTab('backups');
                      }}
                      className="w-full text-right px-3 py-2 rounded-lg hover:bg-[var(--pedestal)] cursor-pointer"
                    >
                      + بکاپ دستی دیتابیس
                    </button>
                  </div>
                )}
              </div>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((p) => !p);
                    setQuickAddOpen(false);
                  }}
                  aria-label="اعلان‌ها"
                  className="relative min-w-[38px] min-h-[38px] rounded-lg border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--accent)] text-white text-[10px] font-mono-tech flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl shadow-xl p-3 z-40 text-xs space-y-2">
                    <div className="font-bold pb-2 border-b border-[var(--hairline)]">
                      اعلان‌های لحظه‌ای فروشگاه
                    </div>
                    {notifications.length === 0 ? (
                      <div className="py-4 text-center text-[var(--ink-muted)]">
                        اعلان جدیدی وجود ندارد.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(n.target);
                            setNotifOpen(false);
                          }}
                          className="w-full text-right p-2 rounded-lg bg-[var(--pedestal)]/70 hover:bg-[var(--pedestal)] cursor-pointer"
                        >
                          {n.text}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* FA / EN Switcher */}
              <button
                type="button"
                onClick={() => setLang((p) => (p === 'fa' ? 'en' : 'fa'))}
                title="تغییر زبان پنل (FA / EN)"
                className="min-h-[38px] px-2.5 rounded-lg border border-[var(--hairline)] inline-flex items-center gap-1 text-[11px] font-mono-tech font-bold cursor-pointer hover:bg-[var(--pedestal)]"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{lang.toUpperCase()}</span>
              </button>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={isDark ? 'حالت روشن' : 'حالت تاریک'}
                className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Unsaved SiteConfig Save Button */}
              {hasUnsavedChanges && (
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={handleSaveSettings}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[var(--accent)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingSettings ? 'ذخیره...' : 'ذخیره تغییرات*'}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Feedback Banner */}
        {notice && (
          <div className="no-print px-4 sm:px-6 pt-4">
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
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs underline cursor-pointer shrink-0"
              >
                بستن
              </button>
            </div>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!workspace ? (
            <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-12 text-center text-xs text-[var(--ink-muted)]">
              در حال بارگذاری اطلاعات حسابداری و فضای کاری مدیریت...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  lang={lang}
                  config={config}
                  products={products}
                  workspace={workspace}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'products' && (
                <ProductsView
                  lang={lang}
                  token={token}
                  currencyLabel={config.storeSettings?.currencyLabel || 'تومان'}
                  products={products}
                  categories={config.categories || DEFAULT_SITE_CONFIG.categories}
                  onOpenCreate={() => {
                    setEditingProduct(null);
                    setIsProductDrawerOpen(true);
                  }}
                  onOpenEdit={(p) => {
                    setEditingProduct(p);
                    setIsProductDrawerOpen(true);
                  }}
                  onDuplicate={handleDuplicateProduct}
                  onDelete={handleDeleteProduct}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersView
                  lang={lang}
                  token={token}
                  config={config}
                  orders={workspace.orders}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'customers' && (
                <CustomersView
                  lang={lang}
                  token={token}
                  config={config}
                  customers={workspace.customers}
                  orders={workspace.orders}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsAnalyticsView
                  lang={lang}
                  config={config}
                  products={products}
                  workspace={workspace}
                />
              )}

              {activeTab === 'content' && (
                <ContentCmsView
                  lang={lang}
                  token={token}
                  config={config}
                  products={products}
                  pages={workspace.pages}
                  blogPosts={workspace.blogPosts}
                  faqs={workspace.faqs}
                  revisions={workspace.revisions}
                  updateConfig={updateConfig}
                  onSaveSettings={handleSaveSettings}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'media' && (
                <MediaLibraryView
                  lang={lang}
                  token={token}
                  mediaAssets={workspace.mediaAssets}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'marketing' && (
                <MarketingDiscountsView
                  lang={lang}
                  token={token}
                  config={config}
                  products={products}
                  discounts={workspace.discounts}
                  updateConfig={updateConfig}
                  onSaveSettings={handleSaveSettings}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'seo' && (
                <SeoManagerView
                  lang={lang}
                  token={token}
                  config={config}
                  products={products}
                  pages={workspace.pages}
                  mediaAssets={workspace.mediaAssets}
                  redirects={workspace.redirects}
                  updateConfig={updateConfig}
                  onSaveSettings={handleSaveSettings}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'settings' && (
                <StoreSettingsView
                  lang={lang}
                  config={config}
                  updateConfig={updateConfig}
                  onSaveSettings={handleSaveSettings}
                  saving={savingSettings}
                />
              )}

              {activeTab === 'support' && (
                <SupportReviewsView
                  lang={lang}
                  token={token}
                  reviews={workspace.reviews}
                  tickets={workspace.tickets}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'security' && (
                <SecurityAccessView
                  lang={lang}
                  token={token}
                  envLocked={authStatus.envLocked}
                  twoFactorEnabled={Boolean(currentUser?.twoFactorEnabled)}
                  adminUsers={workspace.adminUsers}
                  sessions={workspace.sessions}
                  auditLogs={workspace.auditLogs}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}

              {activeTab === 'system' && (
                <SystemToolsView
                  lang={lang}
                  token={token}
                  systemHealth={systemHealth}
                  cronJobs={workspace.cronJobs}
                  systemLogs={workspace.systemLogs}
                  onUpdateSystemData={handleUpdateSystemData}
                  onToast={showToast}
                />
              )}

              {activeTab === 'backups' && (
                <BackupRestoreView
                  lang={lang}
                  token={token}
                  supabaseConnected={authStatus.supabaseConnected}
                  tablesReady={authStatus.tablesReady}
                  dataSource={dataSource}
                  backups={workspace.backups}
                  backupSchedule={workspace.backupSchedule}
                  onReloadWorkspace={handleReloadWorkspace}
                  onToast={showToast}
                />
              )}
            </>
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

      {/* Global Ctrl+K Command Search */}
      <AdminCommandModal
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
        lang={lang}
        products={products}
        workspace={workspace}
        allowedModules={allowedModules}
        onNavigate={setActiveTab}
      />
    </div>
  );
};
