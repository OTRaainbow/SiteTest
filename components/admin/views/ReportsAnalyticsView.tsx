'use client';

import React, { useState, useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import type { Product, SiteConfig } from '@/types/cms';
import type { EnterpriseWorkspacePayload } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface ReportsAnalyticsViewProps {
  lang: AdminLang;
  config: SiteConfig;
  products: Product[];
  workspace: EnterpriseWorkspacePayload;
}

type ReportSubTab =
  | 'sales'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'customers'
  | 'discounts'
  | 'traffic';

export const ReportsAnalyticsView: React.FC<ReportsAnalyticsViewProps> = ({
  lang,
  config,
  products,
  workspace,
}) => {
  const [subTab, setSubTab] = useState<ReportSubTab>('sales');
  const [dateFrom, setDateFrom] = useState('2025-01-01');
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));

  const currency = config.storeSettings?.currencyLabel || 'تومان';

  const filteredOrders = useMemo(() => {
    return (workspace.orders || []).filter((o) => {
      const d = o.createdAt.slice(0, 10);
      return (!dateFrom || d >= dateFrom) && (!dateTo || d <= dateTo);
    });
  }, [workspace.orders, dateFrom, dateTo]);

  const finance = useMemo(() => {
    const valid = filteredOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
    const cancelled = filteredOrders.filter((o) => o.status === 'cancelled' || o.status === 'refunded');
    const gross = valid.reduce((s, o) => s + o.subtotal, 0);
    const discounts = valid.reduce((s, o) => s + o.discountAmount, 0);
    const tax = valid.reduce((s, o) => s + o.taxAmount, 0);
    const shipping = valid.reduce((s, o) => s + o.shippingCost, 0);
    const netTotal = valid.reduce((s, o) => s + o.total, 0);
    const refunds = cancelled.reduce((s, o) => s + (o.refundAmount || o.total), 0);
    return {
      gross,
      discounts,
      tax,
      shipping,
      netTotal,
      refunds,
      validCount: valid.length,
      cancelledCount: cancelled.length,
    };
  }, [filteredOrders]);

  const productPerf = useMemo(() => {
    const map = new Map<number, { qty: number; revenue: number }>();
    for (const o of filteredOrders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      for (const it of o.items) {
        const curr = map.get(it.productId) || { qty: 0, revenue: 0 };
        curr.qty += it.quantity;
        curr.revenue += it.totalPrice;
        map.set(it.productId, curr);
      }
    }
    return products
      .map((p) => ({
        product: p,
        qty: map.get(p.id)?.qty ?? 0,
        revenue: map.get(p.id)?.revenue ?? 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [products, filteredOrders]);

  const retentionStats = useMemo(() => {
    const totalCust = (workspace.customers || []).length;
    const repeatCust = (workspace.customers || []).filter((c) => c.ordersCount > 1).length;
    const retentionPct = totalCust > 0 ? Math.round((repeatCust / totalCust) * 100) : 0;
    const newCust = (workspace.customers || []).filter((c) => {
      const d = c.createdAt.slice(0, 10);
      return (!dateFrom || d >= dateFrom) && (!dateTo || d <= dateTo);
    }).length;
    return { totalCust, repeatCust, retentionPct, newCust };
  }, [workspace.customers, dateFrom, dateTo]);

  const inventoryValue = useMemo(() => {
    return products.reduce((s, p) => s + p.price * (p.stockQty ?? 0), 0);
  }, [products]);

  const handleExportReportCsv = () => {
    const headers = ['section', 'metric', 'value'];
    const lines = [
      ['Sales', 'Gross Subtotal', finance.gross],
      ['Sales', 'Discounts', finance.discounts],
      ['Sales', 'Tax', finance.tax],
      ['Sales', 'Shipping', finance.shipping],
      ['Sales', 'Net Revenue', finance.netTotal],
      ['Sales', 'Refunds / Cancelled', finance.refunds],
      ['Customers', 'Total Customers', retentionStats.totalCust],
      ['Customers', 'Repeat Buyers', retentionStats.repeatCust],
      ['Customers', 'Retention %', retentionStats.retentionPct],
      ['Inventory', 'Total Stock Valuation', inventoryValue],
      ...productPerf.map((pp) => [
        'Product',
        `${pp.product.title} (${pp.product.sku})`,
        `${pp.qty} sold / ${pp.revenue}`,
      ]),
    ];
    const csv =
      '\uFEFF' +
      [headers.join(','), ...lines.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `molino-financial-report-${dateFrom}-to-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Filter & Export Bar */}
      <div className="no-print bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="text-[var(--ink-muted)]">از تاریخ:</label>
          <input
            type="date"
            dir="ltr"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
          />
          <label className="text-[var(--ink-muted)]">تا تاریخ:</label>
          <input
            type="date"
            dir="ltr"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportReportCsv}
            className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>چاپ / خروجی PDF</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'sales', fa: 'فروش و درآمد مالی', en: 'Sales & Revenue' },
            { id: 'orders', fa: 'گزارش سفارش‌ها', en: 'Orders' },
            { id: 'products', fa: 'پرفروش‌ترین و کم‌فروش', en: 'Product Perf' },
            { id: 'inventory', fa: 'ارزش موجودی انبار', en: 'Inventory' },
            { id: 'customers', fa: 'مشتریان و نرخ بازگشت', en: 'Retention' },
            { id: 'discounts', fa: 'گزارش کمپین‌های تخفیف', en: 'Coupons' },
            { id: 'traffic', fa: 'گزارش ترافیک سایت', en: 'Traffic' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === t.id
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold'
                : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {lang === 'fa' ? t.fa : t.en}
          </button>
        ))}
      </div>

      {/* Print Header */}
      <div className="hidden print:block border-b border-black/20 pb-3 mb-4">
        <h2 className="text-base font-bold">گزارش مالی و تحلیلی {config.brand.siteName}</h2>
        <p className="text-xs">
          بازه گزارش: {dateFrom} تا {dateTo}
        </p>
      </div>

      {/* Sub-views */}
      {subTab === 'sales' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold">ترازنامه درآمد و کسورات</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
              <div className="text-[var(--ink-muted)]">فروش ناخالص کالاها</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1">
                {finance.gross.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
              <div className="text-[var(--ink-muted)]">تخفیف‌های اعمال‌شده</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1">
                {finance.discounts.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
              <div className="text-[var(--ink-muted)]">مالیات ارزش افزوده وصولی</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1">
                {finance.tax.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
              <div className="text-[var(--ink-muted)]">هزینه حمل‌ونقل دریافتی</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1">
                {finance.shipping.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
              <div className="text-[var(--ink-muted)]">لغو و مرجوعی ({finance.cancelledCount})</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1 text-red-600 dark:text-red-400">
                {finance.refunds.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--ink)]/25">
              <div className="text-[var(--ink-muted)]">جمع نهایی دریافتی خالص ({finance.validCount} سفارش)</div>
              <div className="text-lg font-extrabold font-mono-tech tabular-nums mt-1">
                {finance.netTotal.toLocaleString('fa-IR')} {currency}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'orders' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-3 px-4">شماره سفارش</th>
                <th className="py-3 px-3">مشتری</th>
                <th className="py-3 px-3">وضعیت</th>
                <th className="py-3 px-3">تخفیف</th>
                <th className="py-3 px-4 text-left">مبلغ کل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">
                    سفارشی در این بازه زمانی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 px-4 font-mono-tech font-bold">{o.orderNumber}</td>
                    <td className="py-2.5 px-3">{o.customerName}</td>
                    <td className="py-2.5 px-3">{o.status}</td>
                    <td className="py-2.5 px-3 font-mono-tech tabular-nums">
                      {o.discountAmount.toLocaleString('fa-IR')}
                    </td>
                    <td className="py-2.5 px-4 text-left font-mono-tech font-bold tabular-nums">
                      {o.total.toLocaleString('fa-IR')} {currency}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'products' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-3 px-4">نام محصول (مرتب از پرفروش به کم‌فروش)</th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">تعداد فروش</th>
                <th className="py-3 px-4 text-left">درآمد فروش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {productPerf.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--ink-muted)]">
                    محصولی برای گزارش‌گیری ثبت نشده است.
                  </td>
                </tr>
              ) : (
                productPerf.map(({ product, qty, revenue }) => (
                  <tr key={product.id}>
                    <td className="py-2.5 px-4 font-semibold">{product.title}</td>
                    <td className="py-2.5 px-3 font-mono-tech">{product.sku}</td>
                    <td className="py-2.5 px-3 tabular-nums">{qty}</td>
                    <td className="py-2.5 px-4 text-left font-mono-tech font-bold tabular-nums">
                      {revenue.toLocaleString('fa-IR')} {currency}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'inventory' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
            <h3 className="text-sm font-bold">گزارش موجودی و ارزش ریالی انبار</h3>
            <span className="text-sm font-extrabold font-mono-tech tabular-nums">
              {inventoryValue.toLocaleString('fa-IR')} {currency}
            </span>
          </div>
          <div className="divide-y divide-[var(--hairline)] text-xs">
            {products.length === 0 ? (
              <div className="py-8 text-center text-[var(--ink-muted)]">
                محصولی در انبار ثبت نشده است.
              </div>
            ) : (
              products.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold">{p.title}</span> ·{' '}
                    <span className="font-mono-tech text-[var(--ink-muted)]">{p.sku}</span>
                  </div>
                  <div className="font-mono-tech tabular-nums">
                    {p.stockQty ?? 0} عدد · {(p.price * (p.stockQty ?? 0)).toLocaleString('fa-IR')} {currency}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'customers' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
            <div className="text-[var(--ink-muted)]">کل مشتریان ثبت‌شده</div>
            <div className="text-xl font-extrabold font-mono-tech mt-1">{retentionStats.totalCust}</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
            <div className="text-[var(--ink-muted)]">مشتریان جدید در بازه</div>
            <div className="text-xl font-extrabold font-mono-tech mt-1">{retentionStats.newCust}</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
            <div className="text-[var(--ink-muted)]">خریداران تکرارشونده</div>
            <div className="text-xl font-extrabold font-mono-tech mt-1">{retentionStats.repeatCust}</div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
            <div className="text-[var(--ink-muted)]">نرخ بازگشت مشتری (Retention)</div>
            <div className="text-xl font-extrabold font-mono-tech mt-1">{retentionStats.retentionPct}%</div>
          </div>
        </div>
      )}

      {subTab === 'discounts' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-3 px-4">کد تخفیف</th>
                <th className="py-3 px-3">عنوان کمپین</th>
                <th className="py-3 px-3">مقدار</th>
                <th className="py-3 px-3">تعداد استفاده</th>
                <th className="py-3 px-4">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {workspace.discounts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">
                    کد تخفیفی تعریف نشده است.
                  </td>
                </tr>
              ) : (
                workspace.discounts.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 px-4 font-mono-tech font-bold">{d.code}</td>
                    <td className="py-2.5 px-3">{d.title}</td>
                    <td className="py-2.5 px-3 font-mono-tech">
                      {d.type === 'percent' ? `${d.value}%` : `${d.value.toLocaleString('fa-IR')} ${currency}`}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech tabular-nums">
                      {d.usedCount} / {d.maxUses}
                    </td>
                    <td className="py-2.5 px-4">{d.isActive ? 'فعال' : 'غیرفعال'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'traffic' && (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
          <table className="w-full text-right border-collapse text-xs">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-3 px-4">تاریخ</th>
                <th className="py-3 px-3">بازدید</th>
                <th className="py-3 px-3">کاربران یکتا</th>
                <th className="py-3 px-3">نمایش صفحه</th>
                <th className="py-3 px-4 text-left">فروش روزانه</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {workspace.trafficStats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">
                    آمار ترافیک و بازدید ثبت نشده است.
                  </td>
                </tr>
              ) : (
                workspace.trafficStats.map((t) => (
                  <tr key={t.date}>
                    <td className="py-2.5 px-4 font-mono-tech">{t.date}</td>
                    <td className="py-2.5 px-3 font-mono-tech tabular-nums">{t.visits}</td>
                    <td className="py-2.5 px-3 font-mono-tech tabular-nums">{t.uniqueVisitors}</td>
                    <td className="py-2.5 px-3 font-mono-tech tabular-nums">{t.pageViews}</td>
                    <td className="py-2.5 px-4 text-left font-mono-tech tabular-nums font-bold">
                      {t.revenue.toLocaleString('fa-IR')} {currency}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
