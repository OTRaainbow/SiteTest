'use client';

import React, { useState } from 'react';
import { X, Plus, Trash2, Upload } from 'lucide-react';
import type {
  CategoryItem,
  Product,
  ProductColor,
  ProductVisualVariant,
} from '@/types/cms';
import { STUDIO_MEDIA } from '@/data/products';

interface AdminProductDrawerProps {
  isOpen: boolean;
  token?: string | null;
  initialProduct: Product | null;
  categories: CategoryItem[];
  saving: boolean;
  onClose: () => void;
  onSave: (productPayload: Omit<Product, 'id'> & { id?: number }) => Promise<void>;
}

const STUDIO_PRESETS = [
  { label: 'رنگ اکریلیک مات', url: STUDIO_MEDIA.acrylicPaint },
  { label: 'رنگ روغنی آلکیدی', url: STUDIO_MEDIA.alkydEnamel },
  { label: 'رنگ اپوکسی صنعتی', url: STUDIO_MEDIA.epoxyCoating },
  { label: 'اسپری حرارتی', url: STUDIO_MEDIA.sprayCan },
  { label: 'غلطک و قلم‌مو', url: STUDIO_MEDIA.rollerBrush },
  { label: 'فضای معماری', url: STUDIO_MEDIA.heroArchitectural },
];

