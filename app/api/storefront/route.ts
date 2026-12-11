import { NextResponse } from 'next/server';
import { getStorefrontPayload } from '@/lib/storefrontService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const payload = await getStorefrontPayload();
    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'بارگذاری اطلاعات فروشگاه با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
