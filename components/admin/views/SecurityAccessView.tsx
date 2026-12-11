'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Plus,
  Trash2,
  PowerOff,
  Copy,
  Check,
  X,
} from 'lucide-react';
import type {
  AdminPermissionKey,
  AdminRoleKey,
  AdminSessionView,
  AdminUserRecord,
  AuditLogRecord,
} from '@/types/admin';
import { PERMISSION_LABELS, ROLE_LABELS, type AdminLang } from '../adminI18n';

interface SecurityAccessViewProps {
  lang: AdminLang;
  token: string;
  envLocked: boolean;
  twoFactorEnabled: boolean;
  adminUsers: AdminUserRecord[];
  sessions: AdminSessionView[];
  auditLogs: AuditLogRecord[];
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const ALL_PERMISSIONS = Object.keys(PERMISSION_LABELS) as AdminPermissionKey[];

export const SecurityAccessView: React.FC<SecurityAccessViewProps> = ({
  lang,
  token,
  envLocked,
  twoFactorEnabled,
  adminUsers,
  sessions,
  auditLogs,
  onReloadWorkspace,
  onToast,
}) => {
  // Password change
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // TOTP 2FA setup wizard
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [copiedUri, setCopiedUri] = useState(false);
  const [busyTotp, setBusyTotp] = useState(false);

  // Admin User Modal
  const [editingUser, setEditingUser] = useState<{
    id?: number;
    username: string;
    displayName: string;
    email: string;
    role: AdminRoleKey;
    permissions: AdminPermissionKey[];
    password: string;
    isActive: boolean;
  } | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [logSearch, setLogSearch] = useState('');

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'change-password',
          currentPassword: currPass,
          newPassword: newPass,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onToast('error', data.error || 'تغییر رمز ناموفق بود.');
        return;
      }
      setCurrPass('');
      setNewPass('');
      onToast('success', 'رمز عبور پنل مدیریت تغییر یافت.');
    } finally {
      setChangingPass(false);
    }
  };

  const handleBeginTotp = async () => {
    setBusyTotp(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'totp-begin' }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        secret?: string;
        otpauthUrl?: string;
      };
      if (res.ok && data.secret) {
        setTotpSecret(data.secret);
        setTotpUri(data.otpauthUrl || '');
      }
    } finally {
      setBusyTotp(false);
    }
  };

  const handleConfirmTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyTotp(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'totp-confirm', totpCode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onToast('error', data.error || 'کد ۶ رقمی نادرست است.');
        return;
      }
      setTotpSecret(null);
      setTotpUri(null);
      setTotpCode('');
      await onReloadWorkspace();
      onToast('success', 'احراز هویت دوعاملی (2FA) فعال شد.');
    } finally {
      setBusyTotp(false);
    }
  };

  const handleDisableTotp = async () => {
    setBusyTotp(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'totp-disable' }),
      });
      if (res.ok) {
        await onReloadWorkspace();
        onToast('success', 'احراز هویت دوعاملی غیرفعال شد.');
      }
    } finally {
      setBusyTotp(false);
    }
  };

  const handleTerminateSession = async (prefix: string) => {
    const res = await fetch(`/api/admin/auth?prefix=${encodeURIComponent(prefix)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'دسترسی نشست انتخاب‌شده قطع شد.');
    }
  };

  const handleSaveAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editingUser),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onToast('error', data.error || 'ذخیره مدیر ناموفق بود.');
        return;
      }
      setEditingUser(null);
      await onReloadWorkspace();
      onToast('success', 'اطلاعات مدیر و دسترسی‌های RBAC ذخیره شد.');
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteAdminUser = async (id: number) => {
    const res = await fetch(`/api/admin/users?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      onToast('error', data.error || 'حذف مدیر مجاز نیست.');
      return;
    }
    await onReloadWorkspace();
    onToast('success', 'حساب مدیر حذف شد.');
  };

  const filteredLogs = auditLogs.filter((l) => {
    const q = logSearch.trim().toLowerCase();
    return (
      !q ||
      l.actorName.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.summary.toLowerCase().includes(q) ||
      l.ipAddress.includes(q)
    );
  });

  return (
    <div className="space-y-6 text-xs">
      {/* Two-Factor Authentication (2FA) & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="text-sm font-bold">احراز هویت دوعاملی (TOTP 2FA)</h2>
            </div>
            <span
              className={`font-semibold ${
                twoFactorEnabled ? 'text-emerald-600' : 'text-[var(--ink-muted)]'
              }`}
            >
              {twoFactorEnabled ? 'فعال' : 'غیرفعال'}
            </span>
          </div>

          {!twoFactorEnabled && !totpSecret && (
            <div className="space-y-3">
              <p className="text-[var(--ink-muted)] leading-relaxed">
                با فعال‌سازی 2FA استاندارد RFC 6238، هنگام ورود علاوه بر رمز عبور به کد ۶ رقمی برنامه‌هایی مانند Google Authenticator نیاز خواهد بود.
              </p>
              <button
                type="button"
                disabled={busyTotp}
                onClick={handleBeginTotp}
                className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
              >
                راه‌اندازی کد دوعاملی (2FA)
              </button>
            </div>
          )}

          {totpSecret && (
            <form onSubmit={handleConfirmTotp} className="space-y-3">
              <div className="p-3 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] space-y-2">
                <div className="text-[11px] text-[var(--ink-muted)]">کلید مخفی (Secret Key) برای ثبت در برنامه Authenticator:</div>
                <div className="font-mono-tech font-bold text-sm select-all" dir="ltr">
                  {totpSecret}
                </div>
                {totpUri && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(totpUri);
                      setCopiedUri(true);
                      setTimeout(() => setCopiedUri(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] cursor-pointer"
                  >
                    {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>کپی لینک otpauth://</span>
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  required
                  dir="ltr"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="کد ۶ رقمی تایید"
                  className="flex-1 min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-center outline-hidden"
                />
                <button
                  type="submit"
                  disabled={busyTotp}
                  className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  تایید و فعال‌سازی
                </button>
              </div>
            </form>
          )}

          {twoFactorEnabled && (
            <div className="space-y-3">
              <p className="text-[var(--ink-muted)]">
                ورود به پنل مدیریت با تایید دوعاملی محافظت می‌شود.
              </p>
              <button
                type="button"
                disabled={busyTotp}
                onClick={handleDisableTotp}
                className="min-h-[38px] px-4 rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 font-semibold cursor-pointer"
              >
                غیرفعال کردن 2FA
              </button>
            </div>
          )}
        </div>

        {/* Password Change */}
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--hairline)]">
            <KeyRound className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-sm font-bold">مدیریت رمز عبور مدیر اصلی</h2>
          </div>

          {envLocked ? (
            <p className="text-[var(--ink-muted)] leading-relaxed">
              رمز عبور اصلی از طریق متغیر محیطی <code dir="ltr">ADMIN_PASSCODE</code> قفل شده است. می‌توانید مدیران فرعی جدید در بخش RBAC تعریف کنید.
            </p>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                type="password"
                required
                dir="ltr"
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                placeholder="رمز عبور فعلی"
                className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
              />
              <input
                type="password"
                required
                dir="ltr"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
                className="w-full min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
              />
              <button
                type="submit"
                disabled={changingPass}
                className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
              >
                {changingPass ? 'در حال ثبت...' : 'تغییر رمز عبور'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Multi-Admin Accounts & RBAC */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <div>
            <h3 className="text-sm font-bold">حساب‌های مدیران و کنترل دسترسی نقش‌محور (RBAC)</h3>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              تعریف حسابدار، مدیر فروشگاه، ویرایشگر محتوا یا کارشناس پشتیبانی با مجوزهای دقیق
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingUser({
                username: '',
                displayName: '',
                email: '',
                role: 'store_manager',
                permissions: ['dashboard', 'products', 'orders'],
                password: '',
                isActive: true,
              })
            }
            className="min-h-[38px] px-3.5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>مدیر جدید</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--hairline)]">
          {adminUsers.map((u) => (
            <div key={u.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold">
                  {u.displayName} · <span className="font-mono-tech">{u.username}</span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  نقش: <strong>{ROLE_LABELS[u.role][lang]}</strong> · {u.permissions.length} مجوز دسترسی ·{' '}
                  {u.lastIp ? `آخرین IP: ${u.lastIp}` : 'بدون ورود ثبت‌شده'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditingUser({
                      id: u.id,
                      username: u.username,
                      displayName: u.displayName,
                      email: u.email,
                      role: u.role,
                      permissions: u.permissions,
                      password: '',
                      isActive: u.isActive,
                    })
                  }
                  className="min-h-[34px] px-3 rounded border border-[var(--hairline)] hover:bg-[var(--pedestal)] cursor-pointer"
                >
                  ویرایش مجوزها
                </button>
                {u.id > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAdminUser(u.id)}
                    className="p-2 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Sessions */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold pb-2 border-b border-[var(--hairline)]">
          نشست‌های فعال و مدیریت دسترسی از راه دور ({sessions.length})
        </h3>
        <div className="divide-y divide-[var(--hairline)]">
          {sessions.map((s) => (
            <div key={s.tokenHashPrefix} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold">
                  {s.username} ({ROLE_LABELS[s.role][lang]}) {s.isCurrent ? '· نشست فعلی شما' : ''}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] font-mono-tech">
                  IP: {s.ipAddress} · {s.userAgent.slice(0, 50)}
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => handleTerminateSession(s.tokenHashPrefix)}
                  className="min-h-[34px] px-3 rounded border border-red-500/30 text-red-600 dark:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <PowerOff className="w-3.5 h-3.5" />
                  <span>قطع دسترسی</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
          <h3 className="text-sm font-bold">گزارش ممیزی و تاریخچه فعالیت مدیران (Audit Logs)</h3>
          <input
            type="text"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            placeholder="جستجو در لاگ فعالیت..."
            className="min-h-[34px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
          />
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-[var(--pedestal)]/60 text-[var(--ink-muted)] border-b border-[var(--hairline)]">
              <tr>
                <th className="py-2 px-3">کاربر</th>
                <th className="py-2 px-3">عملیات</th>
                <th className="py-2 px-3">شرح</th>
                <th className="py-2 px-3">IP و زمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {filteredLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 px-3 font-semibold">{l.actorName}</td>
                  <td className="py-2 px-3 font-mono-tech">{l.action}</td>
                  <td className="py-2 px-3">{l.summary}</td>
                  <td className="py-2 px-3 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                    {l.ipAddress} · {new Date(l.createdAt).toLocaleString('fa-IR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin User RBAC Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)] rounded-xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingUser.id ? 'ویرایش مدیر' : 'افزودن مدیر جدید'}</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAdminUser} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editingUser.username}
                  onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                  placeholder="username"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 font-mono-tech text-left outline-hidden"
                />
                <input
                  type="text"
                  required
                  value={editingUser.displayName}
                  onChange={(e) => setEditingUser({ ...editingUser, displayName: e.target.value })}
                  placeholder="نام نمایشی مدیر"
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                />
                <select
                  value={editingUser.role}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, role: e.target.value as AdminRoleKey })
                  }
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                >
                  {(Object.keys(ROLE_LABELS) as AdminRoleKey[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r][lang]}
                    </option>
                  ))}
                </select>
                <input
                  type="password"
                  dir="ltr"
                  required={!editingUser.id}
                  value={editingUser.password}
                  onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                  placeholder={editingUser.id ? 'رمز جدید (اختیاری)' : 'رمز عبور *'}
                  className="min-h-[40px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 text-left outline-hidden"
                />
              </div>

              <div className="space-y-2">
                <div className="font-semibold">دسترسی‌های اختصاصی بخش‌های پنل:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ALL_PERMISSIONS.map((perm) => {
                    const checked = editingUser.permissions.includes(perm);
                    return (
                      <label
                        key={perm}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[var(--pedestal)]/60 border border-[var(--hairline)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingUser({
                              ...editingUser,
                              permissions: checked
                                ? editingUser.permissions.filter((x) => x !== perm)
                                : [...editingUser.permissions, perm],
                            })
                          }
                          className="w-4 h-4 accent-[var(--accent)]"
                        />
                        <span>{PERMISSION_LABELS[perm][lang]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold cursor-pointer"
                >
                  {savingUser ? 'در حال ذخیره...' : 'ذخیره مدیر'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
