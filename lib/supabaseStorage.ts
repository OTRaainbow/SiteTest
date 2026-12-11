import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const MEDIA_BUCKET_NAME = 'molino-media';
export const MAX_STORAGE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

export function parseDataUrlImage(dataUrl: string): {
  buffer: Buffer;
  mimeType: string;
  ext: string;
} | null {
  const match = dataUrl
    .trim()
    .match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;

  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_MIMES.get(mimeType);
  if (!ext) return null;

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_STORAGE_IMAGE_BYTES) {
    return null;
  }

  return { buffer, mimeType, ext };
}

function sanitizePathSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export async function getStorageBucketStatus(): Promise<{
  ready: boolean;
  bucketName: string;
  error?: string;
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ready: false, bucketName: MEDIA_BUCKET_NAME, error: 'Supabase not configured' };
  }
  try {
    const { data, error } = await supabase.storage.getBucket(MEDIA_BUCKET_NAME);
    if (error || !data) {
      return {
        ready: false,
        bucketName: MEDIA_BUCKET_NAME,
        error: error?.message || 'Bucket missing',
      };
    }
    return { ready: true, bucketName: MEDIA_BUCKET_NAME };
  } catch {
    return { ready: false, bucketName: MEDIA_BUCKET_NAME, error: 'Bucket check failed' };
  }
}

export async function ensureMediaBucketExists(): Promise<{
  ok: boolean;
  created?: boolean;
  error?: string;
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: false, error: 'اتصال Supabase پیکربندی نشده است.' };
  }

  const status = await getStorageBucketStatus();
  if (status.ready) {
    return { ok: true, created: false };
  }

  const { error } = await supabase.storage.createBucket(MEDIA_BUCKET_NAME, {
    public: true,
    fileSizeLimit: MAX_STORAGE_IMAGE_BYTES,
    allowedMimeTypes: [
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
    ],
  });

  if (error && !error.message?.toLowerCase().includes('already exists')) {
    return { ok: false, error: error.message || 'ایجاد باکت Storage ناموفق بود.' };
  }

  return { ok: true, created: true };
}

export async function uploadImageToSupabaseStorage(params: {
  dataUrl: string;
  folder?: string;
  fileName?: string;
}): Promise<{
  ok: boolean;
  url: string;
  storageBacked: boolean;
  mimeType?: string;
  sizeBytes?: number;
  storagePath?: string;
}> {
  const parsed = parseDataUrlImage(params.dataUrl);
  if (!parsed) {
    return { ok: false, url: params.dataUrl, storageBacked: false };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      ok: true,
      url: params.dataUrl,
      storageBacked: false,
      mimeType: parsed.mimeType,
      sizeBytes: parsed.buffer.length,
    };
  }

  try {
    const bucketRes = await ensureMediaBucketExists();
    if (!bucketRes.ok) {
      return {
        ok: true,
        url: params.dataUrl,
        storageBacked: false,
        mimeType: parsed.mimeType,
        sizeBytes: parsed.buffer.length,
      };
    }

    const safeFolder = sanitizePathSegment(params.folder || 'general', 'general');
    const safeName = sanitizePathSegment(params.fileName || 'image', 'image');
    const storagePath = `${safeFolder}/${Date.now()}-${safeName}.${parsed.ext}`;

    const { error } = await supabase.storage
      .from(MEDIA_BUCKET_NAME)
      .upload(storagePath, parsed.buffer, {
        contentType: parsed.mimeType,
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      return {
        ok: true,
        url: params.dataUrl,
        storageBacked: false,
        mimeType: parsed.mimeType,
        sizeBytes: parsed.buffer.length,
      };
    }

    const { data: pubData } = supabase.storage
      .from(MEDIA_BUCKET_NAME)
      .getPublicUrl(storagePath);

    if (!pubData?.publicUrl) {
      return {
        ok: true,
        url: params.dataUrl,
        storageBacked: false,
        mimeType: parsed.mimeType,
        sizeBytes: parsed.buffer.length,
      };
    }

    return {
      ok: true,
      url: pubData.publicUrl,
      storageBacked: true,
      mimeType: parsed.mimeType,
      sizeBytes: parsed.buffer.length,
      storagePath,
    };
  } catch {
    return {
      ok: true,
      url: params.dataUrl,
      storageBacked: false,
      mimeType: parsed.mimeType,
      sizeBytes: parsed.buffer.length,
    };
  }
}

export async function deleteImageFromSupabaseStorage(url: string | undefined | null): Promise<void> {
  if (!url || !url.includes(`/storage/v1/object/public/${MEDIA_BUCKET_NAME}/`)) {
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  try {
    const marker = `/storage/v1/object/public/${MEDIA_BUCKET_NAME}/`;
    const idx = url.indexOf(marker);
    if (idx < 0) return;
    const rawPath = url.slice(idx + marker.length).split('?')[0];
    const decodedPath = decodeURIComponent(rawPath);
    if (decodedPath && !decodedPath.includes('..')) {
      await supabase.storage.from(MEDIA_BUCKET_NAME).remove([decodedPath]);
    }
  } catch {
    // ignore storage cleanup errors
  }
}
