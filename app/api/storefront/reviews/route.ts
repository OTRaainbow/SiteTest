import { NextResponse } from 'next/server';
import { getEnterpriseStore, submitProductReview } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productIdParam = searchParams.get('productId');
    const store = await getEnterpriseStore();

    let reviews = store.reviews.filter((r) => r.status === 'approved');
    if (productIdParam) {
      const pid = Number(productIdParam);
      if (Number.isFinite(pid) && pid > 0) {
        reviews = reviews.filter((r) => r.productId === pid);
      }
    }

    return NextResponse.json({ reviews }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'دریافت نظرات محصول ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      productId?: number;
      productTitle?: string;
      authorName?: string;
      rating?: number;
      comment?: string;
      kind?: 'review' | 'question';
    } | null;

    if (!body || !body.productId || !body.comment || !String(body.comment).trim()) {
      return NextResponse.json(
        { error: 'لطفاً متن دیدگاه یا پرسش خود را وارد کنید.' },
        { status: 400 }
      );
    }

    const review = await submitProductReview({
      productId: Number(body.productId),
      productTitle: String(body.productTitle || 'محصول مولینو'),
      authorName: String(body.authorName || 'کاربر فروشگاه'),
      rating: Number(body.rating || 5),
      comment: String(body.comment),
      kind: body.kind === 'question' ? 'question' : 'review',
    });

    return NextResponse.json({ ok: true, review }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'ثبت نظر با خطای داخلی مواجه شد.' },
      { status: 500 }
    );
  }
}
