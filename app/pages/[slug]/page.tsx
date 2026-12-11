import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Phone, MapPin, Mail, HelpCircle } from 'lucide-react';
import { getStorefrontPayload } from '@/lib/storefrontService';
import { getEnterpriseStore } from '@/lib/enterpriseService';
import { ContactSupportFormClient } from '@/components/ContactSupportFormClient';

export const dynamic = 'force-dynamic';

function isVisiblePage(status: string, scheduledAt?: string, isPreview?: boolean): boolean {
  if (isPreview) return true;
  if (status === 'published') return true;
  if (status === 'scheduled' && scheduledAt) {
    return new Date(scheduledAt).getTime() <= Date.now();
  }
  return false;
}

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
  const page = store.pages.find((p) => p.slug === decoded);
  if (!page) return { title: config.brand.browserTitle };

  return {
    title: page.seoTitle || `${page.title} | ${config.brand.siteName}`,
    description: page.seoDescription || page.excerpt || config.brand.metaDescription,
    alternates: page.canonicalUrl ? { canonical: page.canonicalUrl } : undefined,
    robots: page.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function CmsStaticPage({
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

  const decoded = decodeURIComponent(slug);
  const isPreview = sp?.preview === '1';

  if (!storefront.dbConnected || !store.dbConnected) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--surface)] border border-red-500/30 rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-lg font-extrabold text-red-600 dark:text-red-400">
            خطای اتصال به پایگاه داده
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
            {store.dbError || storefront.dbError || 'ارتباط با پایگاه داده برقرار نیست.'}
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    );
  }

  const page = store.pages.find((p) => p.slug === decoded);

  if (!page || !isVisiblePage(page.status, page.scheduledAt, isPreview)) {
    notFound();
  }

  const { config } = storefront;
  const publishedFaqs = store.faqs.filter((f) => f.isPublished);

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col">
      <header className="border-b border-[var(--hairline)] bg-[var(--surface)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به فروشگاه {config.brand.siteName}</span>
          </Link>
          <div className="flex items-center gap-4 text-xs text-[var(--ink-muted)]">
            <Link href="/blog" className="hover:text-[var(--ink)]">
              مجله فنی
            </Link>
            <Link href="/pages/contact-us" className="hover:text-[var(--ink)]">
              تماس با ما
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {isPreview && page.status !== 'published' && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 font-medium">
            حالت پیش‌نمایش زنده: این برگه هنوز در وضعیت «{page.status}» قرار دارد و برای عموم منتشر نشده است.
          </div>
        )}

        <div className="space-y-3 border-b border-[var(--hairline)] pb-6">
          <div className="text-xs font-medium text-[var(--accent)]">
            {config.brand.siteName}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{page.title}</h1>
          {page.excerpt && (
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              {page.excerpt}
            </p>
          )}
        </div>

        <article className="bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl p-6 sm:p-8 text-sm leading-8 text-[var(--ink)] whitespace-pre-line">
          {page.content}
        </article>

        {(page.pageType === 'faq' || page.slug === 'faq') && publishedFaqs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[var(--accent)]" />
              <span>پرسش‌های پرکاربرد مشتریان</span>
            </h2>
            <div className="space-y-2.5">
              {publishedFaqs.map((faq) => (
                <details
                  key={faq.id}
                  className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-4 group"
                >
                  <summary className="text-sm font-bold cursor-pointer list-none flex items-center justify-between gap-3">
                    <span>{faq.question}</span>
                    <span className="text-xs text-[var(--ink-muted)] font-normal">
                      {faq.category}
                    </span>
                  </summary>
                  <p className="mt-3 pt-3 border-t border-[var(--hairline)] text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {(page.pageType === 'contact' || page.slug === 'contact-us') && (
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold">اطلاعات تماس فروشگاه</h3>
              <div className="space-y-3 text-[var(--ink-muted)]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>{config.footer.address}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                    {config.footer.phone}
                  </span>
                </div>
                {config.storeSettings?.contactEmail && (
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span dir="ltr" className="font-mono-tech text-[var(--ink)]">
                      {config.storeSettings.contactEmail}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="md:col-span-7">
              <ContactSupportFormClient />
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
