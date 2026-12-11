'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Copy,
  Trash2,
  Download,
  Upload,
  CheckSquare,
  Square,
  X,
} from 'lucide-react';
import type { CategoryItem, Product } from '@/types/cms';
import type { AdminLang } from '../adminI18n';

interface ProductsViewProps {
  lang: AdminLang;
  token: string;
  currencyLabel: string;
  products: Product[];
  categories: CategoryItem[];
  onOpenCreate: () => void;
  onOpenEdit: (product: Product) => void;
  onDuplicate: (product: Product) => Promise<void>;
  onDelete: (productId: number) => Promise<void>;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  lang,
  token,
  currencyLabel,
  products,
  categories,
  onOpenCreate,
  onOpenEdit,
  onDuplicate,
  onDelete,
  onReloadWorkspace,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out' | 'inactive'>('all');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Bulk action bar inputs
  const [priceDeltaPercent, setPriceDeltaPercent] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Import CSV/JSON modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState(
    'title,sku,category,categorySlug,price,stockQty\nرنگ اکریلیک تست,MLN-TST-99,رنگ ساختمانی,architectural-paint,420000,15'
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = catFilter === 'all' || p.categorySlug === catFilter;
      const matchesQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q));

      const qty = p.stockQty ?? 0;
      const low = p.lowStockThreshold ?? 5;
      let matchesStock = true;
      if (stockFilter === 'in') matchesStock = p.inStock && qty > 0;
      else if (stockFilter === 'low') matchesStock = p.inStock && qty > 0 && qty <= low;
      else if (stockFilter === 'out') matchesStock = !p.inStock || qty <= 0;
      else if (stockFilter === 'inactive') matchesStock = p.isActive === false;

      return matchesCat && matchesQ && matchesStock;
    });
  }, [products, search, catFilter, stockFilter]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const handleBulkPatch = async (patch: Record<string, unknown>) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'bulk-update',
          ids: selectedIds,
          patch,
        }),
      });
      if (!res.ok) {
        onToast('error', 'خطا در ویرایش گروهی محصولات.');
        return;
      }
      await onReloadWorkspace();
      setSelectedIds([]);
      setPriceDeltaPercent('');
      onToast('success', 'ویرایش گروهی محصولات با موفقیت انجام شد.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch(`/api/admin/products?ids=${selectedIds.join(',')}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onToast('error', 'حذف گروهی محصولات ناموفق بود.');
        return;
      }
      await onReloadWorkspace();
      setSelectedIds([]);
      setConfirmBulkDelete(false);
      onToast('success', 'محصولات انتخاب‌شده حذف شدند.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'title',
      'sku',
      'category',
      'categorySlug',
      'subcategory',
      'price',
      'oldPrice',
      'stockQty',
      'inStock',
      'isFeatured',
      'isBestseller',
      'isActive',
    ];
    const escapeCell = (val: unknown) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = filteredProducts.map((p) =>
      [
        p.id,
        p.title,
        p.sku,
        p.category,
        p.categorySlug,
        p.subcategory || '',
        p.price,
        p.oldPrice || '',
        p.stockQty ?? 0,
        p.inStock,
        Boolean(p.isFeatured),
        Boolean(p.isBestseller),
        p.isActive !== false,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `molino-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = importText.trim();
    if (!raw) return;

    let items: Record<string, unknown>[] = [];
    if (raw.startsWith('[')) {
      try {
        items = JSON.parse(raw) as Record<string, unknown>[];
      } catch {
        onToast('error', 'فرمت JSON نامعتبر است.');
        return;
      }
    } else {
      const lines = raw.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) {
        onToast('error', 'حداقل یک ردیف داده پس از هدر CSV لازم است.');
        return;
      }
      const cols = lines[0].split(',').map((c) => c.trim());
      for (const line of lines.slice(1)) {
        const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        const obj: Record<string, unknown> = {};
        cols.forEach((col, i) => {
          if (col === 'price' || col === 'oldPrice' || col === 'stockQty') {
            obj[col] = Number(vals[i]) || 0;
          } else {
            obj[col] = vals[i];
          }
        });
        items.push(obj);
      }
    }

    setBulkBusy(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'bulk-import', items }),
      });
      const data = (await res.json().catch(() => ({}))) as { count?: number; error?: string };
      if (!res.ok) {
        onToast('error', data.error || 'خطا در درون‌ریزی محصولات.');
        return;
      }
      await onReloadWorkspace();
      setShowImportModal(false);
      onToast('success', `${data.count || 0} محصول با موفقیت درون‌ریزی شد.`);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="flex items-center gap-2 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 min-h-[42px]">
              <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'fa' ? 'جستجو در نام، SKU یا تگ...' : 'Search name, SKU or tag...'}
                className="w-full bg-transparent text-xs outline-hidden"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
              className="min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
            >
              <option value="all">{lang === 'fa' ? 'همه وضعیت‌های انبار' : 'All Stock States'}</option>
              <option value="in">{lang === 'fa' ? 'موجود در انبار' : 'In Stock'}</option>
              <option value="low">{lang === 'fa' ? 'موجودی رو به اتمام' : 'Low Stock'}</option>
              <option value="out">{lang === 'fa' ? 'ناموجود' : 'Out of Stock'}</option>
              <option value="inactive">{lang === 'fa' ? 'غیرفعال (پیش‌نویس)' : 'Disabled'}</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'خروجی اکسل CSV' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'درون‌ریزی' : 'Import'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreate}
              className="min-h-[42px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'fa' ? 'محصول جدید' : 'Add Product'}</span>
            </button>
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-semibold">
              {selectedIds.length} {lang === 'fa' ? 'محصول انتخاب شده:' : 'selected:'}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  dir="ltr"
                  value={priceDeltaPercent}
                  onChange={(e) => setPriceDeltaPercent(e.target.value)}
                  placeholder="مثلاً 10 یا -10"
                  className="w-28 min-h-[34px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded px-2 text-xs text-left outline-hidden"
                />
                <button
                  type="button"
                  disabled={bulkBusy || !priceDeltaPercent}
                  onClick={() =>
                    handleBulkPatch({ priceDeltaPercent: Number(priceDeltaPercent) })
                  }
                  className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] bg-[var(--pedestal)] font-semibold cursor-pointer disabled:opacity-40"
                >
                  تغییر قیمت %
                </button>
              </div>

              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkPatch({ isActive: true })}
                className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] bg-[var(--pedestal)] cursor-pointer"
              >
                فعال‌سازی
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkPatch({ isActive: false })}
                className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] bg-[var(--pedestal)] cursor-pointer"
              >
                غیرفعال‌سازی
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkPatch({ isFeatured: true })}
                className="min-h-[34px] px-2.5 rounded border border-[var(--hairline)] bg-[var(--pedestal)] cursor-pointer"
              >
                نشان ویژه
              </button>

              {confirmBulkDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={handleBulkDelete}
                    className="min-h-[34px] px-3 rounded bg-red-600 text-white font-semibold cursor-pointer"
                  >
                    تایید حذف گروهی
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="min-h-[34px] px-2 rounded border border-[var(--hairline)] cursor-pointer"
                  >
                    لغو
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="min-h-[34px] px-3 rounded border border-red-500/30 text-red-600 dark:text-red-400 cursor-pointer"
                >
                  حذف انتخاب‌ها
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Products Table */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--pedestal)]/60 text-[var(--ink-muted)]">
                <th className="py-3 px-3 w-10">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label="انتخاب همه"
                    className="p-1 cursor-pointer"
                  >
                    {selectedIds.length === filteredProducts.length && filteredProducts.length > 0 ? (
                      <CheckSquare className="w-4 h-4 text-[var(--accent)]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'محصول' : 'Product'}</th>
                <th className="py-3 px-3 font-semibold hidden sm:table-cell">SKU</th>
                <th className="py-3 px-3 font-semibold hidden md:table-cell">
                  {lang === 'fa' ? 'دسته‌بندی' : 'Category'}
                </th>
                <th className="py-3 px-3 font-semibold">{lang === 'fa' ? 'قیمت' : 'Price'}</th>
                <th className="py-3 px-3 font-semibold hidden lg:table-cell">
                  {lang === 'fa' ? 'موجودی انبار' : 'Inventory'}
                </th>
                <th className="py-3 px-4 font-semibold text-left">
                  {lang === 'fa' ? 'عملیات' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {filteredProducts.map((product) => {
                const qty = product.stockQty ?? 0;
                const low = product.lowStockThreshold ?? 5;
                const isSelected = selectedIds.includes(product.id);
                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-[var(--pedestal)]/40 transition-colors ${
                      product.isActive === false ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSelect(product.id)}
                        aria-label={`انتخاب ${product.title}`}
                        className="p-1 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-[var(--accent)]" />
                        ) : (
                          <Square className="w-4 h-4 text-[var(--ink-muted)]" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-3">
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
                              style={{ backgroundColor: product.colors[0]?.hex || '#849178' }}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--ink)] line-clamp-1">
                            {product.title}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)] truncate">
                            {product.isFeatured ? 'ویژه · ' : ''}
                            {product.isBestseller ? 'پرفروش · ' : ''}
                            {product.isActive === false ? 'غیرفعال' : product.volume || product.sku}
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
                      {product.subcategory ? ` · ${product.subcategory}` : ''}
                    </td>
                    <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                      <div className="font-bold font-mono-tech">
                        {product.price.toLocaleString('fa-IR')} {currencyLabel}
                      </div>
                      {product.oldPrice && (
                        <div className="text-[11px] text-[var(--ink-muted)] line-through font-mono-tech">
                          {product.oldPrice.toLocaleString('fa-IR')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 hidden lg:table-cell whitespace-nowrap tabular-nums">
                      {!product.inStock || qty <= 0 ? (
                        <span className="text-red-600 dark:text-red-400 font-semibold">ناموجود (۰)</span>
                      ) : qty <= low ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          کمبود ({qty} عدد)
                        </span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                          موجود ({qty} عدد)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenEdit(product)}
                          title="ویرایش"
                          className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(product)}
                          title="تکثیر محصول"
                          className="min-w-[36px] min-h-[36px] rounded-lg hidden sm:flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === product.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(product.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 min-h-[32px] rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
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
                            onClick={() => setConfirmDeleteId(product.id)}
                            title="حذف"
                            className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-[var(--pedestal)] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Import Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">درون‌ریزی گروهی محصولات (CSV یا JSON)</h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
              <p className="text-xs text-[var(--ink-muted)]">
                داده‌های CSV (با ستون‌های title, sku, category, categorySlug, price, stockQty) یا آرایه JSON را وارد کنید:
              </p>
              <textarea
                rows={7}
                dir="ltr"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 text-xs font-mono-tech text-left outline-hidden"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] text-xs cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={bulkBusy}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold cursor-pointer"
                >
                  {bulkBusy ? 'در حال ثبت...' : 'اجرای درون‌ریزی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
