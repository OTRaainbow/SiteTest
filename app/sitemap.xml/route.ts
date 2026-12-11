import { NextResponse } from 'next/server';
import { getStorefrontPayload } from '@/lib/storefrontService';
import { getEnterpriseStore } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const [storefront, enterprise] = await Promise.all([
    getStorefrontPayload(),
    getEnterpriseStore(),
  ]);

  const baseUrl = (storefront.config.seo?.siteUrl || 'https://molino-paint.ir').replace(/\/+$/, '');
  const nowIso = new Date().toISOString();

  const urls: { loc: string; lastmod: string; priority: string }[] = [
    { loc: `${baseUrl}/`, lastmod: nowIso, priority: '1.0' },
    { loc: `${baseUrl}/blog`, lastmod: nowIso, priority: '0.8' },
  ];

  if (storefront.config.seo?.sitemapIncludePages !== false) {
    for (const page of enterprise.pages) {
      if (page.status === 'published' && !page.noIndex) {
        urls.push({
          loc: `${baseUrl}/pages/${encodeURIComponent(page.slug)}`,
          lastmod: page.updatedAt || nowIso,
          priority: '0.7',
        });
      }
    }
  }

  if (storefront.config.seo?.sitemapIncludeBlog !== false) {
    for (const post of enterprise.blogPosts) {
      if (post.status === 'published') {
        urls.push({
          loc: `${baseUrl}/blog/${encodeURIComponent(post.slug)}`,
          lastmod: post.updatedAt || post.publishedAt || nowIso,
          priority: '0.7',
        });
      }
    }
  }

  if (storefront.config.seo?.sitemapIncludeProducts !== false) {
    for (const prod of storefront.products) {
      if (prod.isActive !== false && !prod.noIndex) {
        urls.push({
          loc: `${baseUrl}/#product-${prod.id}`,
          lastmod: nowIso,
          priority: '0.8',
        });
      }
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
