import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  getEnterpriseStore,
  getMutableEnterpriseState,
  recordAuditLog,
  upsertCustomerRecord,
} from '@/lib/enterpriseService';
import type { CustomerRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, ['customers', 'reports']);
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json({ customers: store.customers }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'customers');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Partial<CustomerRecord> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'اطلاعات مشتری نامعتبر است.' }, { status: 400 });
    }

    const saved = await upsertCustomerRecord(body);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: body.id ? 'UPDATE_CUSTOMER' : 'CREATE_CUSTOMER',
      resourceType: 'customers',
      resourceId: String(saved.id),
      summary: `${body.id ? 'ویرایش' : 'ثبت'} پروفایل مشتری: ${saved.name}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, customer: saved }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره اطلاعات مشتری ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'customers');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه مشتری نامعتبر است.' }, { status: 400 });
    }

    const mem = getMutableEnterpriseState();
    mem.customers = mem.customers.filter((c) => c.id !== id);
    const supabase = getSupabaseAdmin();
    if (supabase) await supabase.from('customers').delete().eq('id', id);

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_CUSTOMER',
      resourceType: 'customers',
      resourceId: String(id),
      summary: `حذف حساب مشتری #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف مشتری ناموفق بود.' },
      { status: 500 }
    );
  }
}
