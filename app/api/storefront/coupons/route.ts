import { NextResponse } from 'next/server';
import { validateCouponForCart } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      code?: string;
      subtotal?: number;
      categorySlugs?: string[];
      productIds?: number[];
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'اطلاعات کد تخفیف نامعتبر است.' },
        { status: 400 }
      );
    }

    const res = await validateCouponForCart({
      code: String(body.code || ''),
      subtotal: Math.max(0, Number(body.subtotal || 0)),
      categorySlugs: Array.isArray(body.categorySlugs) ? body.categorySlugs : [],
      productIds: Array.isArray(body.productIds) ? body.productIds : [],
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json(
      {
        ok: true,
        code: res.discount.code,
        title: res.discount.title,
        type: res.discount.type,
        value: res.discount.value,
        discountAmount: res.discountAmount,
        discountPercent: res.discountPercent,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'بررسی کد تخفیف با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
