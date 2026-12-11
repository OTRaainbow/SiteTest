import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  createFullBackupSnapshot,
  getBackupPayloadById,
  getEnterpriseStore,
  getMutableEnterpriseState,
  recordAuditLog,
  recordSystemLog,
  restoreBackupById,
  saveEnterpriseOpsState,
} from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'backups');
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const downloadId = searchParams.get('download');
  if (downloadId) {
    const payload = await getBackupPayloadById(Number(downloadId));
    if (!payload) {
      return NextResponse.json({ error: 'فایل پشتیبان یافت نشد.' }, { status: 404 });
    }
    const jsonText = JSON.stringify(payload, null, 2);
    return new NextResponse(jsonText, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="molino-backup-${downloadId}.json"`,
      },
    });
  }

  const store = await getEnterpriseStore();
  return NextResponse.json(
    {
      backups: store.backups.map(({ payload: _omit, ...rest }) => {
        void _omit;
        return rest;
      }),
      backupSchedule: store.backupSchedule,
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'backups');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      action?: 'create' | 'schedule';
      label?: string;
      enabled?: boolean;
      frequency?: 'daily' | 'weekly';
      retentionCount?: number;
    } | null;

    const store = await getEnterpriseStore();

    if (body?.action === 'schedule') {
      const nextSchedule = {
        ...store.backupSchedule,
        enabled: Boolean(body.enabled),
        frequency: (body.frequency === 'weekly' ? 'weekly' : 'daily') as 'daily' | 'weekly',
        retentionCount: Math.max(3, Math.min(30, Math.round(Number(body.retentionCount || 14)))),
      };
      await saveEnterpriseOpsState({ backupSchedule: nextSchedule });
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'UPDATE_BACKUP_SCHEDULE',
        resourceType: 'backups',
        summary: `تنظیم زمان‌بندی بکاپ خودکار (${nextSchedule.frequency})`,
        ipAddress: auth.ip,
      });
      return NextResponse.json({ ok: true, backupSchedule: nextSchedule }, { status: 200 });
    }

    const res = await createFullBackupSnapshot({
      label: body?.label,
      trigger: 'manual',
      createdBy: auth.session.username,
    });

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'CREATE_BACKUP',
      resourceType: 'backups',
      resourceId: String(res.backup.id),
      summary: `ایجاد بکاپ دستی: ${res.backup.label}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, backup: res.backup }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'ایجاد نسخه پشتیبان با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'backups');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as { id?: number } | null;
    if (!body?.id) {
      return NextResponse.json({ error: 'شناسه نسخه پشتیبان الزامی است.' }, { status: 400 });
    }

    const res = await restoreBackupById(Number(body.id));
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 404 });
    }

    await recordSystemLog({
      level: 'warn',
      source: 'db',
      message: `بازیابی نسخه پشتیبان #${body.id} توسط ${auth.session.username}`,
    });
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'RESTORE_BACKUP',
      resourceType: 'backups',
      resourceId: String(body.id),
      summary: `بازیابی کامل اطلاعات از نسخه پشتیبان #${body.id}`,
      ipAddress: auth.ip,
    });

    try {
      revalidatePath('/', 'layout');
    } catch {
      // ignore
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'بازیابی نسخه پشتیبان ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'backups');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'شناسه بکاپ نامعتبر است.' }, { status: 400 });
    }

    const mem = getMutableEnterpriseState();
    mem.backups = mem.backups.filter((b) => b.id !== id);
    const supabase = getSupabaseAdmin();
    if (supabase) await supabase.from('backups').delete().eq('id', id);

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_BACKUP',
      resourceType: 'backups',
      resourceId: String(id),
      summary: `حذف فایل پشتیبان #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف نسخه پشتیبان ناموفق بود.' },
      { status: 500 }
    );
  }
}
