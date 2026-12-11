'use client';

import React, { useState, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2, X, ShieldBan, CheckCircle2 } from 'lucide-react';
import type { SiteConfig } from '@/types/cms';
import type { CustomerGroup, CustomerRecord, OrderRecord } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface CustomersViewProps {
  lang: AdminLang;
  token: string;
  config: SiteConfig;
  customers: CustomerRecord[];
  orders: OrderRecord[];
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const GROUP_LABELS: Record<CustomerGroup, { fa: string; en: string }> = {
  regular: { fa: 'خریدار عادی', en: 'Regular' },
  vip: { fa: 'مشتری ویژه (VIP)', en: 'VIP' },
  painter: { fa: 'استادکار نقاش', en: 'Painter Pro' },
  contractor: { fa: 'پیمانکار و شرکت', en: 'Contractor' },
};

export const CustomersView: React.FC<CustomersViewProps> = ({
  lang,
  token,
  config,
  customers,
  orders,
  onReloadWorkspace,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | CustomerGroup>('all');
  const [editingCustomer, setEditingCustomer] = useState<Partial<CustomerRecord> | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<CustomerRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const currency = config.storeSettings?.currencyLabel || 'تومان';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const mGroup = groupFilter === 'all' || c.group === groupFilter;
      const mQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q);
      return mGroup && mQ;
    });
  }, [customers, search, groupFilter]);

  const customerOrders = useMemo(() => {
    if (!historyCustomer) return [];
    return orders.filter(
      (o) =>
        o.customerId === historyCustomer.id ||
        o.customerPhone === historyCustomer.phone
    );
  }, [historyCustomer, orders]);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editingCustomer.name?.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editingCustomer),
      });
      if (!res.ok) {
        onToast('error', 'خطا در ثبت اطلاعات مشتری.');
        return;
      }
      await onReloadWorkspace();
      setEditingCustomer(null);
      onToast('success', 'اطلاعات مشتری با موفقیت ذخیره شد.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBlock = async (cust: CustomerRecord) => {
    const res = await fetch('/api/admin/customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...cust,
        status: cust.status === 'active' ? 'blocked' : 'active',
      }),
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast(
        'success',
        cust.status === 'active' ? 'حساب مشتری مسدود شد.' : 'حساب مشتری فعال گردید.'
      );
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/customers?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteId(null);
      await onReloadWorkspace();
      onToast('success', 'حساب مشتری حذف شد.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[42px]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === 'fa' ? 'جستجوی نام، موبایل، شهر یا ایمیل...' : 'Search customer, phone, city...'
              }
              className="w-full bg-transparent text-xs outline-hidden"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value as 'all' | CustomerGroup)}
            className="min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
          >
            <option value="all">{lang === 'fa' ? 'همه گروه‌های مشتریان' : 'All Groups'}</option>
            {(Object.keys(GROUP_LABELS) as CustomerGroup[]).map((g) => (
              <option key={g} value={g}>
                {GROUP_LABELS[g][lang]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            setEditingCustomer({
              name: '',
              phone: '',
              email: '',
              city: 'تهران',
              address: '',
              group: 'regular',
              status: 'active',
              internalNotes: '',
            })
          }
          className="min-h-[42px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'fa' ? 'مشتری جدید' : 'Add Customer'}</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--pedestal)]/60 text-[var(--ink-muted)]">
                <th className="py-3 px-4 font-semibold">{lang === 'fa' ? 'نام مشتری' : 'Customer'}</th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'تماس و شهر' : 'Contact & City'}</th>
                <th className="py-3 px-3 font-semibold hidden md:table-cell">
                  {lang === 'fa' ? 'گروه' : 'Group'}
                </th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'تعداد / مجموع خرید' : 'Lifetime Spend'}</th>
                <th className="py-3 px-3 font-semibold hidden lg:table-cell">
                  {lang === 'fa' ? 'وضعیت' : 'Status'}
                </th>
                <th className="py-3 px-4 font-semibold text-left">
                  {lang === 'fa' ? 'عملیات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {filtered.map((cust) => (
                <tr key={cust.id} className="hover:bg-[var(--pedestal)]/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold">{cust.name}</div>
                    {cust.email && (
                      <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech">{cust.email}</div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-mono-tech tabular-nums">{cust.phone}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">{cust.city || '-'}</div>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell">{GROUP_LABELS[cust.group][lang]}</td>
                  <td className="py-3 px-3 font-mono-tech tabular-nums">
                    <button
                      type="button"
                      onClick={() => setHistoryCustomer(cust)}
                      className="text-right hover:underline cursor-pointer"
                    >
                      <div className="font-bold">
                        {cust.totalSpent.toLocaleString('fa-IR')} {currency}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {cust.ordersCount} سفارش · مشاهده سوابق
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-3 hidden lg:table-cell">
                    {cust.status === 'active' ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-medium">فعال</span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400 font-medium">مسدود</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(cust)}
                        title="ویرایش پروفایل و یادداشت"
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(cust)}
                        title={cust.status === 'active' ? 'مسدود کردن حساب' : 'فعال‌سازی حساب'}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                      >
                        {cust.status === 'active' ? (
                          <ShieldBan className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                      </button>
                      {confirmDeleteId === cust.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(cust.id)}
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
                          onClick={() => setConfirmDeleteId(cust.id)}
                          title="حذف"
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

      {/* Add/Edit Customer Modal */}
      {editingCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-t-2xl sm:rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingCustomer.id ? 'ویرایش پروفایل مشتری' : 'ثبت مشتری جدید'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-2 text-[var(--ink-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">نام کامل *</label>
                  <input
                    type="text"
                    required
                    value={editingCustomer.name || ''}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">تلفن همراه *</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={editingCustomer.phone || ''}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left font-mono-tech outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">ایمیل</label>
                  <input
                    type="email"
                    dir="ltr"
                    value={editingCustomer.email || ''}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">گروه مشتری</label>
                  <select
                    value={editingCustomer.group || 'regular'}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({
                        ...prev,
                        group: e.target.value as CustomerGroup,
                      }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  >
                    {(Object.keys(GROUP_LABELS) as CustomerGroup[]).map((g) => (
                      <option key={g} value={g}>
                        {GROUP_LABELS[g][lang]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">شهر</label>
                  <input
                    type="text"
                    value={editingCustomer.city || ''}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[var(--ink-muted)] mb-1">وضعیت</label>
                  <select
                    value={editingCustomer.status || 'active'}
                    onChange={(e) =>
                      setEditingCustomer((prev) => ({
                        ...prev,
                        status: e.target.value as 'active' | 'blocked',
                      }))
                    }
                    className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  >
                    <option value="active">فعال</option>
                    <option value="blocked">مسدود</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">نشانی کامل</label>
                <input
                  type="text"
                  value={editingCustomer.address || ''}
                  onChange={(e) =>
                    setEditingCustomer((prev) => ({ ...prev, address: e.target.value }))
                  }
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">یادداشت داخلی CRM</label>
                <textarea
                  rows={2}
                  value={editingCustomer.internalNotes || ''}
                  onChange={(e) =>
                    setEditingCustomer((prev) => ({ ...prev, internalNotes: e.target.value }))
                  }
                  className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-2.5 outline-hidden"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  {saving ? 'در حال ثبت...' : 'ذخیره پروفایل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Order History Modal */}
      {historyCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">سوابق سفارش: {historyCustomer.name}</h3>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="p-2 text-[var(--ink-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-[70dvh] overflow-y-auto space-y-2.5 text-xs">
              {customerOrders.length === 0 ? (
                <div className="py-8 text-center text-[var(--ink-muted)]">
                  سفارشی برای این مشتری ثبت نشده است.
                </div>
              ) : (
                customerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-mono-tech font-bold">{ord.orderNumber}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {new Date(ord.createdAt).toLocaleDateString('fa-IR')} · {ord.items.length} قلم کالا
                      </div>
                    </div>
                    <div className="text-left font-mono-tech tabular-nums">
                      <div className="font-bold">
                        {ord.total.toLocaleString('fa-IR')} {currency}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{ord.status}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
