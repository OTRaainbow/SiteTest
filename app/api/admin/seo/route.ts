import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteRedirectRule,
  getEnterpriseStore,
  recordAuditLog,
  upsertRedirectRule,
} from '@/lib/enterpriseService';
import type { SeoRedirectRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'seo');
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json({ redirects: store.redirects }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'seo');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Partial<SeoRedirectRecord> | null;
    if (!body || !body.fromPath || !body.toPath) {
      return NextResponse.json(
        { error: 'مسیر مبدا و مقصد ریدایرکت الزامی است.' },
        { status: 400 }
      );
    }

    const rule = await upsertRedirectRule(body);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'UPSERT_REDIRECT',
      resourceType: 'seo_redirects',
      resourceId: String(rule.id),
      summary: `تنظیم ریدایرکت ${rule.statusCode}: ${rule.fromPath} → ${rule.toPath}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, redirect: rule }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره قانون ریدایرکت ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'seo');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه ریدایرکت نامعتبر است.' }, { status: 400 });
    }

    await deleteRedirectRule(id);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_REDIRECT',
      resourceType: 'seo_redirects',
      resourceId: String(id),
      summary: `حذف ریدایرکت #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف قانون ریدایرکت ناموفق بود.' },
      { status: 500 }
    );
  }
}
