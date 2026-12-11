'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, ShieldCheck, ArrowRight, Eye, EyeOff, Sun, Moon, KeyRound } from 'lucide-react';

export interface AuthStatusInfo {
  configured: boolean;
  envLocked: boolean;
  supabaseConnected: boolean;
  tablesReady: boolean;
  twoFactorEnabled?: boolean;
}

interface AdminAuthGateProps {
  status: AuthStatusInfo;
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (token: string) => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  status,
  isDark,
  onToggleTheme,
  onAuthenticated,
}) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isClaimMode = !status.configured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isClaimMode) {
      if (password.trim().length < 6) {
        setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
        return;
      }
      if (password !== confirmPassword) {
        setError('تکرار رمز عبور مطابقت ندارد.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: isClaimMode ? 'claim' : 'login',
          username: username.trim() || 'admin',
          password,
          totpCode: requiresTotp ? totpCode.trim() : undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        requiresTotp?: boolean;
      };

      if (data.requiresTotp && !data.token) {
        setRequiresTotp(true);
        if (data.error) setError(data.error);
        return;
      }

      if (!res.ok || !data.token) {
        setError(data.error || 'ورود ناموفق بود. لطفاً دوباره تلاش کنید.');
        return;
      }

      onAuthenticated(data.token);
    } catch {
      setError('خطا در برقراری ارتباط با سرور.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <header className="h-14 sm:h-16 border-b border-[var(--hairline)] px-4 sm:px-6 flex items-center justify-between bg-[var(--surface)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors min-h-[44px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فروشگاه</span>
        </Link>

        <button
          onClick={onToggleTheme}
          aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
          className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] flex items-center justify-center text-[var(--accent)]">
              {requiresTotp ? (
                <KeyRound className="w-5 h-5" />
              ) : isClaimMode ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>

            <h1 className="text-lg sm:text-xl font-extrabold text-[var(--ink)]">
              {isClaimMode
                ? 'تنظیم اولیه رمز عبور پنل مدیریت'
                : requiresTotp
                ? 'تایید هویت دوعاملی (2FA)'
                : 'ورود به کنسول مدیریت و حسابداری'}
            </h1>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {isClaimMode
                ? 'برای اولین ورود، یک رمز عبور اختصاصی برای مدیریت کامل فروشگاه، حسابداری و دیتابیس انتخاب کنید.'
                : requiresTotp
                ? 'کد ۶ رقمی برنامه Authenticator را برای تکمیل ورود وارد نمایید.'
                : 'نام کاربری و رمز عبور خود را وارد کنید (مدیر اصلی: admin).'}
            </p>
          </div>

          <div className="text-[11px] text-[var(--ink-muted)] pb-3 border-b border-[var(--hairline)] flex flex-wrap items-center gap-2">
            <span>
              وضعیت پایگاه داده:{' '}
              <strong className="text-[var(--ink)]">
                {status.supabaseConnected
                  ? status.tablesReady
                    ? 'متصل به Supabase'
                    : 'Supabase متصل (نیازمند اجرای SQL جداول)'
                  : 'حالت پیش‌نمایش موقت (بدون متغیر Supabase)'}
              </strong>
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isClaimMode && !requiresTotp && (
              <div>
                <label
                  htmlFor="admin-username-input"
                  className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5"
                >
                  نام کاربری مدیر
                </label>
                <input
                  id="admin-username-input"
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-sm font-mono-tech text-left text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                />
              </div>
            )}

            {!requiresTotp && (
              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5"
                >
                  {isClaimMode ? 'انتخاب رمز عبور مدیر (حداقل ۶ کاراکتر)' : 'رمز عبور'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 pl-11 text-sm text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                    className="absolute left-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {requiresTotp && (
              <div>
                <label
                  htmlFor="admin-totp-input"
                  className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5"
                >
                  کد تایید ۶ رقمی (Authenticator)
                </label>
                <input
                  id="admin-totp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  dir="ltr"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full min-h-[46px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-center tracking-[0.4em] text-base font-mono-tech text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
                />
              </div>
            )}

            {isClaimMode && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-medium text-[var(--ink-muted)] mb-1.5"
                >
                  تکرار رمز عبور
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 text-sm text-[var(--ink)] outline-hidden focus:border-[var(--ink)] text-left"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 rounded-lg text-xs font-bold transition-opacity cursor-pointer"
            >
              {submitting
                ? 'در حال بررسی...'
                : isClaimMode
                ? 'ثبت رمز عبور و ورود به پنل'
                : requiresTotp
                ? 'تایید کد و ورود'
                : 'ورود به پنل مدیریت'}
            </button>
          </form>

          {status.envLocked && (
            <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
              رمز ورود مدیر اصلی از طریق متغیر محیطی <code dir="ltr">ADMIN_PASSCODE</code> تعریف شده است.
            </p>
          )}
        </div>
      </main>
    </div>
  );
};
