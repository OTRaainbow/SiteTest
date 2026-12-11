import { NextResponse } from 'next/server';
import { extractBearerToken, verifyAdminSessionToken } from '@/lib/adminAuth';
import { saveSiteConfig } from '@/lib/storefrontService';
import { validateSiteConfigUrls } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!(await verifyAdminSessionToken(token))) {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const validated = validateSiteConfigUrls(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const result = await saveSiteConfig(validated.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در ذخیره تنظیمات.' },
        { status: 500 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره‌سازی تنظیمات با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
