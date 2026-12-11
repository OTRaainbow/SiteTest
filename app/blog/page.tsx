import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock, User } from 'lucide-react';
import { getStorefrontPayload } from '@/lib/storefrontService';
import { getEnterpriseStore } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getStorefrontPayload();
  return {
    title: `مجله و راهنمای تخصصی رنگ | ${config.brand.siteName}`,
    description: 'مقالات فنی انتخاب رنگ، اجرا، محاسبه متراژ و پوشش‌های حفاظتی.',
  };
}

export default async function BlogIndexPage() {
  const [storefront, store] = await Promise.all([
    getStorefrontPayload(),
    getEnterpriseStore(),
  ]);
  const { config } = storefront;
  const posts = store.blogPosts.filter((p) => p.status === 'published');

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به فروشگاه {config.brand.siteName}</span>
          </Link>
          <div className="text-xs font-bold text-[var(--accent)]">مجله و مقالات فنی</div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-2 border-b border-[var(--hairline)] pb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            راهنمای انتخاب و اجرای تخصصی رنگ
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            مقالات کاربردی {config.brand.siteName} برای معماران، پیمانکاران و خریداران خانگی.
          </p>
        </div>

        {!storefront.dbConnected || !store.dbConnected ? (
          <div className="bg-[var(--surface)] border border-red-500/30 rounded-2xl p-8 text-center space-y-3">
            <h2 className="text-base font-bold text-red-600 dark:text-red-400">
              خطای اتصال به پایگاه داده
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
              {store.dbError || storefront.dbError || 'ارتباط با پایگاه داده برقرار نیست.'}
            </p>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm font-bold">هنوز مقاله‌ای در پایگاه داده منتشر نشده است.</p>
            <Link
              href="/admin"
              className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold"
            >
              انتشار مقاله در پنل مدیریت
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl overflow-hidden flex flex-col hover:border-[var(--ink-muted)] transition-colors"
              >
                {post.coverImage && (
                  <div className="aspect-16/10 bg-[var(--pedestal)] overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[var(--accent)]">
                      {post.category}
                    </div>
                    <h2 className="text-base font-extrabold leading-snug group-hover:text-[var(--accent)] transition-colors">
                      {post.title}
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[var(--hairline)] flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>{post.author}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{post.readMinutes} دقیقه</span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
