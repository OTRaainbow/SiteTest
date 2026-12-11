import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Clock, User } from 'lucide-react';
import { getStorefrontPayload } from '@/lib/storefrontService';
import { getEnterpriseStore } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const [{ config }, store] = await Promise.all([
    getStorefrontPayload(),
    getEnterpriseStore(),
  ]);
  const post = store.blogPosts.find((p) => p.slug === decoded);
  if (!post) return { title: config.brand.browserTitle };

  return {
    title: post.seoTitle || `${post.title} | ${config.brand.siteName}`,
    description: post.seoDescription || post.excerpt,
    openGraph: post.coverImage ? { images: [post.coverImage] } : undefined,
  };
}

export default async function BlogDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const [{ slug }, sp, storefront, store] = await Promise.all([
    params,
    searchParams,
    getStorefrontPayload(),
    getEnterpriseStore(),
  ]);
  const { config } = storefront;

  if (!storefront.dbConnected || !store.dbConnected) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
        <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به مجله {config.brand.siteName}</span>
            </Link>
            <Link href="/" className="text-xs font-semibold text-[var(--accent)]">
              فروشگاه آنلاین
            </Link>
          </div>
        </header>
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 flex items-center justify-center">
          <div className="w-full max-w-lg rounded-2xl border border-red-600/30 bg-[var(--surface)] p-6 sm:p-8 text-center space-y-3">
            <h1 className="text-base sm:text-lg font-extrabold text-red-700 dark:text-red-300">
              خطا در اتصال به پایگاه داده
            </h1>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {storefront.dbError ||
                store.dbError ||
                'امکان دریافت اطلاعات مقاله از پایگاه داده در حال حاضر وجود ندارد.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <Link
                href="/"
                className="min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center"
              >
                بازگشت به صفحه اصلی
              </Link>
              <Link
                href="/admin"
                className="min-h-[40px] px-4 rounded-lg border border-[var(--hairline)] text-xs font-semibold inline-flex items-center"
              >
                بررسی اتصال در پنل
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const decoded = decodeURIComponent(slug);
  const isPreview = sp?.preview === '1';
  const post = store.blogPosts.find((p) => p.slug === decoded);

  if (!post || (!isPreview && post.status !== 'published')) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به مجله {config.brand.siteName}</span>
          </Link>
          <Link href="/" className="text-xs font-semibold text-[var(--accent)]">
            فروشگاه آنلاین
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[var(--accent)]">
            {post.category}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>{post.author}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{post.readMinutes} دقیقه مطالعه</span>
            </span>
            <span>{new Date(post.publishedAt).toLocaleDateString('fa-IR')}</span>
          </div>
        </div>

        {post.coverImage && (
          <div className="aspect-16/9 rounded-2xl overflow-hidden bg-[var(--pedestal)] border border-[var(--hairline)]">
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <article className="bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl p-6 sm:p-8 text-sm leading-8 whitespace-pre-line">
          {post.content}
        </article>

        {post.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] pt-2">
            <span>برچسب‌ها:</span>
            {post.tags.map((t, i) => (
              <span key={i} className="font-medium text-[var(--ink)]">
                #{t}
              </span>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
