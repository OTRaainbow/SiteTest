import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteProductReview,
  getEnterpriseStore,
  moderateProductReview,
  recordAuditLog,
  replyOrUpdateTicket,
} from '@/lib/enterpriseService';
import type { SupportTicketRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'support');
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json(
    { reviews: store.reviews, tickets: store.tickets },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'support');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      entity?: 'review' | 'ticket';
      id?: number;
      status?: string;
      adminReply?: string;
      replyText?: string;
    } | null;

    if (!body || !body.entity || !body.id) {
      return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 400 });
    }

    if (body.entity === 'review') {
      const updated = await moderateProductReview({
        id: Number(body.id),
        status: body.status as 'pending' | 'approved' | 'rejected' | undefined,
        adminReply: body.adminReply,
      });
      if (!updated) {
        return NextResponse.json({ error: 'نظر یافت نشد.' }, { status: 404 });
      }
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'MODERATE_REVIEW',
        resourceType: 'product_reviews',
        resourceId: String(updated.id),
        summary: `تغییر وضعیت نظر محصول (${updated.status})`,
        ipAddress: auth.ip,
      });
      return NextResponse.json({ ok: true, review: updated }, { status: 200 });
    }

    if (body.entity === 'ticket') {
      const updated = await replyOrUpdateTicket({
        id: Number(body.id),
        status: body.status as SupportTicketRecord['status'] | undefined,
        replyText: body.replyText,
        adminName: auth.session.displayName,
      });
      if (!updated) {
        return NextResponse.json({ error: 'تیکت یافت نشد.' }, { status: 404 });
      }
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'UPDATE_TICKET',
        resourceType: 'support_tickets',
        resourceId: updated.ticketNumber,
        summary: `پاسخ / تغییر وضعیت تیکت ${updated.ticketNumber}`,
        ipAddress: auth.ip,
      });
      return NextResponse.json({ ok: true, ticket: updated }, { status: 200 });
    }

    return NextResponse.json({ error: 'نوع عملیات پشتیبانی نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'پردازش درخواست پشتیبانی با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'support');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه نظر نامعتبر است.' }, { status: 400 });
    }

    await deleteProductReview(id);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_REVIEW',
      resourceType: 'product_reviews',
      resourceId: String(id),
      summary: `حذف دیدگاه یا پرسش #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف دیدگاه ناموفق بود.' },
      { status: 500 }
    );
  }
}
