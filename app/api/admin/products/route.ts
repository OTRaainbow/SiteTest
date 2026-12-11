import { NextResponse } from 'next/server';
import { extractBearerToken, verifyAdminSessionToken } from '@/lib/adminAuth';
import { removeProduct, upsertProduct } from '@/lib/storefrontService';
import { validateProductPayload } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!(await verifyAdminSessionToken(token))) {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const validated = validateProductPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const result = await upsertProduct(validated.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در ذخیره محصول.' },
        { status: 500 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در ثبت یا ویرایش محصول.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!(await verifyAdminSessionToken(token))) {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز. لطفاً وارد پنل مدیریت شوید.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get('id');
    const productId = Math.round(Number(idParam));

    if (!Number.isFinite(productId) || productId <= 0) {
      return NextResponse.json(
        { error: 'شناسه محصول نامعتبر است.' },
        { status: 400 }
      );
    }

    const result = await removeProduct(productId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'خطا در حذف محصول.' },
        { status: 500 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در حذف محصول.' },
      { status: 500 }
    );
  }
}
