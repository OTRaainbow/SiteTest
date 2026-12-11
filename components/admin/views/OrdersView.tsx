'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  Printer,
  Eye,
  Trash2,
  X,
  Save,
} from 'lucide-react';
import type { SiteConfig } from '@/types/cms';
import type { OrderRecord, OrderStatus, PaymentStatus } from '@/types/admin';
import { ORDER_STATUS_LABELS, type AdminLang } from '../adminI18n';

interface OrdersViewProps {
  lang: AdminLang;
  token: string;
  config: SiteConfig;
  orders: OrderRecord[];
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  lang,
  token,
  config,
  orders,
  onReloadWorkspace,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Edit fields inside order modal
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('pending');
  const [editTracking, setEditTracking] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editRefundAmount, setEditRefundAmount] = useState('');
  const [editRefundReason, setEditRefundReason] = useState('');
  const [saving, setSaving] = useState(false);

  const currency = config.storeSettings?.currencyLabel || 'تومان';

  const openOrderModal = (order: OrderRecord) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setEditTracking(order.trackingNumber || '');
    setEditNotes(order.internalNotes || '');
    setEditRefundAmount(order.refundAmount ? String(order.refundAmount) : '');
    setEditRefundReason(order.refundReason || '');
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchesQ =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  }, [orders, search, statusFilter]);

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: selectedOrder.id,
          status: editStatus,
          paymentStatus: editPaymentStatus,
          trackingNumber: editTracking.trim(),
          internalNotes: editNotes.trim(),
          refundAmount: editRefundAmount ? Number(editRefundAmount) : 0,
          refundReason: editRefundReason.trim(),
        }),
      });
      if (!res.ok) {
        onToast('error', 'خطا در به‌روزرسانی سفارش.');
        return;
      }
      await onReloadWorkspace();
      setSelectedOrder(null);
      onToast('success', `سفارش ${selectedOrder.orderNumber} با موفقیت به‌روزرسانی شد.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id: number) => {
    const res = await fetch(`/api/admin/orders?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      onToast('error', 'حذف سفارش ناموفق بود.');
      return;
    }
    setConfirmDeleteId(null);
    await onReloadWorkspace();
    onToast('success', 'سفارش حذف شد.');
  };

  const handleExportOrdersCsv = () => {
    const headers = [
      'orderNumber',
      'customerName',
      'customerPhone',
      'status',
      'paymentStatus',
      'paymentMethod',
      'trackingNumber',
      'subtotal',
      'discountAmount',
      'taxAmount',
      'shippingCost',
      'total',
      'createdAt',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredOrders.map((o) =>
      [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        o.status,
        o.paymentStatus,
        o.paymentMethod,
        o.trackingNumber || '',
        o.subtotal,
        o.discountAmount,
        o.taxAmount,
        o.shippingCost,
        o.total,
        o.createdAt,
      ]
        .map(esc)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `molino-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[42px]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'fa'
                  ? 'جستجوی شماره سفارش، نام مشتری، موبایل یا کد رهگیری...'
                  : 'Search order #, customer, phone or tracking...'
              }
              className="w-full bg-transparent text-xs outline-hidden"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            className="min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
          >
            <option value="all">{lang === 'fa' ? 'همه وضعیت‌ها' : 'All Statuses'}</option>
            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_LABELS[st][lang]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportOrdersCsv}
          className="min-h-[42px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === 'fa' ? 'خروجی سفارش‌ها CSV' : 'Export Orders CSV'}</span>
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--pedestal)]/60 text-[var(--ink-muted)]">
                <th className="py-3 px-4 font-semibold">{lang === 'fa' ? 'شماره سفارش' : 'Order #'}</th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'مشتری' : 'Customer'}</th>
                <th className="py-3 px-3 font-semibold hidden md:table-cell">
                  {lang === 'fa' ? 'پرداخت و ارسال' : 'Payment & Shipping'}
                </th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'مبلغ کل' : 'Total'}</th>
                <th className="py-3 px-4 font-semibold text-left">
                  {lang === 'fa' ? 'عملیات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[var(--pedestal)]/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-mono-tech font-bold">{ord.orderNumber}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {new Date(ord.createdAt).toLocaleDateString('fa-IR')}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold">{ord.customerName}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech tabular-nums" dir="ltr">
                      {ord.customerPhone}
                    </div>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell text-[var(--ink-muted)]">
                    <div>
                      {ord.paymentMethod} ·{' '}
                      <strong className="text-[var(--ink)]">{ord.paymentStatus}</strong>
                    </div>
                    {ord.trackingNumber && (
                      <div className="text-[11px] font-mono-tech">کد رهگیری: {ord.trackingNumber}</div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-semibold ${
                        ord.status === 'delivered'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : ord.status === 'cancelled' || ord.status === 'refunded'
                          ? 'text-red-600 dark:text-red-400'
                          : ord.status === 'pending'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-[var(--ink)]'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[ord.status][lang]}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold font-mono-tech tabular-nums whitespace-nowrap">
                    {ord.total.toLocaleString('fa-IR')} {currency}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openOrderModal(ord)}
                        title="جزئیات و مدیریت"
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(ord)}
                        title="فاکتور چاپی"
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === ord.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord.id)}
                            className="px-2 min-h-[32px] rounded bg-red-600 text-white text-[11px] cursor-pointer"
                          >
                            حذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 min-h-[32px] rounded border border-[var(--hairline)] text-[11px] cursor-pointer"
                          >
                            لغو
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ord.id)}
                          title="حذف سفارش"
                          className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-[var(--pedestal)] cursor-pointer"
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

      {/* Order Detail & Fulfillment Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90dvh] bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-t-2xl sm:rounded-xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold font-mono-tech">
                مدیریت سفارش {selectedOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)]">
                <div>
                  <span className="text-[var(--ink-muted)]">مشتری:</span>{' '}
                  <strong>{selectedOrder.customerName}</strong>
                </div>
                <div>
                  <span className="text-[var(--ink-muted)]">تلفن:</span>{' '}
                  <strong className="font-mono-tech">{selectedOrder.customerPhone}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[var(--ink-muted)]">نشانی ارسال:</span>{' '}
                  <span>{selectedOrder.shippingAddress}</span>
                </div>
                <div>
                  <span className="text-[var(--ink-muted)]">درگاه / روش:</span>{' '}
                  <span>
                    {selectedOrder.paymentMethod} ({selectedOrder.shippingMethod || 'ارسال استاندارد'})
                  </span>
                </div>
                <div>
                  <span className="text-[var(--ink-muted)]">کد رهگیری تراکنش:</span>{' '}
                  <span className="font-mono-tech">{selectedOrder.transactionRef || '-'}</span>
                </div>
              </div>

              {/* Line Items */}
              <div className="border border-[var(--hairline)] rounded-xl overflow-hidden">
                <table className="w-full text-right border-collapse">
                  <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)]">
                    <tr>
                      <th className="py-2 px-3">کالا</th>
                      <th className="py-2 px-3">تعداد</th>
                      <th className="py-2 px-3 text-left">جمع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)]">
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3">
                          <div className="font-medium">{item.title}</div>
                          <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech">
                            {item.sku} {item.colorName ? `· ${item.colorName}` : ''}
                          </div>
                        </td>
                        <td className="py-2 px-3 tabular-nums">{item.quantity}</td>
                        <td className="py-2 px-3 text-left font-mono-tech tabular-nums">
                          {item.totalPrice.toLocaleString('fa-IR')} {currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Status & Fulfillment Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">وضعیت سفارش</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">وضعیت پرداخت</label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  >
                    <option value="paid">پرداخت‌شده (Paid)</option>
                    <option value="pending">در انتظار پرداخت (Pending)</option>
                    <option value="refunded">مسترد شده (Refunded)</option>
                    <option value="failed">ناموفق (Failed)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[var(--ink-muted)] mb-1">کد رهگیری مرسوله پستی / باربری</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="TRK-99887766"
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
                  />
                </div>

                {(editStatus === 'cancelled' || editStatus === 'refunded') && (
                  <>
                    <div>
                      <label className="block text-[var(--ink-muted)] mb-1">مبلغ استرداد ({currency})</label>
                      <input
                        type="number"
                        dir="ltr"
                        value={editRefundAmount}
                        onChange={(e) => setEditRefundAmount(e.target.value)}
                        className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 tabular-nums text-left outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--ink-muted)] mb-1">دلیل لغو / استرداد</label>
                      <input
                        type="text"
                        value={editRefundReason}
                        onChange={(e) => setEditRefundReason(e.target.value)}
                        className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-[var(--ink-muted)] mb-1">یادداشت داخلی حسابداری و انبار</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--hairline)]">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedOrder;
                    setSelectedOrder(null);
                    setInvoiceOrder(target);
                  }}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>مشاهده فاکتور</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'در حال ذخیره...' : 'ذخیره وضعیت'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable VAT Invoice Modal */}
      {invoiceOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[92dvh] bg-white text-black rounded-xl shadow-2xl overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between border-b border-black/15 pb-4">
              <div>
                <h2 className="text-lg font-extrabold">{config.brand.siteName}</h2>
                <p className="text-xs text-black/65 mt-1">{config.footer.address}</p>
                <p className="text-xs text-black/65 font-mono-tech">
                  تلفن: {config.footer.phone} · شناسه مالیاتی: {config.storeSettings?.taxId || '-'}
                </p>
              </div>
              <div className="text-left text-xs font-mono-tech space-y-1">
                <div className="font-bold text-sm">فاکتور فروش رسمی</div>
                <div>شماره: {invoiceOrder.orderNumber}</div>
                <div>تاریخ: {new Date(invoiceOrder.createdAt).toLocaleDateString('fa-IR')}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-black/[0.04] text-xs">
              <div>
                <span className="text-black/60">خریدار:</span> <strong>{invoiceOrder.customerName}</strong>
              </div>
              <div>
                <span className="text-black/60">تماس:</span>{' '}
                <strong className="font-mono-tech">{invoiceOrder.customerPhone}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-black/60">نشانی تحویل:</span> {invoiceOrder.shippingAddress}
              </div>
            </div>

            <table className="w-full text-right border-collapse text-xs border border-black/15">
              <thead>
                <tr className="bg-black/[0.05] border-b border-black/15">
                  <th className="py-2 px-3">شرح کالا</th>
                  <th className="py-2 px-3">کد</th>
                  <th className="py-2 px-3">تعداد</th>
                  <th className="py-2 px-3">فی ({currency})</th>
                  <th className="py-2 px-3 text-left">مبلغ کل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {invoiceOrder.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-3 font-medium">
                      {item.title} {item.colorName ? `(${item.colorName})` : ''}
                    </td>
                    <td className="py-2 px-3 font-mono-tech">{item.sku}</td>
                    <td className="py-2 px-3 tabular-nums">{item.quantity}</td>
                    <td className="py-2 px-3 font-mono-tech tabular-nums">
                      {item.unitPrice.toLocaleString('fa-IR')}
                    </td>
                    <td className="py-2 px-3 font-mono-tech tabular-nums text-left font-bold">
                      {item.totalPrice.toLocaleString('fa-IR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-full sm:w-72 space-y-1.5 text-xs border-t border-black/15 pt-3">
                <div className="flex justify-between">
                  <span>جمع جزء:</span>
                  <span className="font-mono-tech tabular-nums">
                    {invoiceOrder.subtotal.toLocaleString('fa-IR')} {currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>تخفیف {invoiceOrder.couponCode ? `(${invoiceOrder.couponCode})` : ''}:</span>
                  <span className="font-mono-tech tabular-nums">
                    -{invoiceOrder.discountAmount.toLocaleString('fa-IR')} {currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>مالیات ارزش افزوده:</span>
                  <span className="font-mono-tech tabular-nums">
                    {invoiceOrder.taxAmount.toLocaleString('fa-IR')} {currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>هزینه حمل:</span>
                  <span className="font-mono-tech tabular-nums">
                    {invoiceOrder.shippingCost.toLocaleString('fa-IR')} {currency}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold border-t border-black/15 pt-2">
                  <span>مبلغ قابل پرداخت:</span>
                  <span className="font-mono-tech tabular-nums">
                    {invoiceOrder.total.toLocaleString('fa-IR')} {currency}
                  </span>
                </div>
              </div>
            </div>

            <div className="no-print pt-4 border-t border-black/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="min-h-[40px] px-4 rounded-lg border border-black/20 text-xs cursor-pointer"
              >
                بستن
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[40px] px-5 rounded-lg bg-black text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ / ذخیره PDF فاکتور</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
