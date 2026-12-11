'use client';

import React, { useState } from 'react';
import {
  Database,
  Download,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';
import type { BackupRecord, BackupScheduleConfig } from '@/types/admin';
import { SUPABASE_SCHEMA_SQL } from '@/lib/schemaSql';
import type { AdminLang } from '../adminI18n';

interface BackupRestoreViewProps {
  lang: AdminLang;
  token: string;
  supabaseConnected: boolean;
  tablesReady: boolean;
  dataSource: string;
  backups: BackupRecord[];
  backupSchedule: BackupScheduleConfig;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const BackupRestoreView: React.FC<BackupRestoreViewProps> = ({
  lang,
  token,
  supabaseConnected,
  tablesReady,
  dataSource,
  backups,
  backupSchedule,
  onReloadWorkspace,
  onToast,
}) => {
  const [label, setLabel] = useState('');
  const [scheduleEnabled, setScheduleEnabled] = useState(backupSchedule.enabled);
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>(backupSchedule.frequency);
  const [retentionCount, setRetentionCount] = useState(backupSchedule.retentionCount);
  const [confirmRestoreId, setConfirmRestoreId] = useState<number | null>(null);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'create',
          label: label.trim() || undefined,
        }),
      });
      if (!res.ok) {
        onToast('error', 'ایجاد نسخه پشتیبان با خطا مواجه شد.');
        return;
      }
      setLabel('');
      await onReloadWorkspace();
      onToast('success', 'نسخه پشتیبان کامل از دیتابیس و تنظیمات ذخیره شد.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSchedule = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'schedule',
          enabled: scheduleEnabled,
          frequency,
          retentionCount,
        }),
      });
      if (res.ok) {
        await onReloadWorkspace();
        onToast('success', 'زمان‌بندی بکاپ خودکار ذخیره شد.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadBackup = async (id: number) => {
    const res = await fetch(`/api/admin/backups?download=${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      onToast('error', 'دانلود فایل بکاپ ناموفق بود.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `molino-backup-${id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = async (id: number) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/backups', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        onToast('error', 'بازیابی نسخه پشتیبان ناموفق بود.');
        return;
      }
      setConfirmRestoreId(null);
      await onReloadWorkspace();
      onToast('success', 'تمامی اطلاعات از نسخه پشتیبان انتخاب‌شده بازیابی شد.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBackup = async (id: number) => {
    const res = await fetch(`/api/admin/backups?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'نسخه پشتیبان حذف شد.');
    }
  };

  const handleResetToCleanStructure = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onToast('error', data.error || 'خطا در پاکسازی و بازنشانی دیتابیس.');
        return;
      }
      setConfirmSeed(false);
      await onReloadWorkspace();
      onToast('success', 'پایگاه داده به ساختار پایه تمیز (بدون داده نمونه) بازنشانی شد.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {backupSchedule.lastFailedNotice && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{backupSchedule.lastFailedNotice}</span>
        </div>
      )}

      {/* Manual Backup & Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
            {lang === 'fa' ? 'ایجاد نسخه پشتیبان دستی (دیتابیس + سایت)' : 'Create Manual Backup'}
          </h2>
          <form onSubmit={handleCreateBackup} className="space-y-3">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="عنوان نسخه پشتیبان (مثلاً پیش از جشنواره)"
              className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? 'در حال ایجاد بکاپ...' : 'ساخت نسخه پشتیبان فوری'}</span>
            </button>
          </form>
        </div>

        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
            زمان‌بندی بکاپ خودکار
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={scheduleEnabled}
                onChange={(e) => setScheduleEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>بکاپ خودکار فعال</span>
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly')}
              className="min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
            >
              <option value="daily">روزانه (Daily)</option>
              <option value="weekly">هفتگی (Weekly)</option>
            </select>
            <input
              type="number"
              min={3}
              max={30}
              dir="ltr"
              value={retentionCount}
              onChange={(e) => setRetentionCount(Number(e.target.value) || 14)}
              title="حداکثر تعداد نسخه‌های نگهداری"
              className="min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 text-left outline-hidden"
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveSchedule}
            className="min-h-[38px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] font-semibold cursor-pointer"
          >
            ذخیره تنظیمات زمان‌بندی
          </button>
        </div>
      </div>

      {/* Backup Versions List */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
          نسخه‌های پشتیبان و تاریخچه بازیابی ({backups.length})
        </h3>
        <div className="divide-y divide-[var(--hairline)]">
          {backups.length === 0 ? (
            <div className="py-6 text-center text-[var(--ink-muted)]">
              هنوز نسخه پشتیبانی در پایگاه داده ثبت نشده است.
            </div>
          ) : (
            backups.map((bk) => (
              <div key={bk.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">
                    {bk.label} ·{' '}
                    <span className="font-mono-tech text-[var(--ink-muted)]">
                      {Math.round(bk.sizeBytes / 1024)} KB
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    {bk.trigger} · توسط {bk.createdBy} · {new Date(bk.createdAt).toLocaleString('fa-IR')}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadBackup(bk.id)}
                    className="min-h-[34px] px-3 rounded border border-[var(--hairline)] bg-[var(--pedestal)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود JSON</span>
                  </button>
                  {confirmRestoreId === bk.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRestoreBackup(bk.id)}
                        className="min-h-[34px] px-3 rounded bg-amber-600 text-white font-bold cursor-pointer"
                      >
                        تایید بازگردانی کل داده‌ها
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreId(null)}
                        className="min-h-[34px] px-2 rounded border border-[var(--hairline)] cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRestoreId(bk.id)}
                      className="min-h-[34px] px-3 rounded border border-[var(--hairline)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>بازیابی</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteBackup(bk.id)}
                    className="p-2 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Supabase PostgreSQL Schema & Clean Reset */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-sm font-bold">اسکیمای SQL پروژه Supabase و بازنشانی به ساختار پایه</h3>
          </div>
          <span className="text-[11px] font-mono-tech text-[var(--ink-muted)]">
            {supabaseConnected ? (tablesReady ? 'Supabase Active' : 'Needs SQL Schema') : dataSource}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--hairline)] overflow-hidden">
          <div className="px-4 py-2 bg-[var(--pedestal)] border-b border-[var(--hairline)] flex items-center justify-between">
            <span className="font-mono-tech font-semibold" dir="ltr">
              supabase/schema.sql
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                setCopiedSql(true);
                setTimeout(() => setCopiedSql(false), 1800);
              }}
              className="min-h-[32px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--hairline)] inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'کپی شد' : 'کپی SQL کامل'}</span>
            </button>
          </div>
          <pre
            dir="ltr"
            className="p-4 bg-[#0d0d0f] text-gray-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-56"
          >
            {SUPABASE_SCHEMA_SQL}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div>
            <div className="font-bold">
              پاکسازی داده‌های نمونه و بازنشانی به ساختار پایه (Reset to Clean Structure)
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              محصولات، سفارش‌ها، مشتریان، بنرها، برگه‌ها و داده‌های آزمایشی را پاک می‌کند و فقط برند، منوها، دسته‌بندی‌ها و حساب‌های مدیران را نگه می‌دارد.
            </div>
          </div>

          {confirmSeed ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleResetToCleanStructure}
                className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
              >
                تایید پاکسازی و بازنشانی کامل
              </button>
              <button
                type="button"
                onClick={() => setConfirmSeed(false)}
                className="min-h-[40px] px-3 rounded-lg border border-[var(--hairline)] cursor-pointer"
              >
                انصراف
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSeed(true)}
              className="min-h-[40px] px-4 rounded-lg border border-red-600/35 text-red-700 dark:text-red-300 bg-red-500/5 hover:bg-red-500/10 inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی به ساختار پایه تمیز</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
