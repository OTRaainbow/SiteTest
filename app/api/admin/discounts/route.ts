import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteDiscountCode,
  getEnterpriseStore,
  recordAuditLog,
  upsertDiscountCode,
} from '@/lib/enterpriseService';
import type { DiscountCodeRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, ['discounts', 'reports']);
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json({ discounts: store.discounts }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'discounts');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Partial<DiscountCodeRecord> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'اطلاعات کد تخفیف نامعتبر است.' }, { status: 400 });
    }

    const discount = await upsertDiscountCode(body);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: body.id ? 'UPDATE_DISCOUNT' : 'CREATE_DISCOUNT',
      resourceType: 'discounts',
      resourceId: discount.code,
      summary: `ذخیره کد تخفیف ${discount.code} (${discount.title})`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, discount }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره کد تخفیف ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'discounts');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه کد تخفیف نامعتبر است.' }, { status: 400 });
    }

    await deleteDiscountCode(id);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_DISCOUNT',
      resourceType: 'discounts',
      resourceId: String(id),
      summary: `حذف کد تخفیف #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف کد تخفیف ناموفق بود.' },
      { status: 500 }
    );
  }
}
