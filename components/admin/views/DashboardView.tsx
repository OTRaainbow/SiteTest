'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  AlertTriangle,
  Eye,
  ArrowUpLeft,
  Bell,
  Activity,
} from 'lucide-react';
import type { Product, SiteConfig } from '@/types/cms';
import type { EnterpriseWorkspacePayload } from '@/types/admin';
import { ORDER_STATUS_LABELS, type AdminLang, type AdminModuleId } from '../adminI18n';

interface DashboardViewProps {
  lang: AdminLang;
  config: SiteConfig;
  products: Product[];
  workspace: EnterpriseWorkspacePayload;
  onNavigate: (tab: AdminModuleId) => void;
}

type PeriodFilter = 'daily' | 'weekly' | 'monthly';

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  config,
  products,
  workspace,
  onNavigate,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('weekly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const currency = config.storeSettings?.currencyLabel || 'تومان';

  const periodSlice = useMemo(() => {
    const stats = workspace.trafficStats || [];
    if (period === 'daily') return stats.slice(-1);
    if (period === 'weekly') return stats.slice(-7);
    return stats.slice(-14);
  }, [workspace.trafficStats, period]);

  const kpis = useMemo(() => {
    const orders = workspace.orders || [];
    const activeOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
    const pendingOrders = orders.filter((o) => o.status === 'pending' || o.status === 'processing');
    const totalOrderRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const totalDiscounts = activeOrders.reduce((s, o) => s + o.discountAmount, 0);
    const totalTax = activeOrders.reduce((s, o) => s + o.taxAmount, 0);

    const periodTrafficRev = periodSlice.reduce((s, t) => s + t.revenue, 0);
    const periodTrafficOrders = periodSlice.reduce((s, t) => s + t.ordersCount, 0);
    const periodVisits = periodSlice.reduce((s, t) => s + t.visits, 0);
    const periodPageViews = periodSlice.reduce((s, t) => s + t.pageViews, 0);

    const outOfStock = products.filter((p) => !p.inStock || (p.stockQty ?? 0) <= 0);
    const lowStock = products.filter(
      (p) => p.inStock && (p.stockQty ?? 0) > 0 && (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 5)
    );

    const avgOrder = activeOrders.length > 0 ? Math.round(totalOrderRevenue / activeOrders.length) : 0;

    return {
      totalOrderRevenue,
      totalOrders: orders.length,
      pendingCount: pendingOrders.length,
      totalDiscounts,
      totalTax,
      avgOrder,
      periodTrafficRev,
      periodTrafficOrders,
      periodVisits,
      periodPageViews,
      outOfStock,
      lowStock,
    };
  }, [workspace.orders, periodSlice, products]);

  const bestSellingProducts = useMemo(() => {
    const soldMap = new Map<number, { qty: number; revenue: number }>();
    for (const ord of workspace.orders || []) {
      if (ord.status === 'cancelled' || ord.status === 'refunded') continue;
      for (const item of ord.items) {
        const curr = soldMap.get(item.productId) || { qty: 0, revenue: 0 };
        curr.qty += item.quantity;
        curr.revenue += item.totalPrice;
        soldMap.set(item.productId, curr);
      }
    }
    return [...products]
      .map((p) => ({
        product: p,
        soldQty: soldMap.get(p.id)?.qty ?? 0,
        soldRevenue: soldMap.get(p.id)?.revenue ?? 0,
      }))
      .sort((a, b) => b.soldRevenue - a.soldRevenue)
      .slice(0, 5);
  }, [products, workspace.orders]);

  const notifications = useMemo(() => {
    const items: { id: string; level: 'warn' | 'error' | 'info'; text: string; target: AdminModuleId }[] = [];
    if (kpis.pendingCount > 0) {
      items.push({
        id: 'pending-ord',
        level: 'info',
        text:
          lang === 'fa'
            ? `${kpis.pendingCount} سفارش در انتظار بررسی و ارسال است.`
            : `${kpis.pendingCount} orders pending fulfillment.`,
        target: 'orders',
      });
    }
    if (kpis.outOfStock.length > 0) {
      items.push({
        id: 'oos',
        level: 'error',
        text:
          lang === 'fa'
            ? `${kpis.outOfStock.length} محصول در انبار ناموجود شده است.`
            : `${kpis.outOfStock.length} products are out of stock.`,
        target: 'products',
      });
    }
    if (kpis.lowStock.length > 0) {
      items.push({
        id: 'low-stock',
        level: 'warn',
        text:
          lang === 'fa'
            ? `${kpis.lowStock.length} محصول به آستانه حداقل موجودی رسیده‌اند.`
            : `${kpis.lowStock.length} products below low-stock threshold.`,
        target: 'products',
      });
    }
    const pendingReviews = (workspace.reviews || []).filter((r) => r.status === 'pending').length;
    if (pendingReviews > 0) {
      items.push({
        id: 'reviews',
        level: 'info',
        text:
          lang === 'fa'
            ? `${pendingReviews} دیدگاه مشتری در انتظار تایید است.`
            : `${pendingReviews} customer reviews awaiting moderation.`,
        target: 'support',
      });
    }
    const openTickets = (workspace.tickets || []).filter((t) => t.status === 'open').length;
    if (openTickets > 0) {
      items.push({
        id: 'tickets',
        level: 'warn',
        text:
          lang === 'fa'
            ? `${openTickets} تیکت پشتیبانی باز پاسخ‌دهی نشده است.`
            : `${openTickets} open support tickets need response.`,
        target: 'support',
      });
    }
    if (workspace.backupSchedule?.lastFailedNotice) {
      items.push({
        id: 'backup-fail',
        level: 'error',
        text: workspace.backupSchedule.lastFailedNotice,
        target: 'backups',
      });
    }
    return items;
  }, [kpis, workspace, lang]);

  // Chart calculations (14-day revenue & visits SVG)
  const chartSeries = workspace.trafficStats || [];
  const maxRev = Math.max(1, ...chartSeries.map((c) => c.revenue));
  const maxVisits = Math.max(1, ...chartSeries.map((c) => c.visits));

  return (
    <div className="space-y-6">
      {/* Period Switcher + Quick Financial Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 sm:p-5">
        <div>
          <h2 className="text-sm sm:text-base font-bold">
            {lang === 'fa' ? 'نمای کلی حسابداری و عملکرد فروشگاه' : 'Store Accounting & Performance Overview'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
            {lang === 'fa'
              ? `بازه فعال ترافیک: ${kpis.periodVisits.toLocaleString('fa-IR')} بازدید · ${kpis.periodPageViews.toLocaleString('fa-IR')} نمایش صفحه · میانگین سبد خرید: ${kpis.avgOrder.toLocaleString('fa-IR')} ${currency}`
              : `Traffic window: ${kpis.periodVisits} visits · ${kpis.periodPageViews} views · Avg Order: ${kpis.avgOrder.toLocaleString()} ${currency}`}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] p-1 self-start">
          {(
            [
              { id: 'daily', fa: 'روزانه', en: 'Daily' },
              { id: 'weekly', fa: 'هفتگی', en: 'Weekly' },
              { id: 'monthly', fa: 'ماهانه', en: 'Monthly' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`min-h-[36px] px-3.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                period === p.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {lang === 'fa' ? p.fa : p.en}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>{lang === 'fa' ? 'درآمد کل سفارشات' : 'Total Order Revenue'}</span>
            <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums font-mono-tech">
            {kpis.totalOrderRevenue.toLocaleString('fa-IR')}{' '}
            <span className="text-xs font-normal text-[var(--ink-muted)]">{currency}</span>
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {lang === 'fa' ? 'فروش دوره انتخابی:' : 'Period sales:'}{' '}
            <strong className="text-[var(--ink)]">
              {kpis.periodTrafficRev.toLocaleString('fa-IR')}
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-right bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--ink)]/40 rounded-xl p-4 sm:p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>{lang === 'fa' ? 'کل سفارش‌ها' : 'Total Orders'}</span>
            <ShoppingBag className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums font-mono-tech">
            {kpis.totalOrders.toLocaleString('fa-IR')}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {lang === 'fa' ? 'مالیات ثبت‌شده:' : 'Recorded VAT:'}{' '}
            {kpis.totalTax.toLocaleString('fa-IR')} {currency}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-right bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--ink)]/40 rounded-xl p-4 sm:p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>{lang === 'fa' ? 'سفارش‌های در انتظار' : 'Pending Orders'}</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums font-mono-tech">
            {kpis.pendingCount.toLocaleString('fa-IR')}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {lang === 'fa' ? 'سفارش در دوره:' : 'Orders in window:'}{' '}
            {kpis.periodTrafficOrders.toLocaleString('fa-IR')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-right bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--ink)]/40 rounded-xl p-4 sm:p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>{lang === 'fa' ? 'هشدار موجودی و بازدید' : 'Stock Alerts & Visits'}</span>
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold tabular-nums font-mono-tech">
            {kpis.outOfStock.length.toLocaleString('fa-IR')}{' '}
            <span className="text-xs font-normal text-[var(--ink-muted)]">
              {lang === 'fa' ? 'ناموجود' : 'OOS'} / {kpis.lowStock.length.toLocaleString('fa-IR')}{' '}
              {lang === 'fa' ? 'رو به اتمام' : 'Low'}
            </span>
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            <span>
              {kpis.periodVisits.toLocaleString('fa-IR')}{' '}
              {lang === 'fa' ? 'بازدیدکننده در دوره' : 'visits in window'}
            </span>
          </div>
        </button>
      </div>

      {/* Revenue + Traffic Interactive Chart & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
            <div>
              <h3 className="text-sm font-bold">
                {lang === 'fa' ? 'نمودار فروش و ترافیک ۱۴ روز اخیر' : '14-Day Sales & Traffic Chart'}
              </h3>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 tabular-nums">
                {hoveredIdx !== null && chartSeries[hoveredIdx]
                  ? `${chartSeries[hoveredIdx].date} · ${chartSeries[hoveredIdx].revenue.toLocaleString('fa-IR')} ${currency} · ${chartSeries[hoveredIdx].visits} بازدید · ${chartSeries[hoveredIdx].ordersCount} سفارش`
                  : lang === 'fa'
                  ? 'برای مشاهده جزئیات روزانه روی ستون‌ها حرکت کنید'
                  : 'Hover columns for daily breakdown'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>{lang === 'fa' ? 'گزارش‌های کامل' : 'Full Reports'}</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {chartSeries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-center text-xs text-[var(--ink-muted)] border border-dashed border-[var(--hairline)] rounded-lg">
              {lang === 'fa'
                ? 'هنوز آمار ترافیک یا فروشی در پایگاه داده ثبت نشده است.'
                : 'No traffic or sales statistics recorded yet.'}
            </div>
          ) : (
            <div className="w-full overflow-x-auto pb-1">
              <div className="min-w-[460px] h-52 flex items-end gap-2 pt-4">
                {chartSeries.map((pt, idx) => {
                  const barH = Math.max(8, Math.round((pt.revenue / maxRev) * 140));
                  const visitDot = Math.round((pt.visits / maxVisits) * 130);
                  const isHovered = hoveredIdx === idx;
                  return (
                    <div
                      key={pt.date}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="flex-1 flex flex-col items-center justify-end gap-1.5 h-full group cursor-pointer"
                    >
                      <div className="relative w-full flex items-end justify-center h-[145px]">
                        <div
                          className={`w-full max-w-[26px] rounded-t-md transition-all ${
                            isHovered ? 'bg-[var(--accent)]' : 'bg-[var(--ink)]/80'
                          }`}
                          style={{ height: `${barH}px` }}
                          title={`${pt.date}: ${pt.revenue.toLocaleString('fa-IR')} ${currency}`}
                        />
                        <span
                          className="absolute w-2 h-2 rounded-full bg-amber-500 border border-[var(--surface)] pointer-events-none"
                          style={{ bottom: `${visitDot}px` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono-tech text-[var(--ink-muted)] tabular-nums">
                        {pt.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-5 pt-2 border-t border-[var(--hairline)] text-[11px] text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[var(--ink)]/80" />
              <span>{lang === 'fa' ? 'درآمد روزانه' : 'Daily Revenue'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>{lang === 'fa' ? 'شاخص بازدید روزانه' : 'Daily Traffic'}</span>
            </span>
          </div>
        </div>

        {/* System Notifications */}
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="text-sm font-bold">
                  {lang === 'fa' ? 'اعلان‌ها و هشدارهای سیستم' : 'System Notifications'}
                </h3>
              </div>
              <span className="text-xs font-mono-tech tabular-nums text-[var(--ink-muted)]">
                {notifications.length}
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--ink-muted)]">
                {lang === 'fa' ? 'همه بخش‌ها در وضعیت پایدار هستند.' : 'All systems nominal.'}
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigate(n.target)}
                    className="w-full text-right p-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)]/60 hover:bg-[var(--pedestal)] flex items-start justify-between gap-2 text-xs transition-colors cursor-pointer"
                  >
                    <span className="leading-relaxed">{n.text}</span>
                    <ArrowUpLeft className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0 mt-0.5" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--hairline)] text-[11px] text-[var(--ink-muted)] flex items-center justify-between">
            <span>{lang === 'fa' ? 'مجموع تخفیف‌های داده‌شده:' : 'Discounts given:'}</span>
            <span className="font-mono-tech font-bold text-[var(--ink)] tabular-nums">
              {kpis.totalDiscounts.toLocaleString('fa-IR')} {currency}
            </span>
          </div>
        </div>
      </div>

      {/* Best Selling + Out of Stock + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Best-Selling Products & Stock Alerts */}
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <h3 className="text-sm font-bold">
              {lang === 'fa' ? 'محصولات پرفروش و وضعیت موجودی' : 'Best Sellers & Stock Alerts'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              {lang === 'fa' ? 'مدیریت انبار' : 'Inventory'}
            </button>
          </div>

          {bestSellingProducts.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--ink-muted)]">
              {lang === 'fa' ? 'هنوز محصولی در فروشگاه ثبت نشده است.' : 'No products registered yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              {bestSellingProducts.map(({ product, soldQty, soldRevenue }) => (
                <div key={product.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{product.title}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech tabular-nums">
                      {product.sku} · {lang === 'fa' ? `موجودی: ${product.stockQty ?? 0}` : `Stock: ${product.stockQty ?? 0}`}
                    </div>
                  </div>
                  <div className="text-left shrink-0 tabular-nums font-mono-tech">
                    <div className="font-bold">{soldRevenue.toLocaleString('fa-IR')}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {soldQty} {lang === 'fa' ? 'فروش' : 'sold'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {kpis.outOfStock.length > 0 && (
            <div className="pt-3 border-t border-[var(--hairline)] space-y-1.5">
              <div className="text-xs font-semibold text-red-600 dark:text-red-400">
                {lang === 'fa' ? 'کالاهای ناموجود:' : 'Out of Stock Items:'}
              </div>
              <div className="text-xs text-[var(--ink-muted)] leading-relaxed">
                {kpis.outOfStock.map((p) => p.title).join(' · ')}
              </div>
            </div>
          )}
        </div>

        {/* Recent Activities & Latest Orders */}
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="text-sm font-bold">
                {lang === 'fa' ? 'آخرین سفارش‌ها و فعالیت‌ها' : 'Recent Orders & Activities'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              {lang === 'fa' ? 'همه سفارش‌ها' : 'All Orders'}
            </button>
          </div>

          {(workspace.orders || []).length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--ink-muted)]">
              {lang === 'fa' ? 'هنوز سفارشی ثبت نشده است.' : 'No orders recorded yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              {(workspace.orders || []).slice(0, 4).map((ord) => (
                <div key={ord.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      <span className="font-mono-tech">{ord.orderNumber}</span> · {ord.customerName}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {ORDER_STATUS_LABELS[ord.status][lang]} · {ord.paymentMethod}
                    </div>
                  </div>
                  <div className="font-bold font-mono-tech tabular-nums shrink-0">
                    {ord.total.toLocaleString('fa-IR')} {currency}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(workspace.auditLogs || []).length > 0 && (
            <div className="pt-3 border-t border-[var(--hairline)] space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--ink-muted)]">
                {lang === 'fa' ? 'رخدادهای اخیر پنل:' : 'Recent Admin Logs:'}
              </div>
              {workspace.auditLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="text-[11px] text-[var(--ink-muted)] truncate">
                  <strong className="text-[var(--ink)]">{log.actorName}</strong> · {log.summary}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
