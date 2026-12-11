'use client';

import React, { useState, useMemo } from 'react';
import { Upload, Search, Trash2, Copy, Check, Plus, X } from 'lucide-react';
import type { MediaAssetRecord, MediaFolder } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface MediaLibraryViewProps {
  lang: AdminLang;
  token: string;
  mediaAssets: MediaAssetRecord[];
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const FOLDERS: { id: 'all' | MediaFolder; fa: string; en: string }[] = [
  { id: 'all', fa: 'همه پوشه‌ها', en: 'All Folders' },
  { id: 'products', fa: 'محصولات', en: 'Products' },
  { id: 'heroes', fa: 'بنرهای اصلی', en: 'Heroes' },
  { id: 'blog', fa: 'مقالات وبلاگ', en: 'Blog' },
  { id: 'branding', fa: 'لوگو و برند', en: 'Branding' },
  { id: 'general', fa: 'عمومی', en: 'General' },
];

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  lang,
  token,
  mediaAssets,
  onReloadWorkspace,
  onToast,
}) => {
  const [folderFilter, setFolderFilter] = useState<'all' | MediaFolder>('all');
  const [search, setSearch] = useState('');
  const [uploadFolder, setUploadFolder] = useState<MediaFolder>('products');
  const [maxWidth, setMaxWidth] = useState(1200);
  const [quality, setQuality] = useState(0.82);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [editingAsset, setEditingAsset] = useState<MediaAssetRecord | null>(null);
  const [urlInput, setUrlInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaAssets.filter((m) => {
      const mFolder = folderFilter === 'all' || m.folder === folderFilter;
      const mQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.altText.toLowerCase().includes(q);
      return mFolder && mQ;
    });
  }, [mediaAssets, folderFilter, search]);

  const handleCompressAndUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onerror = () => {
        setUploading(false);
        onToast('error', 'فایل انتخاب‌شده به عنوان تصویر معتبر پردازش نشد.');
      };
      img.onload = async () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.round(img.width * scale);
          const targetH = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, targetW, targetH);

          const dataUrl = canvas.toDataURL('image/webp', quality);
          const approxBytes = Math.round((dataUrl.length * 3) / 4);

          const res = await fetch('/api/admin/media', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              name: file.name.replace(/\.[^.]+$/, '.webp'),
              folder: uploadFolder,
              url: dataUrl,
              altText: file.name.replace(/\.[^.]+$/, ''),
              mimeType: 'image/webp',
              sizeBytes: approxBytes,
              width: targetW,
              height: targetH,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (!res.ok) {
            onToast('error', data.error || 'خطا در آپلود فایل فشرده‌شده.');
            return;
          }
          await onReloadWorkspace();
          onToast(
            'success',
            `تصویر با ابعاد ${targetW}×${targetH} و حجم ${Math.round(approxBytes / 1024)}KB ثبت شد.`
          );
        } catch {
          onToast('error', 'خطا در ارتباط با سرور هنگام آپلود تصویر.');
        } finally {
          setUploading(false);
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
      else setUploading(false);
    };
    reader.onerror = () => {
      setUploading(false);
      onToast('error', 'خواندن فایل تصویر ناموفق بود.');
    };
    reader.readAsDataURL(file);
  };

  const handleAddExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const res = await fetch('/api/admin/media', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: urlInput.split('/').pop() || 'external-image',
        folder: uploadFolder,
        url: urlInput.trim(),
        altText: 'تصویر فروشگاه رنگ مولینو',
        mimeType: 'image/jpeg',
        sizeBytes: 120000,
      }),
    });
    if (!res.ok) {
      onToast('error', 'افزودن آدرس تصویر ناموفق بود.');
      return;
    }
    setUrlInput('');
    await onReloadWorkspace();
    onToast('success', 'تصویر به کتابخانه رسانه اضافه شد.');
  };

  const handleSaveEditAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const res = await fetch('/api/admin/media', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(editingAsset),
    });
    if (res.ok) {
      setEditingAsset(null);
      await onReloadWorkspace();
      onToast('success', 'مشخصات فایل به‌روزرسانی شد.');
    }
  };

  const handleDeleteAsset = async (id: number) => {
    const res = await fetch(`/api/admin/media?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'فایل حذف شد.');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Upload & Compression Studio */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <div>
            <h2 className="text-sm font-bold">
              {lang === 'fa' ? 'کتابخانه رسانه و فشرده‌سازی خودکار تصاویر' : 'Media Library & Image Compressor'}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              تغییر سایز، تبدیل به فرمت بهینه WebP و مدیریت پوشه‌ها و متن جایگزین (Alt Text)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">پوشه مقصد</label>
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value as MediaFolder)}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
            >
              {FOLDERS.filter((f) => f.id !== 'all').map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fa}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">حداکثر عرض تصویر (px)</label>
            <input
              type="number"
              dir="ltr"
              min={300}
              max={2400}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value) || 1200)}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
            />
          </div>
          <div>
            <label className="block text-[var(--ink-muted)] mb-1">کیفیت فشرده‌سازی WebP</label>
            <select
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
            >
              <option value={0.9}>کیفیت بالا (۹۰٪)</option>
              <option value={0.82}>استاندارد بهینه (۸۲٪)</option>
              <option value={0.65}>فشرده سریع (۶۵٪)</option>
            </select>
          </div>
          <label className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'در حال فشرده‌سازی...' : 'آپلود و بهینه‌سازی تصویر'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleCompressAndUpload}
              className="sr-only"
            />
          </label>
        </div>

        <form onSubmit={handleAddExternalUrl} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[var(--hairline)]">
          <input
            type="text"
            dir="ltr"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="افزودن مستقیم با لینک URL یا مسیر /images/..."
            className="flex-1 min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ثبت لینک تصویر</span>
          </button>
        </form>
      </div>

      {/* Filter & Grid */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FOLDERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFolderFilter(f.id)}
              className={`min-h-[36px] px-3 rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                folderFilter === f.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold'
                  : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-muted)]'
              }`}
            >
              {lang === 'fa' ? f.fa : f.en}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-3 min-h-[38px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام فایل یا Alt..."
            className="bg-transparent outline-hidden"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((asset) => (
          <div
            key={asset.id}
            className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-[var(--pedestal)] overflow-hidden relative">
              <img
                src={asset.url}
                alt={asset.altText}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
              <div>
                <div className="font-semibold truncate">{asset.name}</div>
                <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech tabular-nums mt-0.5">
                  {asset.folder} · {Math.round(asset.sizeBytes / 1024)} KB · {asset.mimeType}
                  {asset.width ? ` · ${asset.width}×${asset.height}` : ''}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate mt-1">
                  Alt: {asset.altText || 'تنظیم‌نشده'}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--hairline)]">
                <button
                  type="button"
                  onClick={() => setEditingAsset(asset)}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  ویرایش نام / Alt
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(asset.url);
                      setCopiedId(asset.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    title="کپی لینک"
                    className="p-1.5 rounded hover:bg-[var(--pedestal)] cursor-pointer"
                  >
                    {copiedId === asset.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAsset(asset.id)}
                    title="حذف فایل"
                    className="p-1.5 rounded hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Asset Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">ویرایش مشخصات فایل</h3>
              <button type="button" onClick={() => setEditingAsset(null)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditAsset} className="p-5 space-y-3">
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">نام فایل</label>
                <input
                  type="text"
                  value={editingAsset.name}
                  onChange={(e) => setEditingAsset({ ...editingAsset, name: e.target.value })}
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">پوشه</label>
                <select
                  value={editingAsset.folder}
                  onChange={(e) =>
                    setEditingAsset({ ...editingAsset, folder: e.target.value as MediaFolder })
                  }
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  {FOLDERS.filter((f) => f.id !== 'all').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.fa}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--ink-muted)] mb-1">متن جایگزین (Alt Text)</label>
                <input
                  type="text"
                  value={editingAsset.altText}
                  onChange={(e) => setEditingAsset({ ...editingAsset, altText: e.target.value })}
                  className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="min-h-[38px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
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
