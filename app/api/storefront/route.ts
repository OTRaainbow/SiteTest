import { NextResponse } from 'next/server';
import { getStorefrontPayload } from '@/lib/storefrontService';
import { getEnterpriseStore, recordTrafficHit } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

function isCurrentlyPublished(status: string, scheduledAt?: string): boolean {
  if (status === 'published') return true;
  if (status === 'scheduled' && scheduledAt) {
    return new Date(scheduledAt).getTime() <= Date.now();
  }
  return false;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const shouldTrack = searchParams.get('track') === '1';

    if (shouldTrack) {
      await recordTrafficHit({
        visitsDelta: 1,
        uniqueDelta: 1,
        pageViewsDelta: 1,
      });
    }

    const [payload, enterprise] = await Promise.all([
      getStorefrontPayload(),
      getEnterpriseStore(),
    ]);

    const publishedPages = enterprise.pages
      .filter((p) => isCurrentlyPublished(p.status, p.scheduledAt))
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        pageType: p.pageType,
        excerpt: p.excerpt,
      }));

    const publishedPosts = enterprise.blogPosts
      .filter((b) => isCurrentlyPublished(b.status, b.scheduledAt))
      .map((b) => ({
        id: b.id,
        slug: b.slug,
        title: b.title,
        category: b.category,
        excerpt: b.excerpt,
        coverImage: b.coverImage,
        readMinutes: b.readMinutes,
        publishedAt: b.publishedAt,
      }));

    const approvedReviews = enterprise.reviews.filter((r) => r.status === 'approved');
    const publishedFaqs = enterprise.faqs.filter((f) => f.isPublished);
    const today = new Date().toISOString().slice(0, 10);
    const activeDiscounts = enterprise.discounts
      .filter((d) => d.isActive && d.endDate >= today && d.usedCount < d.maxUses)
      .map((d) => ({
        code: d.code,
        title: d.title,
        type: d.type,
        value: d.value,
        minPurchase: d.minPurchase,
        endDate: d.endDate,
      }));

    return NextResponse.json(
      {
        ...payload,
        pages: publishedPages,
        blogPosts: publishedPosts,
        faqs: publishedFaqs,
        reviews: approvedReviews,
        activeDiscounts,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'بارگذاری اطلاعات فروشگاه با خطا مواجه شد.' },
      { status: 500 }
    );
  }
}
