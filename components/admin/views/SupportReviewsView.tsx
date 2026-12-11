'use client';

import React, { useState } from 'react';
import { CheckCircle2, XCircle, Trash2, Send } from 'lucide-react';
import type { ProductReviewRecord, SupportTicketRecord } from '@/types/admin';
import type { AdminLang } from '../adminI18n';

interface SupportReviewsViewProps {
  lang: AdminLang;
  token: string;
  reviews: ProductReviewRecord[];
  tickets: SupportTicketRecord[];
  onReloadWorkspace: () => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const SupportReviewsView: React.FC<SupportReviewsViewProps> = ({
  lang,
  token,
  reviews,
  tickets,
  onReloadWorkspace,
  onToast,
}) => {
  const [tab, setTab] = useState<'reviews' | 'tickets'>('reviews');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [replyTexts, setReplyTexts] = useState<Record<number, string>>({});
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketRecord | null>(
    tickets[0] || null
  );
  const [ticketReply, setTicketReply] = useState('');
  const [ticketStatus, setTicketStatus] = useState<SupportTicketRecord['status']>('in_progress');
  const [busy, setBusy] = useState(false);

  const filteredReviews = reviews.filter(
    (r) => reviewFilter === 'all' || r.status === reviewFilter
  );

  const handleModerateReview = async (
    rev: ProductReviewRecord,
    status?: ProductReviewRecord['status'],
    adminReply?: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/support', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entity: 'review',
          id: rev.id,
          status: status || rev.status,
          adminReply: adminReply !== undefined ? adminReply : rev.adminReply,
        }),
      });
      if (!res.ok) {
        onToast('error', 'به‌روزرسانی دیدگاه ناموفق بود.');
        return;
      }
      await onReloadWorkspace();
      onToast('success', 'وضعیت دیدگاه / پاسخ ثبت شد.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReview = async (id: number) => {
    const res = await fetch(`/api/admin/support?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onReloadWorkspace();
      onToast('success', 'دیدگاه حذف شد.');
    }
  };

  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/support', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entity: 'ticket',
          id: selectedTicket.id,
          status: ticketStatus,
          replyText: ticketReply.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ticket?: SupportTicketRecord };
      if (!res.ok) {
        onToast('error', 'ارسال پاسخ تیکت ناموفق بود.');
        return;
      }
      setTicketReply('');
      await onReloadWorkspace();
      if (data.ticket) setSelectedTicket(data.ticket);
      onToast('success', 'پاسخ و وضعیت تیکت ثبت شد.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`min-h-[40px] px-4 rounded-lg font-semibold cursor-pointer ${
            tab === 'reviews'
              ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
              : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-muted)]'
          }`}
        >
          {lang === 'fa'
            ? `نظرات و پرسش‌های محصولات (${reviews.length})`
            : `Reviews & Q&A (${reviews.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('tickets')}
          className={`min-h-[40px] px-4 rounded-lg font-semibold cursor-pointer ${
            tab === 'tickets'
              ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
              : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-muted)]'
          }`}
        >
          {lang === 'fa'
            ? `تیکت‌های پشتیبانی مشتریان (${tickets.length})`
            : `Support Tickets (${tickets.length})`}
        </button>
      </div>

      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'همه' },
                { id: 'pending', label: 'در انتظار تایید' },
                { id: 'approved', label: 'تاییدشده' },
                { id: 'rejected', label: 'ردشده' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`min-h-[34px] px-3 rounded-lg border cursor-pointer ${
                  reviewFilter === f.id
                    ? 'bg-[var(--pedestal)] border-[var(--ink)] font-bold'
                    : 'bg-[var(--surface)] border-[var(--hairline)] text-[var(--ink-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">
                      {rev.authorName} ·{' '}
                      <span className="text-[var(--ink-muted)] font-normal">
                        {rev.kind === 'question' ? 'پرسش فنی' : `امتیاز ${rev.rating}/5`}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      محصول: <strong className="text-[var(--ink)]">{rev.productTitle}</strong> ·{' '}
                      وضعیت: <strong>{rev.status}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleModerateReview(rev, 'approved')}
                      title="تایید و انتشار"
                      className="min-h-[34px] px-2.5 rounded-lg border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تایید</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleModerateReview(rev, 'rejected')}
                      title="رد کردن"
                      className="min-h-[34px] px-2.5 rounded-lg border border-amber-500/30 text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>رد</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev.id)}
                      title="حذف"
                      className="p-2 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="leading-relaxed bg-[var(--pedestal)]/60 p-3 rounded-lg border border-[var(--hairline)]">
                  {rev.comment}
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyTexts[rev.id] ?? rev.adminReply ?? ''}
                    onChange={(e) =>
                      setReplyTexts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="پاسخ کارشناس یا مدیر فروشگاه را بنویسید..."
                    className="flex-1 min-h-[38px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 outline-hidden"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleModerateReview(rev, 'approved', replyTexts[rev.id] ?? rev.adminReply ?? '')
                    }
                    className="min-h-[38px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ثبت پاسخ و تایید</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Ticket Inbox List */}
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl divide-y divide-[var(--hairline)] overflow-hidden self-start">
            {tickets.map((tk) => (
              <button
                key={tk.id}
                type="button"
                onClick={() => {
                  setSelectedTicket(tk);
                  setTicketStatus(tk.status);
                }}
                className={`w-full text-right p-4 transition-colors cursor-pointer ${
                  selectedTicket?.id === tk.id
                    ? 'bg-[var(--pedestal)]'
                    : 'hover:bg-[var(--pedestal)]/50'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="font-mono-tech">{tk.ticketNumber}</span>
                  <span className="text-[11px] text-[var(--ink-muted)]">{tk.status}</span>
                </div>
                <div className="font-semibold mt-1 truncate">{tk.subject}</div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  {tk.customerName} · {tk.customerContact}
                </div>
              </button>
            ))}
          </div>

          {/* Ticket Conversation & Reply */}
          <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4">
            {!selectedTicket ? (
              <div className="py-10 text-center text-[var(--ink-muted)]">یک تیکت را انتخاب کنید.</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h3 className="text-sm font-bold">{selectedTicket.subject}</h3>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      {selectedTicket.customerName} ({selectedTicket.customerContact}) · دسته‌بندی:{' '}
                      {selectedTicket.category}
                    </div>
                  </div>
                  <select
                    value={ticketStatus}
                    onChange={(e) =>
                      setTicketStatus(e.target.value as SupportTicketRecord['status'])
                    }
                    className="min-h-[36px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-2.5 outline-hidden"
                  >
                    <option value="open">باز (Open)</option>
                    <option value="in_progress">در حال بررسی</option>
                    <option value="resolved">حل‌شده</option>
                    <option value="closed">بسته‌شده</option>
                  </select>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto p-1">
                  {selectedTicket.messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border ${
                        msg.sender === 'admin'
                          ? 'bg-[var(--pedestal)] border-[var(--ink)]/20 mr-6'
                          : 'bg-[var(--canvas)] border-[var(--hairline)] ml-6'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] mb-1">
                        <strong>{msg.author}</strong>
                        <span>{new Date(msg.createdAt).toLocaleString('fa-IR')}</span>
                      </div>
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendTicketReply} className="space-y-2.5 pt-3 border-t border-[var(--hairline)]">
                  <textarea
                    rows={3}
                    value={ticketReply}
                    onChange={(e) => setTicketReply(e.target.value)}
                    placeholder="متن پاسخ پشتیبانی را بنویسید (یا فقط وضعیت را تغییر دهید)..."
                    className="w-full bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg p-3 outline-hidden"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[40px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{busy ? 'در حال ثبت...' : 'ارسال پاسخ و ثبت وضعیت'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
