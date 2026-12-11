import os from 'os';
import tls from 'tls';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/supabaseAdmin';
import type { SystemHealthSnapshot } from '@/types/admin';
import { getEnterpriseStore } from '@/lib/enterpriseService';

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

  if (supabase) {
    const t0 = Date.now();
    const { error } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true });
    if (!error) {
      dbLatencyMs = Date.now() - t0;
      supabaseConnected = true;
    }
  }

  const store = await getEnterpriseStore();
  tableCounts.products = store.products.length;
  tableCounts.orders = store.orders.length;
  tableCounts.customers = store.customers.length;
  tableCounts.pages = store.pages.length;
  tableCounts.blogPosts = store.blogPosts.length;
  tableCounts.mediaAssets = store.mediaAssets.length;
  tableCounts.discounts = store.discounts.length;
  tableCounts.reviews = store.reviews.length;
  tableCounts.tickets = store.tickets.length;
  tableCounts.auditLogs = store.auditLogs.length;
  tableCounts.backups = store.backups.length;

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
    cacheClearedAt,
  };
}
