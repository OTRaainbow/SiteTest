'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';

export const ContactSupportFormClient: React.FC = () => {
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');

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
          subject: subject || 'پیام از صفحه تماس با ما',
          category: 'تماس با ما',
          priority: 'normal',
          message,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'ثبت پیام با خطا مواجه شد.');
        return;
      }
      setTicketNumber(data.ticketNumber || 'TKT-4051');
      setCustomerName('');
      setCustomerContact('');
      setSubject('');
      setMessage('');
    } catch {
      setError('خطا در اتصال به سرور.');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketNumber) {
    return (
      <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-3">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
        <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
          شماره پیگیری: {ticketNumber}
        </div>
        <h3 className="text-base font-bold text-[var(--ink)]">
          پیام شما دریافت و در کارتابل پشتیبانی ثبت شد
        </h3>
        <button
          onClick={() => setTicketNumber('')}
          className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] text-xs font-semibold cursor-pointer"
        >
          ارسال پیام جدید
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--hairline)] space-y-4 text-xs"
    >
      <h3 className="text-base font-extrabold text-[var(--ink)]">
        ارسال پیام یا درخواست مشاوره تخصصی
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="نام و نام خانوادگی *"
          className="min-h-[44px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden focus:border-[var(--ink)]"
        />
        <input
          type="text"
          required
          dir="ltr"
          value={customerContact}
          onChange={(e) => setCustomerContact(e.target.value)}
          placeholder="شماره تماس یا ایمیل *"
          className="min-h-[44px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 text-left outline-hidden focus:border-[var(--ink)]"
        />
      </div>
      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="موضوع پیام"
        className="w-full min-h-[44px] rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] px-3 outline-hidden focus:border-[var(--ink)]"
      />
      <textarea
        rows={4}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="متن پیام یا مشخصات پروژه رنگ‌آمیزی خود را بنویسید..."
        className="w-full rounded-lg bg-[var(--pedestal)] border border-[var(--hairline)] p-3 outline-hidden focus:border-[var(--ink)] resize-none"
      />
      {error && <p className="text-[var(--accent)] font-medium">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] px-6 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-60 cursor-pointer"
      >
        <Send className="w-3.5 h-3.5" />
        <span>{submitting ? 'در حال ارسال...' : 'ثبت درخواست'}</span>
      </button>
    </form>
  );
};
