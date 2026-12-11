import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import { runDualConnectivityCheck } from '@/lib/dbConnectivity';
import { collectSystemHealthSnapshot } from '@/lib/systemTelemetry';
import { loadEnterpriseOpsState, recordAuditLog } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;

    const connectivity = await runDualConnectivityCheck({
      runWriteTest: false,
      actor: auth.session.username,
    });

    return NextResponse.json(
      { connectivity },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'خطا در بررسی وضعیت اتصال پایگاه داده.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;

    const [connectivity, ops] = await Promise.all([
      runDualConnectivityCheck({
        runWriteTest: true,
        actor: auth.session.username,
        recordLog: true,
      }),
      loadEnterpriseOpsState(),
    ]);

    const systemHealth = await collectSystemHealthSnapshot(ops.cacheClearedAt);

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'VERIFY_DB_CONNECTIVITY',
      resourceType: 'database',
      summary: `تست لحظه‌ای خواندن و نوشتن اتصال وب‌سایت و پنل به دیتابیس (${connectivity.overall})`,
      ipAddress: auth.ip,
    });

    return NextResponse.json(
      { connectivity, systemHealth },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'خطا در اجرای تست خواندن و نوشتن پایگاه داده.' },
      { status: 500 }
    );
  }
}
