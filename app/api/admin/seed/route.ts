import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { resetEnterpriseToCleanStructure } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;

    const result = await resetEnterpriseToCleanStructure(
      auth.session.username,
      auth.ip
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در بازنشانی پایگاه داده به ساختار پایه.' },
        { status: 400 }
      );
    }

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/blog');
      revalidatePath('/sitemap.xml');
    } catch {
      // ignore
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در بازنشانی داده‌ها.' },
      { status: 500 }
    );
  }
}
