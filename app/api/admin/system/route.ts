import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  createFullBackupSnapshot,
  getEnterpriseStore,
  recordAuditLog,
  recordSystemLog,
  saveEnterpriseOpsState,
  sweepExpiredDiscounts,
} from '@/lib/enterpriseService';
import { collectSystemHealthSnapshot } from '@/lib/systemTelemetry';
import { ensureMediaBucketExists } from '@/lib/supabaseStorage';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'system');
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  const snapshot = await collectSystemHealthSnapshot(store.cacheClearedAt);
  return NextResponse.json(
    {
      systemHealth: snapshot,
      cronJobs: store.cronJobs,
      systemLogs: store.systemLogs,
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

    const store = await getEnterpriseStore();

    if (body?.action === 'clear-cache') {
      const now = new Date().toISOString();
      await saveEnterpriseOpsState({ cacheClearedAt: now });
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

    if (body?.action === 'init-bucket') {
      const bucketRes = await ensureMediaBucketExists();
      if (!bucketRes.ok) {
        return NextResponse.json(
          { error: bucketRes.error || 'ایجاد باکت Storage با خطا مواجه شد.' },
          { status: 400 }
        );
      }

      await recordSystemLog({
        level: 'info',
        source: 'db',
        message: bucketRes.created
          ? 'باکت Supabase Storage با نام molino-media با موفقیت ساخته شد.'
          : 'باکت Supabase Storage با نام molino-media هم‌اکنون فعال و آماده است.',
      });
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'INIT_STORAGE_BUCKET',
        resourceType: 'supabase_storage',
        resourceId: 'molino-media',
        summary: 'ایجاد و همگام‌سازی باکت رسانه‌ای molino-media',
        ipAddress: auth.ip,
      });

      const snapshot = await collectSystemHealthSnapshot(store.cacheClearedAt);
      return NextResponse.json(
        { ok: true, created: bucketRes.created, systemHealth: snapshot },
        { status: 200 }
      );
    }

    if (body?.action === 'run-cron' && body.jobId) {
      const targetIdx = store.cronJobs.findIndex((j) => j.id === body.jobId);
      if (targetIdx < 0) {
        return NextResponse.json({ error: 'وظیفه زمان‌بندی‌شده یافت نشد.' }, { status: 404 });
      }

      const now = new Date().toISOString();
      const updatedJobs = store.cronJobs.map((j) => ({ ...j }));
      const job = updatedJobs[targetIdx];
      let summary = job.summary;
      let nextBackupSchedule = store.backupSchedule;

      if (job.id === 'low-stock-scan') {
        const lowCount = store.products.filter(
          (p) => (p.stockQty ?? 0) <= (p.lowStockThreshold ?? 5)
        ).length;
        summary = `اسکن انبار انجام شد: ${lowCount} کالا در وضعیت کمبود یا ناموجودی شناسایی شد.`;
      } else if (job.id === 'coupon-expiry-sweep') {
        const today = now.slice(0, 10);
        const expiredCount = await sweepExpiredDiscounts(today);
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
        nextBackupSchedule = { ...store.backupSchedule, lastRunAt: now };
        summary = `نسخه پشتیبان خودکار (${Math.round(res.backup.sizeBytes / 1024)} KB) ذخیره شد.`;
      }

      job.lastRunAt = now;
      job.lastStatus = 'ok';
      job.summary = summary;

      await saveEnterpriseOpsState({
        cronJobs: updatedJobs,
        ...(job.id === 'auto-backup' ? { backupSchedule: nextBackupSchedule } : {}),
      });

      await recordSystemLog({
        level: 'info',
        source: 'cron',
        message: `اجرای دستی کرون‌جاب «${job.nameFa}»`,
        details: summary,
      });

      const refreshedStore = await getEnterpriseStore();
      return NextResponse.json(
        {
          ok: true,
          job,
          cronJobs: refreshedStore.cronJobs,
          systemLogs: refreshedStore.systemLogs,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ error: 'عملیات سیستمی نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'اجرای عملیات سیستمی با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
