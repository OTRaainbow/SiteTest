'use client';

import React, { useState } from 'react';
import { RefreshCw, Trash2, Play, Server } from 'lucide-react';
import type { CronJobRecord, SystemHealthSnapshot, SystemLogRecord } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface SystemToolsViewProps {
  lang: AdminLang;
  token: string;
  systemHealth: SystemHealthSnapshot | null;
  cronJobs: CronJobRecord[];
  systemLogs: SystemLogRecord[];
  onUpdateSystemData: (payload: {
    systemHealth?: SystemHealthSnapshot;
    cronJobs?: CronJobRecord[];
    systemLogs?: SystemLogRecord[];
  }) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const SystemToolsView: React.FC<SystemToolsViewProps> = ({
  lang,
  token,
  systemHealth,
  cronJobs,
  systemLogs,
  onUpdateSystemData,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');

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
        onToast('success', 'اطلاعات لحظه‌ای سرور به‌روزرسانی شد.');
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
      const data = (await res.json().catch(() => ({}))) as { cronJobs?: CronJobRecord[] };
      if (res.ok) {
        if (data.cronJobs) onUpdateSystemData({ cronJobs: data.cronJobs });
        onToast('success', 'وظیفه زمان‌بندی‌شده (Cron Job) با موفقیت اجرا شد.');
      }
    } finally {
      setBusy(false);
    }
  };

  const filteredLogs = systemLogs.filter(
    (l) => logLevelFilter === 'all' || l.level === logLevelFilter
  );

  return (
    <div className="space-y-6 text-xs">
      {/* Header Actions */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-[var(--accent)]" />
          <div>
            <h2 className="text-sm font-bold">
              {lang === 'fa' ? 'پایش سرور، دیتابیس، SSL و ابزارهای سیستم' : 'System Health, Cache, SSL & Cron'}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              Node {systemHealth?.nodeVersion || '20.x'} · Next.js {systemHealth?.nextVersion || '15.4.9'} ·{' '}
              {systemHealth?.platform || 'linux'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Hardware & Service Metrics */}
      {systemHealth && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">پردازنده (CPU Load Avg)</div>
            <div className="text-lg font-extrabold font-mono-tech tabular-nums">
              {systemHealth.cpuLoadAvg[0]} / {systemHealth.cpuCount} Cores
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech">
              Uptime: {Math.round(systemHealth.uptimeSeconds / 60)} min
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">حافظه RAM و Heap</div>
            <div className="text-lg font-extrabold font-mono-tech tabular-nums">
              {systemHealth.memoryUsedMb} / {systemHealth.memoryTotalMb} MB
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech">
              Node Heap: {systemHealth.heapUsedMb} MB · Disk Est: {systemHealth.diskEstimateMb} MB
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-1">
            <div className="text-[var(--ink-muted)]">وضعیت دیتابیس و API</div>
            <div className="text-lg font-extrabold font-mono-tech">
              {systemHealth.supabaseConnected
                ? `Connected (${systemHealth.dbLatencyMs ?? 12}ms)`
                : 'Preview Memory Mode'}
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
            <div className="text-[11px] text-[var(--ink-muted)]">
              SSL: {systemHealth.sslStatus}{' '}
              {systemHealth.sslDaysRemaining !== null
                ? `(${systemHealth.sslDaysRemaining} روز باقیمانده)`
                : ''}
            </div>
          </div>
        </div>
      )}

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
                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{job.summary}</div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRunCron(job.id)}
                className="min-h-[34px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] hover:bg-[var(--canvas)] inline-flex items-center gap-1 font-semibold cursor-pointer"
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
                className={`min-h-[32px] px-2.5 rounded border cursor-pointer ${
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
          {filteredLogs.map((log) => (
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
              <span className="text-[11px] font-mono-tech text-[var(--ink-muted)]">
                {new Date(log.createdAt).toLocaleString('fa-IR')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
