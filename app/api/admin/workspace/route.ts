import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import { hasPermission, listActiveSessions, listPublicAdminUsers } from '@/lib/adminAuth';
import { getStorefrontPayload } from '@/lib/storefrontService';
import {
  buildPublicWorkspaceSummary,
  getEnterpriseStore,
} from '@/lib/enterpriseService';
import { collectSystemHealthSnapshot } from '@/lib/systemTelemetry';
import { runDualConnectivityCheck } from '@/lib/dbConnectivity';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;

    const [storefront, store, adminUsers, sessions, connectivity] = await Promise.all([
      getStorefrontPayload({ includeInactive: true }),
      getEnterpriseStore(),
      listPublicAdminUsers(),
      listActiveSessions(auth.token),
      runDualConnectivityCheck({ runWriteTest: false, actor: auth.session.username }),
    ]);

    const systemHealth = hasPermission(auth.session, 'system')
      ? await collectSystemHealthSnapshot(store.cacheClearedAt)
      : null;

    const workspace = buildPublicWorkspaceSummary(store, {
      adminUsers: hasPermission(auth.session, 'security') ? adminUsers : [],
      sessions: hasPermission(auth.session, 'security') ? sessions : [],
    });

    if (!hasPermission(auth.session, 'security')) {
      workspace.auditLogs = [];
    }
    if (!hasPermission(auth.session, 'system')) {
      workspace.systemLogs = [];
      workspace.cronJobs = [];
    }

    return NextResponse.json(
      {
        storefront,
        workspace,
        systemHealth,
        connectivity,
        user: {
          id: auth.session.adminUserId,
          username: auth.session.username,
          displayName: auth.session.displayName,
          role: auth.session.role,
          permissions: auth.session.permissions,
          twoFactorEnabled: auth.session.twoFactorEnabled,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'بارگذاری فضای کاری پنل مدیریت ناموفق بود.' },
      { status: 500 }
    );
  }
}
