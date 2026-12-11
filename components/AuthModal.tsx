'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, CheckCircle2, User, Settings } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOrEmail.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-[var(--hairline)]">
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" />
            <h3 id="auth-modal-title" className="text-sm font-bold">
              حساب کاربری و همکاران معماری
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="بستن پنجره حساب کاربری"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold">
                {mode === 'login' ? 'کد ورود ارسال شد' : 'حساب کاربری ایجاد شد'}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                دسترسی شما به لیست علاقه‌مندی‌ها و قیمت همکاری فعال است.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 p-1 bg-[var(--pedestal)] rounded-lg border border-[var(--hairline)] text-xs">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`min-h-[40px] rounded-md font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  ورود به حساب
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`min-h-[40px] rounded-md font-medium transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  ثبت‌نام سریع
                </button>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="text-xs text-[var(--ink-muted)] block mb-1.5">
                    نام یا نام دفتر معماری
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="استودیو معماری یا نام شخصی"
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs outline-hidden focus:border-[var(--ink)]"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-[var(--ink-muted)] block mb-1.5">
                  شماره موبایل یا ایمیل
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={phoneOrEmail}
                  onChange={(e) => setPhoneOrEmail(e.target.value)}
                  placeholder="0912... or name@domain.com"
                  className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-xs outline-hidden focus:border-[var(--ink)] text-left"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 rounded-lg text-xs font-bold transition-opacity cursor-pointer"
              >
                {mode === 'login' ? 'دریافت رمز یک‌بار مصرف' : 'ایجاد حساب کاربری'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-[var(--hairline)]">
            <Link
              href="/admin"
              onClick={onClose}
              className="w-full min-h-[42px] px-3 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)]/60 hover:bg-[var(--pedestal)] flex items-center justify-center gap-2 text-xs font-semibold text-[var(--ink)] transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>ورود به پنل مدیریت فروشگاه (Admin)</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