export const AdminProductDrawer: React.FC<AdminProductDrawerProps> = ({
  isOpen,
  token,
  initialProduct,
  categories,
  saving,
  onClose,
  onSave,
}) => {
  const selectableCategories = categories.filter((c) => c.id !== 'all');
  const defaultCat = selectableCategories[0] || {
    id: 'architectural-paint',
    name: 'رنگ ساختمانی',
  };

  const [title, setTitle] = useState(initialProduct?.title || '');
  const [slug, setSlug] = useState(initialProduct?.slug || '');
  const [sku, setSku] = useState(initialProduct?.sku || '');
  const [categorySlug, setCategorySlug] = useState(
    initialProduct?.categorySlug || defaultCat.id
  );
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || '');
  const [price, setPrice] = useState<string>(
    initialProduct ? String(initialProduct.price) : '350000'
  );
  const [oldPrice, setOldPrice] = useState<string>(
    initialProduct?.oldPrice ? String(initialProduct.oldPrice) : ''
  );
  const [rating, setRating] = useState<string>(
    initialProduct ? String(initialProduct.rating) : '5'
  );
  const [badge, setBadge] = useState(initialProduct?.badge || '');
  const [visualVariant, setVisualVariant] = useState<ProductVisualVariant>(
    initialProduct?.visualVariant || 'photo'
  );
  const [image, setImage] = useState(
    initialProduct?.image || STUDIO_MEDIA.acrylicPaint
  );
  const [galleryText, setGalleryText] = useState(
    (initialProduct?.gallery || []).join('\n')
  );
  const [volume, setVolume] = useState(initialProduct?.volume || '');
  const [coverage, setCoverage] = useState(initialProduct?.coverage || '');
  const [dryingTime, setDryingTime] = useState(initialProduct?.dryingTime || '');
  const [finishType, setFinishType] = useState(initialProduct?.finishType || '');
  const [description, setDescription] = useState(
    initialProduct?.description || ''
  );
  const [stockQty, setStockQty] = useState<string>(
    initialProduct?.stockQty !== undefined ? String(initialProduct.stockQty) : '25'
  );
  const [lowStockThreshold, setLowStockThreshold] = useState<string>(
    initialProduct?.lowStockThreshold !== undefined
      ? String(initialProduct.lowStockThreshold)
      : '5'
  );
  const [inStock, setInStock] = useState(initialProduct?.inStock ?? true);
  const [isFeatured, setIsFeatured] = useState(Boolean(initialProduct?.isFeatured));
  const [isBestseller, setIsBestseller] = useState(Boolean(initialProduct?.isBestseller));
  const [isActive, setIsActive] = useState(initialProduct?.isActive !== false);
  const [tagsText, setTagsText] = useState((initialProduct?.tags || []).join('، '));
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(
    initialProduct?.seoDescription || ''
  );
  const [colors, setColors] = useState<ProductColor[]>(
    initialProduct?.colors && initialProduct.colors.length > 0
      ? initialProduct.colors
      : [{ name: 'سفید یخچالی', hex: '#F6F6F4', ral: 'RAL 9010' }]
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  if (!isOpen) return null;

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setFormError('فرمت فایل باید PNG، JPG، WEBP یا GIF باشد.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setFormError('حجم تصویر آپلودی باید کمتر از ۴.۵ مگابایت باشد.');
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      setVisualVariant('photo');

      if (!token) {
        setImage(dataUrl);
        return;
      }

      setUploadingImage(true);
      try {
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            dataUrl,
            folder: 'products',
            fileName: file.name,
            altText: title.trim() || file.name.replace(/\.[^.]+$/, ''),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { url?: string };
        if (res.ok && data.url) {
          setImage(data.url);
        } else {
          setImage(dataUrl);
        }
      } catch {
        setImage(dataUrl);
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddColor = () => {
    setColors((prev) => [
      ...prev,
      { name: 'رنگ جدید', hex: '#849178', ral: 'RAL 6011' },
    ]);
  };

  const handleUpdateColor = (
    idx: number,
    field: keyof ProductColor,
    value: string
  ) => {
    setColors((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
  };

  const handleRemoveColor = (idx: number) => {
    if (colors.length <= 1) return;
    setColors((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('عنوان محصول را وارد کنید.');
      return;
    }

    const numericPrice = Math.round(Number(price));
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setFormError('قیمت محصول نامعتبر است.');
      return;
    }

    const matchedCat = selectableCategories.find((c) => c.id === categorySlug);
    const qtyNum = Math.max(0, Math.round(Number(stockQty) || 0));
    const lowNum = Math.max(0, Math.round(Number(lowStockThreshold) || 5));

    await onSave({
      id: initialProduct?.id,
      title: title.trim(),
      slug: slug.trim() || undefined,
      category: matchedCat?.name || initialProduct?.category || 'رنگ ساختمانی',
      categorySlug,
      subcategory: subcategory.trim() || undefined,
      price: numericPrice,
      oldPrice:
        oldPrice.trim() && Number(oldPrice) > 0
          ? Math.round(Number(oldPrice))
          : undefined,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      reviewsCount: initialProduct?.reviewsCount ?? 0,
      sku: sku.trim(),
      badge: badge.trim() || undefined,
      image: image.trim() || undefined,
      gallery: galleryText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      visualVariant,
      description: description.trim(),
      volume: volume.trim(),
      coverage: coverage.trim(),
      dryingTime: dryingTime.trim(),
      finishType: finishType.trim(),
      colors,
      tags: tagsText
        .split(/[،,]/)
        .map((t) => t.trim())
        .filter(Boolean),
      attributes: initialProduct?.attributes || [],
      inStock: inStock && qtyNum > 0,
      stockQty: qtyNum,
      lowStockThreshold: lowNum,
      isFeatured,
      isBestseller,
      isActive,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-editor-title"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl w-full max-w-3xl max-h-[92dvh] border border-[var(--hairline)] flex flex-col overflow-hidden">
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

        <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
          <h3 id="product-editor-title" className="text-sm sm:text-base font-bold">
            {initialProduct ? `ویرایش محصول: ${initialProduct.title}` : 'افزودن محصول جدید'}
          </h3>
          <button
            onClick={onClose}
            aria-label="بستن ویرایشگر محصول"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {formError && (
              <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  عنوان محصول *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  دسته‌بندی اصلی
                </label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs sm:text-sm outline-hidden cursor-pointer"
                >
                  {selectableCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  زیردسته (Subcategory)
                </label>
                <input
                  type="text"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="مثال: رنگ داخلی بدون بو"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  کد کالا (SKU)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="MLN-ACR-01"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm font-mono-tech text-left outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  نامک URL (Slug)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="acrylic-matte-interior"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm font-mono-tech text-left outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  قیمت فروش (تومان) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  dir="ltr"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm tabular-nums text-left outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  قیمت عادی قبل از حراج (اختیاری)
                </label>
                <input
                  type="number"
                  min="0"
                  dir="ltr"
                  value={oldPrice}
                  onChange={(e) => setOldPrice(e.target.value)}
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs sm:text-sm tabular-nums text-left outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  تعداد موجودی انبار & آستانه هشدار
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    dir="ltr"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    title="تعداد موجودی"
                    className="flex-1 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs sm:text-sm tabular-nums text-left outline-hidden"
                  />
                  <input
                    type="number"
                    min="0"
                    dir="ltr"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    title="حداقل آستانه هشدار"
                    className="w-24 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs sm:text-sm tabular-nums text-left outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5">
                  امتیاز & برچسب کوتاه
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    dir="ltr"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-20 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs tabular-nums text-left outline-hidden"
                  />
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="برچسب (پرفروش‌ترین)"
                    className="flex-1 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[var(--pedestal)]/70 border border-[var(--hairline)] text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => setInStock(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>موجود در انبار</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>محصول ویژه (Featured)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>پرفروش (Bestseller)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>فعال و قابل مشاهده در سایت</span>
              </label>
            </div>

            <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[var(--ink)]">
                  تصویر اصلی، گالری و سبک نمایش
                </label>
                <select
                  value={visualVariant}
                  onChange={(e) =>
                    setVisualVariant(e.target.value as ProductVisualVariant)
                  }
                  className="min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden cursor-pointer"
                >
                  <option value="photo">نمایش عکس محصول</option>
                  <option value="brush">تصویر برداری قلم‌مو</option>
                  <option value="insulation">تصویر برداری سطل عایق</option>
                  <option value="solvent">تصویر برداری گالن حلال</option>
                </select>
              </div>

              {visualVariant === 'photo' && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-xs text-left outline-hidden focus:border-[var(--ink)]"
                    />
                    <label className="min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingImage ? 'در حال آپلود...' : 'آپلود فایل'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={uploadingImage}
                        onChange={handleImageFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                    {STUDIO_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setImage(preset.url)}
                        className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors ${
                          image === preset.url
                            ? 'border-[var(--ink)] bg-[var(--pedestal)] font-semibold'
                            : 'border-[var(--hairline)] hover:bg-[var(--pedestal)]/60'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-5 h-5 rounded object-cover"
                        />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      لینک تصاویر گالری (هر آدرس در یک خط)
                    </label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      value={galleryText}
                      onChange={(e) => setGalleryText(e.target.value)}
                      placeholder="/images/paint-1.jpg"
                      className="w-full rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] p-2.5 text-xs font-mono-tech text-left outline-hidden"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  حجم / بسته‌بندی
                </label>
                <input
                  type="text"
                  value={volume}
                  onChange={(e) => setVolume(e.target.value)}
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden focus:border-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  میزان پوشش‌دهی
                </label>
                <input
                  type="text"
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden focus:border-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  زمان خشک شدن
                </label>
                <input
                  type="text"
                  value={dryingTime}
                  onChange={(e) => setDryingTime(e.target.value)}
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden focus:border-[var(--ink)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  جلا / فینیش سطح
                </label>
                <input
                  type="text"
                  value={finishType}
                  onChange={(e) => setFinishType(e.target.value)}
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  برچسب‌ها (Tags — جداشده با کاما)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="قابل شستشو، بدون بو، پایه آب"
                  className="w-full min-h-[42px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-xs outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--ink-muted)] mb-1">
                  توضیحات فنی محصول
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 text-xs leading-relaxed outline-hidden focus:border-[var(--ink)]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  طیف‌های رنگی محصول
                </span>
                <button
                  type="button"
                  onClick={handleAddColor}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] text-xs font-semibold cursor-pointer hover:bg-[var(--canvas)]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن رنگ</span>
                </button>
              </div>

              <div className="space-y-2">
                {colors.map((col, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)]"
                  >
                    <input
                      type="color"
                      value={col.hex}
                      onChange={(e) => handleUpdateColor(idx, 'hex', e.target.value)}
                      className="w-10 h-10 rounded border border-[var(--hairline)] bg-transparent cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={col.name}
                      onChange={(e) => handleUpdateColor(idx, 'name', e.target.value)}
                      placeholder="نام شید"
                      className="flex-1 min-w-[120px] min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs outline-hidden"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={col.ral || ''}
                      onChange={(e) => handleUpdateColor(idx, 'ral', e.target.value)}
                      placeholder="RAL 9010"
                      className="w-28 min-h-[40px] bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-2.5 text-xs font-mono-tech text-left outline-hidden"
                    />
                    <button
                      type="button"
                      disabled={colors.length <= 1}
                      onClick={() => handleRemoveColor(idx)}
                      aria-label="حذف رنگ"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-500 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1">
                  عنوان سئو اختصاصی (Meta Title)
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--ink-muted)] mb-1">
                  توضیحات متای محصول
                </label>
                <input
                  type="text"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-[var(--pedestal)] border-t border-[var(--hairline)] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-xs font-medium cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'در حال ذخیره...'
                : initialProduct
                ? 'ذخیره تغییرات محصول'
                : 'ثبت محصول جدید'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
