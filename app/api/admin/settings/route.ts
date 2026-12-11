import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { getStorefrontPayload, saveSiteConfig } from '@/lib/storefrontService';
import { recordAuditLog, recordContentRevision } from '@/lib/enterpriseService';
import { validateSiteConfigUrls } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const auth = await requireAdminSession(request, ['settings', 'content', 'seo', 'discounts']);
    if (!auth.ok) return auth.response;

    const body = await request.json().catch(() => null);
    const validated = validateSiteConfigUrls(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const previous = await getStorefrontPayload();
    await recordContentRevision({
      entityType: 'site_config',
      entityId: 'primary',
      title: `تنظیمات و محتوای کل سایت (${validated.data.brand.siteName})`,
      snapshot: previous.config,
      actorName: auth.session.username,
    });

    const result = await saveSiteConfig(validated.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در ذخیره تنظیمات.' },
        { status: 500 }
      );
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'UPDATE_SITE_CONFIG',
      resourceType: 'site_settings',
      resourceId: 'primary',
      summary: 'به‌روزرسانی تنظیمات فروشگاه، محتوا، منوها یا سئو',
      ipAddress: auth.ip,
    });

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/sitemap.xml');
    } catch {
      // ignore in preview
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره‌سازی تنظیمات با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
