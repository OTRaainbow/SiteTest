import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { recordAuditLog, seedFullEnterpriseDatabase } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;

    const result = await seedFullEnterpriseDatabase();
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در بازنشانی داده‌های پیش‌فرض.' },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'SEED_DATABASE',
      resourceType: 'all',
      summary: 'همگام‌سازی و بارگذاری کامل داده‌های اولیه در پایگاه داده',
      ipAddress: auth.ip,
    });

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
