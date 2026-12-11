import { NextResponse } from 'next/server';
import { extractBearerToken, verifyAdminSessionToken } from '@/lib/adminAuth';
import { seedDefaultStorefront } from '@/lib/storefrontService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!(await verifyAdminSessionToken(token))) {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' },
        { status: 401 }
      );
    }

    const result = await seedDefaultStorefront();
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در بازنشانی داده‌های پیش‌فرض.' },
        { status: 400 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در بازنشانی داده‌ها.' },
      { status: 500 }
    );
  }
}
