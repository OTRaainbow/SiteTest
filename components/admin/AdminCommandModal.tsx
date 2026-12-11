'use client';

import React, { useState, useMemo } from 'react';
import { Search, X, ArrowLeft } from 'lucide-react';
import type { Product } from '@/types/cms';
import type { EnterpriseWorkspacePayload } from '@/types/admin';
import { ADMIN_NAV_ITEMS, type AdminLang, type AdminModuleId } from './adminI18n';

interface AdminCommandModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: AdminLang;
  products: Product[];
  workspace: EnterpriseWorkspacePayload | null;
  allowedModules: AdminModuleId[];
  onNavigate: (tab: AdminModuleId) => void;
}

export const AdminCommandModal: React.FC<AdminCommandModalProps> = ({
  isOpen,
  onClose,
  lang,
  products,
  workspace,
  allowedModules,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: {
      id: string;
      group: string;
      title: string;
      subtitle: string;
      target: AdminModuleId;
    }[] = [];

    for (const item of ADMIN_NAV_ITEMS) {
      if (!allowedModules.includes(item.id)) continue;
      if (
        !q ||
        item.labelFa.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q)
      ) {
        out.push({
          id: `nav-${item.id}`,
          group: lang === 'fa' ? 'بخش‌ها' : 'Modules',
          title: lang === 'fa' ? item.labelFa : item.labelEn,
          subtitle: lang === 'fa' ? item.groupFa : item.groupEn,
          target: item.id,
        });
      }
    }

    if (q) {
      for (const p of products.slice(0, 50)) {
        if (
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        ) {
          out.push({
            id: `prod-${p.id}`,
            group: lang === 'fa' ? 'محصول' : 'Product',
            title: p.title,
            subtitle: `${p.sku} · ${p.price.toLocaleString('fa-IR')} تومان`,
            target: 'products',
          });
        }
      }
      for (const o of workspace?.orders || []) {
        if (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
        ) {
          out.push({
            id: `ord-${o.id}`,
            group: lang === 'fa' ? 'سفارش' : 'Order',
            title: `${o.orderNumber} — ${o.customerName}`,
            subtitle: `${o.total.toLocaleString('fa-IR')} تومان · ${o.status}`,
            target: 'orders',
          });
        }
      }
      for (const c of workspace?.customers || []) {
        if (
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q)
        ) {
          out.push({
            id: `cust-${c.id}`,
            group: lang === 'fa' ? 'مشتری' : 'Customer',
            title: c.name,
            subtitle: `${c.phone} · ${c.ordersCount} سفارش`,
            target: 'customers',
          });
        }
      }
      for (const d of workspace?.discounts || []) {
        if (
          d.code.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q)
        ) {
          out.push({
            id: `disc-${d.id}`,
            group: lang === 'fa' ? 'کد تخفیف' : 'Discount',
            title: `${d.code} — ${d.title}`,
            subtitle: d.type === 'percent' ? `${d.value}%` : `${d.value.toLocaleString('fa-IR')}`,
            target: 'marketing',
          });
        }
      }
    }

    return out.slice(0, 16);
  }, [query, products, workspace, allowedModules, lang]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="جستجوی سراسری پنل مدیریت"
    >
      <div className="w-full max-w-xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[75dvh]">
        <div className="flex items-center gap-2.5 px-4 h-13 border-b border-[var(--hairline)]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'fa'
                ? 'جستجوی محصول، شماره سفارش، مشتری، کد تخفیف یا بخش...'
                : 'Search products, orders, customers, coupons, or sections...'
            }
            className="flex-1 bg-transparent text-xs sm:text-sm outline-hidden"
          />
          <button
            onClick={onClose}
            aria-label="بستن جستجو"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ink-muted)]">
              موردی یافت نشد.
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  onNavigate(r.target);
                  onClose();
                }}
                className="w-full px-3 py-2.5 rounded-lg hover:bg-[var(--pedestal)] flex items-center justify-between gap-3 text-right cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{r.title}</div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate">
                    {r.group} · {r.subtitle}
                  </div>
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
