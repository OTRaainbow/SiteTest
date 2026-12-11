import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteBlogPost,
  deleteCmsPage,
  deleteFaq,
  getEnterpriseStore,
  recordAuditLog,
  upsertBlogPost,
  upsertCmsPage,
  upsertFaq,
} from '@/lib/enterpriseService';
import { saveSiteConfig } from '@/lib/storefrontService';
import type { SiteConfig } from '@/types/cms';
import type { BlogPostRecord, CmsPageRecord, FaqRecord } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, ['content', 'seo']);
  if (!auth.ok) return auth.response;

  const store = await getEnterpriseStore();
  return NextResponse.json(
    {
      pages: store.pages,
      blogPosts: store.blogPosts,
      faqs: store.faqs,
      revisions: store.revisions,
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, ['content', 'seo']);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      entity?: 'page' | 'blog' | 'faq' | 'restore-revision';
      data?: Record<string, unknown>;
      revisionId?: number;
    } | null;

    if (!body || !body.entity) {
      return NextResponse.json({ error: 'نوع محتوا مشخص نشده است.' }, { status: 400 });
    }

    if (body.entity === 'page') {
      const page = await upsertCmsPage(
        (body.data || {}) as Partial<CmsPageRecord>,
        auth.session.username
      );
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'UPSERT_CMS_PAGE',
        resourceType: 'cms_pages',
        resourceId: page.slug,
        summary: `ذخیره برگه «${page.title}» (${page.status})`,
        ipAddress: auth.ip,
      });
      try {
        revalidatePath(`/pages/${page.slug}`);
        revalidatePath('/sitemap.xml');
      } catch {
        // ignore
      }
      return NextResponse.json({ ok: true, page }, { status: 200 });
    }

    if (body.entity === 'blog') {
      const post = await upsertBlogPost(
        (body.data || {}) as Partial<BlogPostRecord>,
        auth.session.username
      );
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'UPSERT_BLOG_POST',
        resourceType: 'blog_posts',
        resourceId: post.slug,
        summary: `ذخیره مقاله «${post.title}» (${post.status})`,
        ipAddress: auth.ip,
      });
      try {
        revalidatePath('/blog');
        revalidatePath(`/blog/${post.slug}`);
        revalidatePath('/sitemap.xml');
      } catch {
        // ignore
      }
      return NextResponse.json({ ok: true, post }, { status: 200 });
    }

    if (body.entity === 'faq') {
      const faq = await upsertFaq((body.data || {}) as Partial<FaqRecord>);
      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'UPSERT_FAQ',
        resourceType: 'faqs',
        resourceId: String(faq.id),
        summary: `ذخیره پرسش متداول: ${faq.question}`,
        ipAddress: auth.ip,
      });
      try {
        revalidatePath('/pages/faq');
      } catch {
        // ignore
      }
      return NextResponse.json({ ok: true, faq }, { status: 200 });
    }

    if (body.entity === 'restore-revision' && body.revisionId) {
      const store = await getEnterpriseStore();
      const rev = store.revisions.find((r) => r.id === Number(body.revisionId));
      if (!rev || !rev.snapshot) {
        return NextResponse.json({ error: 'نسخه تاریخچه یافت نشد.' }, { status: 404 });
      }
      if (rev.entityType === 'site_config') {
        await saveSiteConfig(rev.snapshot as SiteConfig);
      } else if (rev.entityType === 'page') {
        await upsertCmsPage(rev.snapshot as Partial<CmsPageRecord>, auth.session.username);
      } else if (rev.entityType === 'blog_post') {
        await upsertBlogPost(rev.snapshot as Partial<BlogPostRecord>, auth.session.username);
      }

      await recordAuditLog({
        actorName: auth.session.username,
        actorRole: auth.session.role,
        action: 'RESTORE_REVISION',
        resourceType: rev.entityType,
        resourceId: rev.entityId,
        summary: `بازگردانی نسخه قبلی «${rev.title}»`,
        ipAddress: auth.ip,
      });
      try {
        revalidatePath('/', 'layout');
      } catch {
        // ignore
      }
      return NextResponse.json({ ok: true, revision: rev }, { status: 200 });
    }

    return NextResponse.json({ error: 'عملیات نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره محتوا با خطای داخلی مواجه شد.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'content');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const entity = searchParams.get('entity');
    const id = Number(searchParams.get('id'));
    if (!entity || !Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'پارامتر حذف نامعتبر است.' }, { status: 400 });
    }

    if (entity === 'page') await deleteCmsPage(id);
    else if (entity === 'blog') await deleteBlogPost(id);
    else if (entity === 'faq') await deleteFaq(id);
    else return NextResponse.json({ error: 'نوع محتوا نامعتبر است.' }, { status: 400 });

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: `DELETE_${entity.toUpperCase()}`,
      resourceType: entity,
      resourceId: String(id),
      summary: `حذف ${entity} با شناسه #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف محتوا ناموفق بود.' },
      { status: 500 }
    );
  }
}
