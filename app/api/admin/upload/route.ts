import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import { recordAuditLog, upsertMediaAsset } from '@/lib/enterpriseService';
import { uploadImageToSupabaseStorage } from '@/lib/supabaseStorage';
import type { MediaFolder } from '@/types/admin';

export const dynamic = 'force-dynamic';

const VALID_FOLDERS: MediaFolder[] = ['products', 'heroes', 'blog', 'branding', 'general'];

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, [
      'media',
      'products',
      'content',
      'settings',
      'seo',
    ]);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      dataUrl?: string;
      folder?: MediaFolder;
      fileName?: string;
      altText?: string;
      width?: number;
      height?: number;
      registerAsset?: boolean;
    } | null;

    if (!body || typeof body.dataUrl !== 'string' || !body.dataUrl.startsWith('data:image/')) {
      return NextResponse.json(
        { error: 'داده تصویر ارسال‌شده معتبر نیست.' },
        { status: 400 }
      );
    }

    const folder: MediaFolder = VALID_FOLDERS.includes(body.folder as MediaFolder)
      ? (body.folder as MediaFolder)
      : 'general';
    const fileName = (body.fileName || `upload-${Date.now().toString().slice(-5)}.webp`).slice(0, 120);

    const upload = await uploadImageToSupabaseStorage({
      dataUrl: body.dataUrl,
      folder,
      fileName,
    });

    if (!upload.ok) {
      return NextResponse.json(
        { error: 'فرمت یا حجم تصویر مجاز نیست (حداکثر ۵ مگابایت، فرمت PNG/JPG/WEBP/GIF).' },
        { status: 400 }
      );
    }

    let asset = undefined;
    if (body.registerAsset !== false) {
      asset = await upsertMediaAsset({
        name: fileName,
        folder,
        url: upload.url,
        altText: body.altText || fileName.replace(/\.[^.]+$/, ''),
        mimeType: upload.mimeType || 'image/webp',
        sizeBytes: upload.sizeBytes || Math.round((body.dataUrl.length * 3) / 4),
        width: body.width,
        height: body.height,
      });
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'UPLOAD_IMAGE',
      resourceType: upload.storageBacked ? 'supabase_storage' : 'media_assets',
      resourceId: asset ? String(asset.id) : fileName,
      summary: `آپلود تصویر ${fileName} در ${upload.storageBacked ? 'Supabase Storage' : 'حالت جایگزین محلی'}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json(
      {
        ok: true,
        url: upload.url,
        storageBacked: upload.storageBacked,
        asset,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'آپلود تصویر با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
