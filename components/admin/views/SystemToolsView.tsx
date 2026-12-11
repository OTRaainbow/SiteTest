'use client';

import React, { useState } from 'react';
import {
  RefreshCw,
  Trash2,
  Play,
  Server,
  Database,
  HardDrive,
  Copy,
  Check,
  Download,
  RotateCcw,
  Code2,
  Activity,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import type {
  ConnectivityReport,
  CronJobRecord,
  SystemHealthSnapshot,
  SystemLogRecord,
} from '@/types/admin';
import { SUPABASE_SCHEMA_SQL, SUPABASE_TABLE_NAMES } from '@/lib/schemaSql';
import type { AdminLang } from '../adminI18n';

interface SystemToolsViewProps {
  lang: AdminLang;
  token: string;
  systemHealth: SystemHealthSnapshot | null;
  connectivity: ConnectivityReport | null;
  verifyingConnectivity: boolean;
  cronJobs: CronJobRecord[];
  systemLogs: SystemLogRecord[];
  onVerifyConnectivity: () => Promise<void>;
  onUpdateSystemData: (payload: {
    systemHealth?: SystemHealthSnapshot;
    cronJobs?: CronJobRecord[];
    systemLogs?: SystemLogRecord[];
  }) => void;
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const SystemToolsView: React.FC<SystemToolsViewProps> = ({
  lang,
  token,
  systemHealth,
  connectivity,
  verifyingConnectivity,
  cronJobs,
  systemLogs,
  onVerifyConnectivity,
  onUpdateSystemData,
  onReloadWorkspace,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [confirmSeed, setConfirmSeed] = useState(false);

  const handleRefreshHealth = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/system', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          systemHealth: SystemHealthSnapshot;
          cronJobs: CronJobRecord[];
          systemLogs: SystemLogRecord[];
        };
        onUpdateSystemData(data);
        onToast('success', 'اطلاعات لحظه‌ای سرور و وضعیت جداول به‌روزرسانی شد.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClearCache = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/system', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'clear-cache' }),
      });
      const data = (await res.json().catch(() => ({}))) as { systemHealth?: SystemHealthSnapshot };
      if (res.ok) {
        if (data.systemHealth) onUpdateSystemData({ systemHealth: data.systemHealth });
        onToast('success', 'کش برنامه و صفحات فروشگاه با موفقیت پاک‌سازی شد.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleInitBucket = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/system', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'init-bucket' }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        created?: boolean;
        error?: string;
        systemHealth?: SystemHealthSnapshot;
      };
      if (!res.ok) {
        onToast('error', data.error || 'ایجاد باکت Storage با خطا مواجه شد.');
        return;
      }
      if (data.systemHealth) onUpdateSystemData({ systemHealth: data.systemHealth });
      await onReloadWorkspace();
      onToast(
        'success',
        data.created
          ? 'باکت molino-media در Supabase Storage ایجاد و آماده شد.'
          : 'باکت molino-media فعال و همگام است.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRunCron = async (jobId: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/system', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'run-cron', jobId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cronJobs?: CronJobRecord[];
        systemLogs?: SystemLogRecord[];
      };
      if (res.ok) {
        onUpdateSystemData({
          cronJobs: data.cronJobs,
          systemLogs: data.systemLogs,
        });
        onToast('success', 'وظیفه زمان‌بندی‌شده (Cron Job) با موفقیت اجرا شد.');
      }
    } finally {
      setBusy(false);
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
        onToast('error', data.error || 'خطا در پاکسازی و بازنشانی پایگاه داده.');
        return;
      }
      setConfirmSeed(false);
      await onReloadWorkspace();
      onToast(
        'success',
        'پایگاه داده به ساختار پایه تمیز (بدون داده نمونه) بازنشانی شد.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSchema = () => {
    const blob = new Blob([SUPABASE_SCHEMA_SQL], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLogs = systemLogs.filter(
    (l) => logLevelFilter === 'all' || l.level === logLevelFilter
  );

  const readyTablesCount = SUPABASE_TABLE_NAMES.filter(
    (tbl) => systemHealth?.tableStatus?.[tbl]?.ready
  ).length;

  return (
    <div className="space-y-6 text-xs">
      {/* Header Actions */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-[var(--accent)]" />
          <div>
            <h2 className="text-sm font-bold">
              {lang === 'fa' ? 'پایش سرور، دیتابیس، Storage و ابزارهای سیستم' : 'System Health, Supabase & Storage'}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono-tech">
              Node {systemHealth?.nodeVersion || '20.x'} · Next.js {systemHealth?.nextVersion || '15.4.9'} ·{' '}
              {systemHealth?.platform || 'linux'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleRefreshHealth}
            className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] inline-flex items-center gap-1.5 font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>بروزرسانی تله‌متری</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleClearCache}
            className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] inline-flex items-center gap-1.5 font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاک‌سازی کش سایت</span>
          </button>
        </div>
      </div>

      {/* Dual-Path Database Connectivity Monitor */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h3 className="text-sm font-bold">
                {lang === 'fa'
                  ? 'مانیتورینگ اتصال دوطرفه وب‌سایت و پنل مدیریت به پایگاه داده'
                  : 'Dual-Path Website & Admin Panel Database Connectivity'}
              </h3>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 tabular-nums">
                {connectivity
                  ? `آخرین بررسی: ${new Date(connectivity.checkedAt).toLocaleString(
                      lang === 'fa' ? 'fa-IR' : 'en-US'
                    )} · وضعیت کلی: ${
                      connectivity.overall === 'connected'
                        ? 'متصل و تاییدشده'
                        : connectivity.overall === 'degraded'
                        ? 'ناپایدار (نیاز به بررسی)'
                        : 'قطع اتصال'
                    }`
                  : 'در حال دریافت گزارش وضعیت اتصال...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy || verifyingConnectivity}
            onClick={onVerifyConnectivity}
            className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] inline-flex items-center gap-1.5 font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${verifyingConnectivity ? 'animate-spin' : ''}`} />
            <span>
              {verifyingConnectivity
                ? 'در حال تست خواندن و نوشتن...'
                : 'تست کامل خواندن و نوشتن (وب‌سایت + پنل)'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Website <-> DB Card */}
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--pedestal)]/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
              <div className="flex items-center gap-2 font-bold">
                <Globe className="w-4 h-4 text-[var(--accent)]" />
                <span>مسیر وب‌سایت ←→ دیتابیس</span>
              </div>
              <span
                className={`font-mono-tech font-bold ${
                  connectivity?.website.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : connectivity?.website.connected
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {!connectivity
                  ? 'Pending'
                  : connectivity.website.ok
                  ? `Connected (${connectivity.website.latencyMs ?? 0}ms)`
                  : connectivity.website.connected
                  ? 'Schema Needed'
                  : 'Disconnected'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[11px] tabular-nums">
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">تنظیمات برند (site_settings)</div>
                <div className="font-bold mt-0.5">
                  {connectivity?.website.settingsPresent ? 'ثبت و فعال ✓' : 'یافت نشد ✕'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">نقطه پایانی سلامت فروشگاه</div>
                <div className="font-mono-tech font-bold mt-0.5" dir="ltr">
                  /api/storefront/health
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">محصولات / برگه‌های زنده</div>
                <div className="font-mono-tech font-bold mt-0.5">
                  {connectivity?.website.counts.products ?? 0} محصول ·{' '}
                  {connectivity?.website.counts.pages ?? 0} برگه
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">مقالات / کدهای تخفیف فعال</div>
                <div className="font-mono-tech font-bold mt-0.5">
                  {connectivity?.website.counts.blogPosts ?? 0} مقاله ·{' '}
                  {connectivity?.website.counts.activeDiscounts ?? 0} تخفیف
                </div>
              </div>
            </div>

            {connectivity?.website.error && (
              <div className="p-2.5 rounded-lg border border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-300 text-[11px]">
                {connectivity.website.error}
              </div>
            )}
          </div>

          {/* Panel <-> DB Card */}
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--pedestal)]/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                <span>مسیر پنل مدیریت ←→ دیتابیس</span>
              </div>
              <span
                className={`font-mono-tech font-bold ${
                  connectivity?.panel.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : connectivity?.panel.connected
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {!connectivity
                  ? 'Pending'
                  : connectivity.panel.ok
                  ? `Connected (${connectivity.panel.latencyMs ?? 0}ms)`
                  : connectivity.panel.connected
                  ? 'Degraded'
                  : 'Disconnected'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[11px] tabular-nums">
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">تست خواندن از جداول (Read)</div>
                <div className="font-bold mt-0.5">
                  {connectivity?.panel.readOk
                    ? `موفق (${connectivity.panel.latencyMs ?? 0}ms)`
                    : 'ناموفق ✕'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">تست نوشتن و تایید (Write Probe)</div>
                <div className="font-bold mt-0.5">
                  {connectivity?.panel.writeOk === true
                    ? `موفق (${connectivity.panel.writeLatencyMs ?? 0}ms)`
                    : connectivity?.panel.writeOk === false
                    ? 'ناموفق ✕'
                    : 'هنوز تست نشده'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">وضعیت ۲۱ جدول دیتابیس</div>
                <div className="font-mono-tech font-bold mt-0.5">
                  {connectivity?.panel.tablesReadyCount ?? readyTablesCount} /{' '}
                  {connectivity?.panel.totalTables ?? SUPABASE_TABLE_NAMES.length} آماده
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                <div className="text-[var(--ink-muted)]">باکت فایل‌ها (Storage)</div>
                <div className="font-bold mt-0.5">
                  {connectivity?.panel.storageBucketReady ? 'آماده و متصل ✓' : 'نیاز به ایجاد'}
                </div>
              </div>
            </div>

            {connectivity?.panel.error && (
              <div className="p-2.5 rounded-lg border border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-300 text-[11px]">
                {connectivity.panel.error}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hardware & Service Metrics */}
      {systemHealth && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">پردازنده (CPU Load Avg)</div>
            <div className="text-lg font-extrabold font-mono-tech tabular-nums">
              {systemHealth.cpuLoadAvg[0]} / {systemHealth.cpuCount} Cores
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech tabular-nums">
              Uptime: {Math.round(systemHealth.uptimeSeconds / 60)} min
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">حافظه RAM و Heap</div>
            <div className="text-lg font-extrabold font-mono-tech tabular-nums">
              {systemHealth.memoryUsedMb} / {systemHealth.memoryTotalMb} MB
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech tabular-nums">
              Node Heap: {systemHealth.heapUsedMb} MB · Disk Est: {systemHealth.diskEstimateMb} MB
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">وضعیت دیتابیس و API</div>
            <div className="text-lg font-extrabold font-mono-tech tabular-nums">
              {systemHealth.supabaseConnected
                ? `Connected (${systemHealth.dbLatencyMs ?? 12}ms)`
                : 'Disconnected / Error'}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              Storefront API: {systemHealth.apiHealth.storefront} · Auth: {systemHealth.apiHealth.auth}
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">گواهینامه SSL و دامنه</div>
            <div className="text-lg font-extrabold font-mono-tech truncate">
              {systemHealth.domainHost}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              SSL: {systemHealth.sslStatus}{' '}
              {systemHealth.sslDaysRemaining !== null
                ? `(${systemHealth.sslDaysRemaining} روز باقیمانده)`
                : ''}
            </div>
          </div>
        </div>
      )}

      {/* Supabase Schema, 21-Table Status & Storage Bucket Diagnostics */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h3 className="text-sm font-bold">
                {lang === 'fa'
                  ? 'وضعیت ۲۱ جدول Supabase، باکت Storage و ساختار پایه پایگاه داده'
                  : 'Supabase 21-Table Diagnostics & Storage Bucket'}
              </h3>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 tabular-nums">
                {systemHealth?.supabaseConfigured
                  ? `جداول آماده: ${readyTablesCount} از ${SUPABASE_TABLE_NAMES.length} · باکت رسانه (${systemHealth.storageBucketName}): ${
                      systemHealth.storageBucketReady ? 'آماده' : 'نیاز به ایجاد'
                    }`
                  : 'اتصال Supabase در متغیرهای محیطی تنظیم نشده یا در دسترس نیست — خواندن داده‌ها مسدود است.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !systemHealth?.supabaseConfigured}
              onClick={handleInitBucket}
              className="min-h-[40px] px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] disabled:opacity-50 inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>ایجاد / همگام‌سازی باکت Storage</span>
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
                setCopiedSql(true);
                setTimeout(() => setCopiedSql(false), 1800);
              }}
              className="min-h-[40px] px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              {copiedSql ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedSql ? 'کپی شد' : 'کپی SQL کامل'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSchema}
              className="min-h-[40px] px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود schema.sql</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSql((p) => !p)}
              className="min-h-[40px] px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showSql ? 'بستن SQL' : 'مشاهده SQL'}</span>
            </button>
          </div>
        </div>

        {/* 21 Tables Status Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {SUPABASE_TABLE_NAMES.map((tableName) => {
            const info = systemHealth?.tableStatus?.[tableName];
            const isReady = Boolean(info?.ready);
            return (
              <div
                key={tableName}
                className="px-3 py-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)]/40 flex items-center justify-between gap-2"
              >
                <span className="font-mono-tech text-[11px] font-semibold truncate" dir="ltr">
                  {tableName}
                </span>
                <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono-tech tabular-nums">
                  <span
                    className={
                      isReady
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-amber-600 dark:text-amber-400 font-semibold'
                    }
                  >
                    {isReady ? 'Ready' : 'Missing'}
                  </span>
                  <span className="text-[var(--ink-muted)]">{info?.count ?? 0}</span>
                </div>
              </div>
            );
          })}
        </div>

        {showSql && (
          <div className="rounded-lg border border-[var(--hairline)] overflow-hidden">
            <pre
              dir="ltr"
              className="p-4 bg-[#0d0d0f] text-gray-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-64"
            >
              {SUPABASE_SCHEMA_SQL}
            </pre>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold">
              پاکسازی داده‌های نمونه و بازنشانی به ساختار پایه (Reset to Clean Structure)
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              تمامی محصولات، سفارش‌ها، بنرها، برگه‌ها و داده‌های آزمایشی قبلی را از پایگاه داده پاک می‌کند و فقط برند، منوها، دسته‌بندی‌های خالی و حساب مدیران را نگه می‌دارد.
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
              disabled={busy}
              onClick={() => setConfirmSeed(true)}
              className="min-h-[40px] px-4 rounded-lg border border-red-600/35 text-red-700 dark:text-red-300 bg-red-500/5 hover:bg-red-500/10 inline-flex items-center gap-1.5 font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی به ساختار پایه تمیز</span>
            </button>
          )}
        </div>
      </div>

      {/* Scheduled Cron Jobs */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
          وظایف زمان‌بندی‌شده سیستم (Cron Jobs)
        </h3>
        <div className="divide-y divide-[var(--hairline)]">
          {cronJobs.map((job) => (
            <div key={job.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold">
                  {lang === 'fa' ? job.nameFa : job.nameEn} ·{' '}
                  <span className="font-mono-tech text-[var(--ink-muted)]">{job.schedule}</span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  {job.summary} · آخرین اجرا:{' '}
                  <span className="tabular-nums">
                    {new Date(job.lastRunAt).toLocaleString('fa-IR')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRunCron(job.id)}
                className="min-h-[40px] px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1 font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>اجرای فوری</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Application & Error Logs */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
          <h3 className="text-sm font-bold">گزارش خطاها و لاگ‌های سرور</h3>
          <div className="flex gap-1.5">
            {(['all', 'info', 'warn', 'error'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLogLevelFilter(lvl)}
                className={`min-h-[34px] px-3 rounded border cursor-pointer ${
                  logLevelFilter === lvl
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent font-bold'
                    : 'bg-[var(--pedestal)] border-[var(--hairline)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-[var(--hairline)] max-h-72 overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <div className="py-6 text-center text-[var(--ink-muted)]">
              لاگی برای نمایش با این فیلتر وجود ندارد.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span
                    className={`font-mono-tech font-bold ml-2 ${
                      log.level === 'error'
                        ? 'text-red-600'
                        : log.level === 'warn'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    [{log.level.toUpperCase()}]
                  </span>
                  <span className="font-mono-tech text-[var(--ink-muted)] ml-2">{log.source}</span>
                  <span>{log.message}</span>
                </div>
                <span className="text-[11px] font-mono-tech text-[var(--ink-muted)] tabular-nums">
                  {new Date(log.createdAt).toLocaleString('fa-IR')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
