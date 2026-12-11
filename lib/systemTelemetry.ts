import os from 'os';
import tls from 'tls';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/supabaseAdmin';
import type { SystemHealthSnapshot } from '@/types/admin';
import { getEnterpriseStore } from '@/lib/enterpriseService';
import { SUPABASE_TABLE_NAMES } from '@/lib/schemaSql';
import { getStorageBucketStatus, MEDIA_BUCKET_NAME } from '@/lib/supabaseStorage';

async function checkTlsDaysRemaining(host: string): Promise<{
  status: 'valid' | 'not-https' | 'local';
  days: number | null;
}> {
  if (!host || host === 'localhost' || host.startsWith('127.')) {
    return { status: 'local', days: null };
  }
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host,
        port: 443,
        servername: host,
        timeout: 1800,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          socket.end();
          if (cert && cert.valid_to) {
            const expiry = new Date(cert.valid_to).getTime();
            const days = Math.max(
              0,
              Math.round((expiry - Date.now()) / (1000 * 60 * 60 * 24))
            );
            resolve({ status: 'valid', days });
            return;
          }
        } catch {
          // ignore
        }
        resolve({ status: 'valid', days: null });
      }
    );
    socket.on('error', () => {
      socket.destroy();
      resolve({ status: 'not-https', days: null });
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve({ status: 'not-https', days: null });
    });
  });
}

export async function collectSystemHealthSnapshot(
  cacheClearedAt?: string
): Promise<SystemHealthSnapshot> {
  const memTotal = Math.round(os.totalmem() / (1024 * 1024));
  const memFree = Math.round(os.freemem() / (1024 * 1024));
  const memUsed = Math.max(1, memTotal - memFree);
  const heapUsed = Math.round(process.memoryUsage().heapUsed / (1024 * 1024));
  const load = os.loadavg().map((n) => Math.round(n * 100) / 100);
  const supabaseConfigured = isSupabaseConfigured();
  const supabase = getSupabaseAdmin();

  let dbLatencyMs: number | null = null;
  let supabaseConnected = false;
  const tableCounts: Record<string, number> = {};
  const tableStatus: Record<string, { ready: boolean; count: number }> = {};

  for (const tbl of SUPABASE_TABLE_NAMES) {
    tableStatus[tbl] = { ready: false, count: 0 };
  }

  let storageBucketReady = false;
  let storageBucketName = MEDIA_BUCKET_NAME;

  if (supabase) {
    const t0 = Date.now();
    const [probeRes, bucketStatus, ...tableChecks] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      getStorageBucketStatus(),
      ...SUPABASE_TABLE_NAMES.map(async (tableName) => {
        const res = await supabase
          .from(tableName)
          .select('*', { count: 'exact', head: true });
        return {
          tableName,
          ready: !res.error,
          count: !res.error ? res.count ?? 0 : 0,
        };
      }),
    ]);

    if (!probeRes.error) {
      dbLatencyMs = Date.now() - t0;
      supabaseConnected = true;
    }

    storageBucketReady = bucketStatus.ready;
    storageBucketName = bucketStatus.bucketName;

    for (const check of tableChecks) {
      tableStatus[check.tableName] = {
        ready: check.ready,
        count: check.count,
      };
      tableCounts[check.tableName] = check.count;
      if (check.ready && dbLatencyMs === null) {
        dbLatencyMs = Date.now() - t0;
        supabaseConnected = true;
      }
    }
  }

  const store = await getEnterpriseStore();
  tableCounts.products = tableStatus.products.ready
    ? tableStatus.products.count
    : store.products.length;
  tableCounts.orders = tableStatus.orders.ready
    ? tableStatus.orders.count
    : store.orders.length;
  tableCounts.customers = tableStatus.customers.ready
    ? tableStatus.customers.count
    : store.customers.length;
  tableCounts.pages = tableStatus.cms_pages.ready
    ? tableStatus.cms_pages.count
    : store.pages.length;
  tableCounts.blogPosts = tableStatus.blog_posts.ready
    ? tableStatus.blog_posts.count
    : store.blogPosts.length;
  tableCounts.mediaAssets = tableStatus.media_assets.ready
    ? tableStatus.media_assets.count
    : store.mediaAssets.length;
  tableCounts.discounts = tableStatus.discounts.ready
    ? tableStatus.discounts.count
    : store.discounts.length;
  tableCounts.reviews = tableStatus.product_reviews.ready
    ? tableStatus.product_reviews.count
    : store.reviews.length;
  tableCounts.tickets = tableStatus.support_tickets.ready
    ? tableStatus.support_tickets.count
    : store.tickets.length;
  tableCounts.auditLogs = tableStatus.audit_logs.ready
    ? tableStatus.audit_logs.count
    : store.auditLogs.length;
  tableCounts.backups = tableStatus.backups.ready
    ? tableStatus.backups.count
    : store.backups.length;

  const appUrl =
    process.env.APP_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  let domainHost = 'localhost';
  let sslStatus: 'valid' | 'not-https' | 'local' = 'local';
  let sslDaysRemaining: number | null = null;

  try {
    const parsed = new URL(appUrl);
    domainHost = parsed.hostname;
    if (parsed.protocol === 'https:') {
      const tlsInfo = await checkTlsDaysRemaining(parsed.hostname);
      sslStatus = tlsInfo.status;
      sslDaysRemaining = tlsInfo.days;
    } else if (parsed.hostname !== 'localhost' && !parsed.hostname.startsWith('127.')) {
      sslStatus = 'not-https';
    }
  } catch {
    // keep default
  }

  return {
    serverTime: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    nodeVersion: process.version,
    nextVersion: '15.4.9',
    platform: `${os.platform()} (${os.arch()})`,
    cpuLoadAvg: load,
    cpuCount: os.cpus().length || 1,
    memoryUsedMb: memUsed,
    memoryTotalMb: memTotal,
    heapUsedMb: heapUsed,
    diskEstimateMb: Math.max(48, Math.round(JSON.stringify(store).length / 1024 / 1024 + 48)),
    supabaseConfigured,
    supabaseConnected,
    dbLatencyMs,
    storageBucketReady,
    storageBucketName,
    tableStatus,
    tableCounts,
    appUrl,
    sslStatus,
    sslDaysRemaining,
    domainHost,
    apiHealth: {
      storefront: 'ok',
      database: supabaseConnected ? 'ok' : 'preview',
      auth: 'ok',
    },
    cacheClearedAt: cacheClearedAt ?? store.cacheClearedAt,
  };
}
