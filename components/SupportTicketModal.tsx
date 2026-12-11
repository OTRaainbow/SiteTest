'use client';

import React, { useState } from 'react';
import { X, Headphones, Send, CheckCircle2 } from 'lucide-react';

interface SupportTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  termsText?: string;
  contactPhone?: string;
  contactEmail?: string;
}

export const SupportTicketModal: React.FC<SupportTicketModalProps> = ({
  isOpen,
  onClose,
  termsText,
  contactPhone,
  contactEmail,
}) => {
  const [tab, setTab] = useState<'ticket' | 'terms'>('ticket');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('مشاوره رنگ و متراژ');
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicketNumber, setCreatedTicketNumber] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/storefront/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerContact,
          subject: subject || category,
          category,
          priority,
          message,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'ثبت تیکت با خطا مواجه شد.');
        return;
      }
      setCreatedTicketNumber(data.ticketNumber || 'TKT-4051');
      setCustomerName('');
      setCustomerContact('');
      setSubject('');
      setMessage('');
    } catch {
      setError('خطا در برقراری ارتباط با سرور پشتیبانی.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="پشتیبانی و تیکت مشتریان"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-[var(--hairline)] flex flex-col max-h-[90dvh]">
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

        <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Headphones className="w-4 h-4 text-[var(--accent)]" />
            <span>پشتیبانی و قوانین فروشگاه</span>
          </div>
          <button
            onClick={() => {
              setCreatedTicketNumber('');
              onClose();
            }}
            aria-label="بستن"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-2 border-b border-[var(--hairline)] bg-[var(--pedestal)]/40">
          <button
            onClick={() => setTab('ticket')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'ticket'
                ? 'border-[var(--accent)] text-[var(--ink)]'
                : 'border-transparent text-[var(--ink-muted)]'
            }`}
          >
            ارسال تیکت پشتیبانی
          </button>
          <button
            onClick={() => setTab('terms')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'terms'
                ? 'border-[var(--accent)] text-[var(--ink)]'
                : 'border-transparent text-[var(--ink-muted)]'
            }`}
          >
            قوانین و ضمانت اصالت
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {tab === 'terms' ? (
            <div className="space-y-3 text-xs leading-relaxed text-[var(--ink-muted)]">
              <p className="text-[var(--ink)] font-semibold">
                شرایط سفارش، ترکیب فام و ضمانت کالا
              </p>
              <p className="whitespace-pre-line">
                {termsText ||
                  'تمامی رنگ‌های ترکیب‌شده بر اساس کد RAL اختصاصی دارای ضمانت تطابق فام بوده و سفارش‌های بالای سقف ارسال رایگان بدون هزینه ارسال می‌شوند.'}
              </p>
              <div className="p-3 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] space-y-1">
                {contactPhone && (
                  <div className="flex justify-between">
                    <span>تلفن پشتیبانی:</span>
                    <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                      {contactPhone}
                    </span>
                  </div>
                )}
                {contactEmail && (
                  <div className="flex justify-between">
                    <span>ایمیل رسمی:</span>
                    <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                      {contactEmail}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : createdTicketNumber ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
                شماره پیگیری: {createdTicketNumber}
              </div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                تیکت شما در سیستم پشتیبانی ثبت شد
              </h4>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                درخواست شما مستقیماً به کارشناسان فنی و بخش پشتیبانی پنل مدیریت ارسال شد و در کوتاه‌ترین زمان پاسخ داده می‌شود.
              </p>
              <button
                onClick={() => {
                  setCreatedTicketNumber('');
                  onClose();
                }}
                className="min-h-[42px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold cursor-pointer"
              >
                بستن پنجره
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-[var(--ink-muted)]">
                    نام و نام خانوادگی *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="نام شما"
                    className="w-full min-h-[42px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden focus:border-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-[var(--ink-muted)]">
                    شماره تماس یا ایمیل *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    placeholder="0912..."
                    className="w-full min-h-[42px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 text-left outline-hidden focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-[var(--ink-muted)]">دپارتمان</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden"
                  >
                    <option value="مشاوره رنگ و متراژ">مشاوره رنگ و متراژ</option>
                    <option value="پیگیری سفارش">پیگیری سفارش</option>
                    <option value="پروژه پیمانکاری">پروژه پیمانکاری و عمده</option>
                    <option value="سایر موارد">سایر موارد</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-[var(--ink-muted)]">اولویت</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'normal' | 'high')}
                    className="w-full min-h-[42px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden"
                  >
                    <option value="normal">عادی</option>
                    <option value="high">فوری / پروژه در حال اجرا</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 text-[var(--ink-muted)]">موضوع درخواست</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثال: راهنمایی انتخاب پرایمر برای نمای سیمانی"
                  className="w-full min-h-[42px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden focus:border-[var(--ink)]"
                />
              </div>

              <div>
                <label className="block mb-1 text-[var(--ink-muted)]">شرح پیام *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="سوال یا جزئیات سفارش خود را بنویسید..."
                  className="w-full rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] p-3 outline-hidden focus:border-[var(--ink)] resize-none"
                />
              </div>

              {error && <p className="text-[var(--accent)] font-medium">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'در حال ثبت...' : 'ارسال تیکت پشتیبانی'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
