import { NextResponse } from 'next/server';
import { createStorefrontOrder } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      shippingAddress?: string;
      postalCode?: string;
      paymentMethod?: string;
      shippingMethod?: string;
      couponCode?: string;
      items?: { productId: number; quantity: number; selectedColor?: string }[];
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'اطلاعات سفارش ارسال‌شده نامعتبر است.' },
        { status: 400 }
      );
    }

    const result = await createStorefrontOrder({
      customerName: body.customerName || '',
      customerPhone: body.customerPhone || '',
      customerEmail: body.customerEmail,
      shippingAddress: body.shippingAddress || '',
      postalCode: body.postalCode,
      paymentMethod: body.paymentMethod,
      shippingMethod: body.shippingMethod,
      couponCode: body.couponCode,
      items: Array.isArray(body.items) ? body.items : [],
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ ok: true, order: result.order }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'ثبت سفارش با خطای داخلی مواجه شد.' },
      { status: 500 }
    );
  }
}
