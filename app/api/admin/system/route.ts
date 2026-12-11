import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  createFullBackupSnapshot,
  getEnterpriseStore,
  getMutableEnterpriseState,
  recordAuditLog,
  recordSystemLog,
} from '@/lib/enterpriseService';
import { collectSystemHealthSnapshot } from '@/lib/systemTelemetry';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'system');
  if (!auth.ok) return auth.response;

  const mem = getMutableEnterpriseState();
  const snapshot = await collectSystemHealthSnapshot(mem.cacheClearedAt);
  return NextResponse.json(
    {
      systemHealth: snapshot,
      cronJobs: mem.cronJobs,
      systemLogs: mem.systemLogs,
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'system');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      action?: string;
      jobId?: string;
    } | null;

    const mem = getMutableEnterpriseState();

    if (body?.action === 'clear-cache') {
      const now = new Date().toISOString();
      mem.cacheClearedAt = now;
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/blog');
        revalidatePath('/sitemap.xml');
      } catch {
        // ignore in preview
      }

      await recordSystemLog({
        level: 'info',
        source: 'api',
        message: 'کش صفحات فروشگاه، وبلاگ و نقشه سایت با موفقیت پاک‌سازی شد.',
      });
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'CLEAR_CACHE',
        resourceType: 'system',
        summary: 'پاک‌سازی کامل کش برنامه',
        ipAddress: auth.ip,
      });

      const snapshot = await collectSystemHealthSnapshot(now);
      return NextResponse.json({ ok: true, systemHealth: snapshot }, { status: 200 });
    }

    if (body?.action === 'run-cron' && body.jobId) {
      const job = mem.cronJobs.find((j) => j.id === body.jobId);
      if (!job) {
        return NextResponse.json({ error: 'وظیفه زمان‌بندی‌شده یافت نشد.' }, { status: 404 });
      }

      const now = new Date().toISOString();
      let summary = job.summary;
      const store = await getEnterpriseStore();

      if (job.id === 'low-stock-scan') {
        const lowCount = store.products.filter(
          (p) => (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 5)
        ).length;
        summary = `اسکن انبار انجام شد: ${lowCount} کالا در وضعیت کمبود یا ناموجودی شناسایی شد.`;
      } else if (job.id === 'coupon-expiry-sweep') {
        const today = now.slice(0, 10);
        let expiredCount = 0;
        for (const d of mem.discounts) {
          if (d.isActive && d.endDate < today) {
            d.isActive = false;
            expiredCount += 1;
          }
        }
        summary = `پایش کدهای تخفیف انجام شد (${expiredCount} کد منقضی غیرفعال گردید).`;
      } else if (job.id === 'session-gc') {
        const supabase = getSupabaseAdmin();
        if (supabase) {
          await supabase.from('admin_sessions').delete().lt('expires_at', now);
        }
        summary = 'نشست‌های منقضی‌شده از حافظه و پایگاه داده پاک‌سازی شدند.';
      } else if (job.id === 'auto-backup') {
        const res = await createFullBackupSnapshot({
          label: `بکاپ خودکار کرون‌جاب (${new Date().toLocaleDateString('fa-IR')})`,
          trigger: 'scheduled',
          createdBy: auth.session.username,
        });
        mem.backupSchedule.lastRunAt = now;
        summary = `نسخه پشتیبان خودکار (${Math.round(res.backup.sizeBytes / 1024)} KB) ذخیره شد.`;
      }

      job.lastRunAt = now;
      job.lastStatus = 'ok';
      job.summary = summary;

      await recordSystemLog({
        level: 'info',
        source: 'cron',
        message: `اجرای دستی کرون‌جاب «${job.nameFa}»`,
        details: summary,
      });

      return NextResponse.json({ ok: true, job, cronJobs: mem.cronJobs }, { status: 200 });
    }

    return NextResponse.json({ error: 'عملیات سیستمی نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'اجرای عملیات سیستمی با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
