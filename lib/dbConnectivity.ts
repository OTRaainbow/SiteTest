import { getSupabaseAdmin, isMissingTableError } from '@/lib/supabaseAdmin';
import { SUPABASE_TABLE_NAMES } from '@/lib/schemaSql';
import { getStorageBucketStatus } from '@/lib/supabaseStorage';
import { recordSystemLog } from '@/lib/enterpriseService';
import type {
  ConnectivityReport,
  PanelConnectivityStatus,
  WebsiteConnectivityStatus,
} from '@/types/admin';

export async function verifyWebsiteConnectivity(): Promise<WebsiteConnectivityStatus> {
  const checkedAt = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      connected: false,
      tablesReady: false,
      settingsPresent: false,
      latencyMs: null,
      checkedAt,
      counts: { products: 0, pages: 0, blogPosts: 0, activeDiscounts: 0 },
      error: 'متغیرهای اتصال به پایگاه داده Supabase تنظیم نشده‌اند.',
    };
  }

  const t0 = Date.now();
  try {
    const [settingsRes, productsRes, pagesRes, blogRes, discountsRes] = await Promise.all([
      supabase.from('site_settings').select('id').eq('id', 'primary').maybeSingle(),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('cms_pages').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('blog_posts').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('discounts').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ]);

    const latencyMs = Date.now() - t0;

    if (
      isMissingTableError(settingsRes.error) ||
      isMissingTableError(productsRes.error) ||
      isMissingTableError(pagesRes.error) ||
      isMissingTableError(blogRes.error) ||
      isMissingTableError(discountsRes.error)
    ) {
      return {
        ok: false,
        connected: true,
        tablesReady: false,
        settingsPresent: false,
        latencyMs,
        checkedAt,
        counts: { products: 0, pages: 0, blogPosts: 0, activeDiscounts: 0 },
        error: 'یک یا چند جدول مورد نیاز وب‌سایت در Supabase ایجاد نشده‌اند.',
      };
    }

    const firstErr =
      settingsRes.error ||
      productsRes.error ||
      pagesRes.error ||
      blogRes.error ||
      discountsRes.error;

    if (firstErr) {
      return {
        ok: false,
        connected: false,
        tablesReady: false,
        settingsPresent: false,
        latencyMs,
        checkedAt,
        counts: { products: 0, pages: 0, blogPosts: 0, activeDiscounts: 0 },
        error: 'خطا در خواندن اطلاعات وب‌سایت از پایگاه داده Supabase.',
      };
    }

    return {
      ok: true,
      connected: true,
      tablesReady: true,
      settingsPresent: Boolean(settingsRes.data?.id),
      latencyMs,
      checkedAt,
      counts: {
        products: productsRes.count ?? 0,
        pages: pagesRes.count ?? 0,
        blogPosts: blogRes.count ?? 0,
        activeDiscounts: discountsRes.count ?? 0,
      },
    };
  } catch {
    return {
      ok: false,
      connected: false,
      tablesReady: false,
      settingsPresent: false,
      latencyMs: null,
      checkedAt,
      counts: { products: 0, pages: 0, blogPosts: 0, activeDiscounts: 0 },
      error: 'عدم دسترسی شبکه به پایگاه داده Supabase از مسیر وب‌سایت.',
    };
  }
}

