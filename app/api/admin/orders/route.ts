import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  getEnterpriseStore,
  getMutableEnterpriseState,
  recordAuditLog,
  updateOrderRecord,
} from '@/lib/enterpriseService';
import type { OrderStatus, PaymentStatus } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, ['orders', 'reports']);
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json({ orders: store.orders }, { status: 200 });
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'orders');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      id?: number;
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      trackingNumber?: string;
      internalNotes?: string;
      refundAmount?: number;
      refundReason?: string;
    } | null;

    if (!body || !body.id) {
      return NextResponse.json({ error: 'شناسه سفارش الزامی است.' }, { status: 400 });
    }

    const updated = await updateOrderRecord({
      id: Number(body.id),
      status: body.status,
      paymentStatus: body.paymentStatus,
      trackingNumber: body.trackingNumber,
      internalNotes: body.internalNotes,
      refundAmount: body.refundAmount,
      refundReason: body.refundReason,
    });

    if (!updated) {
      return NextResponse.json({ error: 'سفارش یافت نشد.' }, { status: 404 });
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'UPDATE_ORDER',
      resourceType: 'orders',
      resourceId: updated.orderNumber,
      summary: `به‌روزرسانی سفارش ${updated.orderNumber} (وضعیت: ${updated.status})`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, order: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'به‌روزرسانی سفارش با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'orders');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه سفارش نامعتبر است.' }, { status: 400 });
    }

    const mem = getMutableEnterpriseState();
    mem.orders = mem.orders.filter((o) => o.id !== id);
    const supabase = getSupabaseAdmin();
    if (supabase) await supabase.from('orders').delete().eq('id', id);

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_ORDER',
      resourceType: 'orders',
      resourceId: String(id),
      summary: `حذف سفارش با شناسه #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف سفارش ناموفق بود.' },
      { status: 500 }
    );
  }
}
