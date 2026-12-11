import { NextResponse } from 'next/server';
import { verifyWebsiteConnectivity } from '@/lib/dbConnectivity';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await verifyWebsiteConnectivity();
    return NextResponse.json(status, {
      status: status.ok ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        connected: false,
        tablesReady: false,
        settingsPresent: false,
        latencyMs: null,
        checkedAt: new Date().toISOString(),
        counts: { products: 0, pages: 0, blogPosts: 0, activeDiscounts: 0 },
        error: 'بررسی سلامت اتصال وب‌سایت به پایگاه داده ناموفق بود.',
      },
      { status: 503 }
    );
  }
}