export async function verifyPanelConnectivity(options?: {
  runWriteTest?: boolean;
  actor?: string;
}): Promise<PanelConnectivityStatus> {
  const checkedAt = new Date().toISOString();
  const totalTables = SUPABASE_TABLE_NAMES.length;
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      connected: false,
      readOk: false,
      writeOk: options?.runWriteTest ? false : null,
      tablesReadyCount: 0,
      totalTables,
      storageBucketReady: false,
      latencyMs: null,
      writeLatencyMs: null,
      checkedAt,
      error: 'اتصال پنل به Supabase پیکربندی نشده است.',
    };
  }

  const t0 = Date.now();
  try {
    const [bucketStatus, ...tableChecks] = await Promise.all([
      getStorageBucketStatus(),
      ...SUPABASE_TABLE_NAMES.map(async (tableName) => {
        const res = await supabase
          .from(tableName)
          .select('*', { count: 'exact', head: true });
        return {
          tableName,
          ready: !res.error,
          isMissing: isMissingTableError(res.error),
          error: res.error,
        };
      }),
    ]);

    const latencyMs = Date.now() - t0;
    const tablesReadyCount = tableChecks.filter((t) => t.ready).length;
    const readOk = tablesReadyCount === totalTables;

    let writeOk: boolean | null = null;
    let writeLatencyMs: number | null = null;
    let writeErrorMsg: string | undefined;

    if (options?.runWriteTest) {
      const w0 = Date.now();
      const probePayload = {
        checkedAt,
        actor: options.actor || 'admin',
        status: 'ok',
      };
      const writeRes = await supabase.from('system_settings').upsert({
        key: 'connectivity_probe',
        value: probePayload,
        updated_at: checkedAt,
      });

      if (!writeRes.error) {
        const verifyRead = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'connectivity_probe')
          .maybeSingle();
        writeLatencyMs = Date.now() - w0;
        writeOk = !verifyRead.error && Boolean(verifyRead.data?.value);
        if (!writeOk) {
          writeErrorMsg = 'نوشتن در جدول انجام شد اما خواندن مجدد ناموفق بود.';
        }
      } else {
        writeLatencyMs = Date.now() - w0;
        writeOk = false;
        writeErrorMsg = isMissingTableError(writeRes.error)
          ? 'جدول system_settings برای تست نوشتن موجود نیست.'
          : 'تست نوشتن پنل در پایگاه داده با خطا مواجه شد.';
      }
    }

    const connected = tablesReadyCount > 0;
    const ok =
      connected &&
      readOk &&
      (writeOk === null || writeOk === true);

    let error: string | undefined = writeErrorMsg;
    if (!error && !connected) {
      error = 'هیچ‌یک از جداول پنل در پایگاه داده در دسترس نیستند.';
    } else if (!error && !readOk) {
      error = `${tablesReadyCount} از ${totalTables} جدول آماده است؛ برخی جداول اسکیما ایجاد نشده‌اند.`;
    }

    return {
      ok,
      connected,
      readOk,
      writeOk,
      tablesReadyCount,
      totalTables,
      storageBucketReady: bucketStatus.ready,
      latencyMs,
      writeLatencyMs,
      checkedAt,
      error,
    };
  } catch {
    return {
      ok: false,
      connected: false,
      readOk: false,
      writeOk: options?.runWriteTest ? false : null,
      tablesReadyCount: 0,
      totalTables,
      storageBucketReady: false,
      latencyMs: null,
      writeLatencyMs: null,
      checkedAt,
      error: 'عدم دسترسی پنل به پایگاه داده Supabase.',
    };
  }
}

export async function runDualConnectivityCheck(options?: {
  runWriteTest?: boolean;
  actor?: string;
  recordLog?: boolean;
}): Promise<ConnectivityReport> {
  const checkedAt = new Date().toISOString();
  const [website, panel] = await Promise.all([
    verifyWebsiteConnectivity(),
    verifyPanelConnectivity({
      runWriteTest: options?.runWriteTest,
      actor: options?.actor,
    }),
  ]);

  let overall: ConnectivityReport['overall'] = 'disconnected';
  if (website.ok && panel.ok) {
    overall = 'connected';
  } else if (website.connected || panel.connected) {
    overall = 'degraded';
  }

  if (options?.recordLog) {
    await recordSystemLog({
      level: overall === 'connected' ? 'info' : overall === 'degraded' ? 'warn' : 'error',
      source: 'db',
      message:
        overall === 'connected'
          ? `تایید اتصال دوطرفه دیتابیس: وب‌سایت (${website.latencyMs ?? 0}ms) و پنل (${panel.latencyMs ?? 0}ms)`
          : `هشدار اتصال پایگاه داده (${overall}): ${website.error || panel.error || 'نیاز به بررسی'}`,
    }).catch(() => null);
  }

  return {
    overall,
    website,
    panel,
    checkedAt,
  };
}
