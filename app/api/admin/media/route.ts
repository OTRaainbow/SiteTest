import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteMediaAsset,
  getEnterpriseStore,
  recordAuditLog,
  upsertMediaAsset,
} from '@/lib/enterpriseService';
import { isSafeImageUrl } from '@/lib/validation';
import type { MediaAssetRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, ['media', 'content', 'seo']);
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json({ mediaAssets: store.mediaAssets }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, ['media', 'content', 'seo']);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Partial<MediaAssetRecord> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'اطلاعات فایل نامعتبر است.' }, { status: 400 });
    }
    if (!body.id && (!body.url || !isSafeImageUrl(body.url))) {
      return NextResponse.json(
        { error: 'نشانی یا داده تصویر معتبر نیست (حداکثر ۱.۸ مگابایت).' },
        { status: 400 }
      );
    }

    const asset = await upsertMediaAsset(body);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: body.id ? 'UPDATE_MEDIA' : 'UPLOAD_MEDIA',
      resourceType: 'media_assets',
      resourceId: String(asset.id),
      summary: `${body.id ? 'ویرایش' : 'آپلود'} فایل رسانه: ${asset.name}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, asset }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره فایل رسانه ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'media');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه فایل نامعتبر است.' }, { status: 400 });
    }

    await deleteMediaAsset(id);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_MEDIA',
      resourceType: 'media_assets',
      resourceId: String(id),
      summary: `حذف فایل رسانه #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف فایل رسانه ناموفق بود.' },
      { status: 500 }
    );
  }
}
