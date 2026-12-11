import {
  SEED_AUDIT_LOGS,
  SEED_BACKUPS,
  SEED_BACKUP_SCHEDULE,
  SEED_BLOG_POSTS,
  SEED_CRON_JOBS,
  SEED_CUSTOMERS,
  SEED_DISCOUNTS,
  SEED_FAQS,
  SEED_MEDIA_ASSETS,
  SEED_ORDERS,
  SEED_PAGES,
  SEED_REDIRECTS,
  SEED_REVIEWS,
  SEED_REVISIONS,
  SEED_SYSTEM_LOGS,
  SEED_TICKETS,
  SEED_TRAFFIC_STATS,
} from '@/data/seedEnterprise';
import { getSupabaseAdmin, isMissingTableError } from '@/lib/supabaseAdmin';
import {
  getPreviewConfig,
  getPreviewProducts,
  getStorefrontPayload,
  saveSiteConfig,
  seedDefaultStorefront,
  upsertProduct,
} from '@/lib/storefrontService';
import { sanitizeSlug, sanitizeText, validateProductPayload } from '@/lib/validation';
import type {
  AuditLogRecord,
  BackupRecord,
  BackupScheduleConfig,
  BlogPostRecord,
  CmsPageRecord,
  ContentRevisionRecord,
  CronJobRecord,
  CustomerRecord,
  DiscountCodeRecord,
  EnterpriseWorkspacePayload,
  FaqRecord,
  MediaAssetRecord,
  OrderLineItem,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  ProductReviewRecord,
  SeoRedirectRecord,
  SupportTicketRecord,
  SystemLogRecord,
  TrafficStatPoint,
} from '@/types/admin';
import type { Product } from '@/types/cms';

export interface EnterpriseMemoryState {
  orders: OrderRecord[];
  customers: CustomerRecord[];
  pages: CmsPageRecord[];
  blogPosts: BlogPostRecord[];
  faqs: FaqRecord[];
  mediaAssets: MediaAssetRecord[];
  discounts: DiscountCodeRecord[];
  redirects: SeoRedirectRecord[];
  reviews: ProductReviewRecord[];
  tickets: SupportTicketRecord[];
  auditLogs: AuditLogRecord[];
  systemLogs: SystemLogRecord[];
  revisions: ContentRevisionRecord[];
  backups: (BackupRecord & { payload?: unknown })[];
  backupSchedule: BackupScheduleConfig;
  trafficStats: TrafficStatPoint[];
  cronJobs: CronJobRecord[];
  cacheClearedAt?: string;
}

declare global {
  var __molinoEnterpriseState: EnterpriseMemoryState | undefined;
}

function getMemoryState(): EnterpriseMemoryState {
  if (!globalThis.__molinoEnterpriseState) {
    globalThis.__molinoEnterpriseState = {
      orders: structuredClone(SEED_ORDERS),
      customers: structuredClone(SEED_CUSTOMERS),
      pages: structuredClone(SEED_PAGES),
      blogPosts: structuredClone(SEED_BLOG_POSTS),
      faqs: structuredClone(SEED_FAQS),
      mediaAssets: structuredClone(SEED_MEDIA_ASSETS),
      discounts: structuredClone(SEED_DISCOUNTS),
      redirects: structuredClone(SEED_REDIRECTS),
      reviews: structuredClone(SEED_REVIEWS),
      tickets: structuredClone(SEED_TICKETS),
      auditLogs: structuredClone(SEED_AUDIT_LOGS),
      systemLogs: structuredClone(SEED_SYSTEM_LOGS),
      revisions: structuredClone(SEED_REVISIONS),
      backups: structuredClone(SEED_BACKUPS),
      backupSchedule: structuredClone(SEED_BACKUP_SCHEDULE),
      trafficStats: structuredClone(SEED_TRAFFIC_STATS),
      cronJobs: structuredClone(SEED_CRON_JOBS),
    };
  }
  return globalThis.__molinoEnterpriseState;
}

function nextNumericId<T extends { id: number }>(list: T[]): number {
  return list.reduce((m, item) => (item.id > m ? item.id : m), 0) + 1;
}

export async function recordAuditLog(entry: {
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  summary: string;
  ipAddress: string;
}): Promise<void> {
  const mem = getMemoryState();
  const item: AuditLogRecord = {
    id: nextNumericId(mem.auditLogs),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  mem.auditLogs.unshift(item);
  if (mem.auditLogs.length > 250) mem.auditLogs.length = 250;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('audit_logs')
      .insert({
        actor_name: entry.actorName,
        actor_role: entry.actorRole,
        action: entry.action,
        resource_type: entry.resourceType,
        resource_id: entry.resourceId ?? null,
        summary: entry.summary,
        ip_address: entry.ipAddress,
      })
      .then(() => null);
  }
}

export async function recordSystemLog(entry: {
  level: 'info' | 'warn' | 'error';
  source: 'api' | 'auth' | 'db' | 'cron' | 'storefront';
  message: string;
  details?: string;
}): Promise<void> {
  const mem = getMemoryState();
  const item: SystemLogRecord = {
    id: nextNumericId(mem.systemLogs),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  mem.systemLogs.unshift(item);
  if (mem.systemLogs.length > 250) mem.systemLogs.length = 250;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('system_logs')
      .insert({
        level: entry.level,
        source: entry.source,
        message: entry.message,
        details: entry.details ?? null,
      })
      .then(() => null);
  }
}

export async function recordContentRevision(entry: {
  entityType: 'site_config' | 'page' | 'blog_post';
  entityId: string;
  title: string;
  snapshot: unknown;
  actorName: string;
}): Promise<void> {
  const mem = getMemoryState();
  mem.revisions.unshift({
    id: nextNumericId(mem.revisions),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (mem.revisions.length > 80) mem.revisions.length = 80;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('content_revisions')
      .insert({
        entity_type: entry.entityType,
        entity_id: entry.entityId,
        title: entry.title,
        snapshot: entry.snapshot,
        actor_name: entry.actorName,
      })
      .then(() => null);
  }
}

export async function getEnterpriseStore(): Promise<
  EnterpriseMemoryState & { products: Product[] }
> {
  const mem = getMemoryState();
  const storefront = await getStorefrontPayload({ includeInactive: true });
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return { ...mem, products: storefront.products };
  }

  try {
    const [
      ordersRes,
      custRes,
      pagesRes,
      blogRes,
      faqsRes,
      mediaRes,
      discRes,
      redRes,
      revRes,
      tktRes,
      auditRes,
      sysRes,
      revHistRes,
      bkpRes,
      trafRes,
    ] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('customers').select('*').order('id', { ascending: true }),
      supabase.from('cms_pages').select('*').order('id', { ascending: true }),
      supabase.from('blog_posts').select('*').order('published_at', { ascending: false }),
      supabase.from('faqs').select('*').order('sort_order', { ascending: true }),
      supabase.from('media_assets').select('*').order('id', { ascending: false }),
      supabase.from('discounts').select('*').order('id', { ascending: false }),
      supabase.from('seo_redirects').select('*').order('id', { ascending: false }),
      supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
      supabase.from('support_tickets').select('*').order('updated_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(120),
      supabase.from('system_logs').select('*').order('created_at', { ascending: false }).limit(120),
      supabase.from('content_revisions').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('backups').select('id,label,trigger_type,status,size_bytes,tables_included,created_by,error_message,created_at').order('created_at', { ascending: false }),
      supabase.from('traffic_stats').select('*').order('stat_date', { ascending: true }),
    ]);

    if (isMissingTableError(ordersRes.error)) {
      return { ...mem, products: storefront.products };
    }

    const orders: OrderRecord[] =
      Array.isArray(ordersRes.data) && ordersRes.data.length > 0
        ? ordersRes.data.map((r) => ({
            id: Number(r.id),
            orderNumber: String(r.order_number),
            customerId: r.customer_id ? Number(r.customer_id) : undefined,
            customerName: String(r.customer_name),
            customerPhone: String(r.customer_phone),
            customerEmail: r.customer_email ? String(r.customer_email) : undefined,
            shippingAddress: String(r.shipping_address),
            postalCode: r.postal_code ? String(r.postal_code) : undefined,
            status: r.status as OrderStatus,
            paymentStatus: r.payment_status as PaymentStatus,
            paymentMethod: String(r.payment_method),
            transactionRef: r.transaction_ref ? String(r.transaction_ref) : undefined,
            trackingNumber: r.tracking_number ? String(r.tracking_number) : undefined,
            shippingMethod: r.shipping_method ? String(r.shipping_method) : undefined,
            items: Array.isArray(r.items) ? (r.items as OrderLineItem[]) : [],
            subtotal: Number(r.subtotal || 0),
            discountAmount: Number(r.discount_amount || 0),
            couponCode: r.coupon_code ? String(r.coupon_code) : undefined,
            taxAmount: Number(r.tax_amount || 0),
            shippingCost: Number(r.shipping_cost || 0),
            total: Number(r.total || 0),
            refundAmount: r.refund_amount ? Number(r.refund_amount) : undefined,
            refundReason: r.refund_reason ? String(r.refund_reason) : undefined,
            internalNotes: r.internal_notes ? String(r.internal_notes) : undefined,
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          }))
        : mem.orders;

    const customers: CustomerRecord[] =
      Array.isArray(custRes.data) && custRes.data.length > 0
        ? custRes.data.map((r) => ({
            id: Number(r.id),
            name: String(r.name),
            phone: String(r.phone),
            email: r.email ? String(r.email) : undefined,
            city: r.city ? String(r.city) : undefined,
            address: r.address ? String(r.address) : undefined,
            group: (r.customer_group as CustomerRecord['group']) || 'regular',
            status: (r.status as CustomerRecord['status']) || 'active',
            totalSpent: Number(r.total_spent || 0),
            ordersCount: Number(r.orders_count || 0),
            internalNotes: r.internal_notes ? String(r.internal_notes) : undefined,
            createdAt: String(r.created_at),
            lastOrderAt: r.last_order_at ? String(r.last_order_at) : undefined,
          }))
        : mem.customers;

    const pages: CmsPageRecord[] =
      Array.isArray(pagesRes.data) && pagesRes.data.length > 0
        ? pagesRes.data.map((r) => ({
            id: Number(r.id),
            slug: String(r.slug),
            title: String(r.title),
            pageType: (r.page_type as CmsPageRecord['pageType']) || 'custom',
            excerpt: String(r.excerpt || ''),
            content: String(r.content || ''),
            status: (r.status as CmsPageRecord['status']) || 'published',
            scheduledAt: r.scheduled_at ? String(r.scheduled_at) : undefined,
            seoTitle: r.seo_title ? String(r.seo_title) : undefined,
            seoDescription: r.seo_description ? String(r.seo_description) : undefined,
            canonicalUrl: r.canonical_url ? String(r.canonical_url) : undefined,
            noIndex: Boolean(r.no_index),
            updatedAt: String(r.updated_at),
            updatedBy: r.updated_by ? String(r.updated_by) : undefined,
          }))
        : mem.pages;

    const blogPosts: BlogPostRecord[] =
      Array.isArray(blogRes.data) && blogRes.data.length > 0
        ? blogRes.data.map((r) => ({
            id: Number(r.id),
            slug: String(r.slug),
            title: String(r.title),
            category: String(r.category || 'عمومی'),
            excerpt: String(r.excerpt || ''),
            content: String(r.content || ''),
            coverImage: r.cover_image ? String(r.cover_image) : undefined,
            author: String(r.author || 'تحریریه مولینو'),
            tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
            status: (r.status as BlogPostRecord['status']) || 'published',
            scheduledAt: r.scheduled_at ? String(r.scheduled_at) : undefined,
            seoTitle: r.seo_title ? String(r.seo_title) : undefined,
            seoDescription: r.seo_description ? String(r.seo_description) : undefined,
            readMinutes: Number(r.read_minutes || 4),
            publishedAt: String(r.published_at),
            updatedAt: String(r.updated_at),
          }))
        : mem.blogPosts;

    const faqs: FaqRecord[] =
      Array.isArray(faqsRes.data) && faqsRes.data.length > 0
        ? faqsRes.data.map((r) => ({
            id: Number(r.id),
            question: String(r.question),
            answer: String(r.answer),
            category: String(r.category || 'عمومی'),
            sortOrder: Number(r.sort_order || 1),
            isPublished: r.is_published !== false,
          }))
        : mem.faqs;

    const mediaAssets: MediaAssetRecord[] =
      Array.isArray(mediaRes.data) && mediaRes.data.length > 0
        ? mediaRes.data.map((r) => ({
            id: Number(r.id),
            name: String(r.name),
            folder: (r.folder as MediaAssetRecord['folder']) || 'general',
            url: String(r.url),
            altText: String(r.alt_text || ''),
            mimeType: String(r.mime_type || 'image/jpeg'),
            sizeBytes: Number(r.size_bytes || 0),
            width: r.width ? Number(r.width) : undefined,
            height: r.height ? Number(r.height) : undefined,
            createdAt: String(r.created_at),
          }))
        : mem.mediaAssets;

    const discounts: DiscountCodeRecord[] =
      Array.isArray(discRes.data) && discRes.data.length > 0
        ? discRes.data.map((r) => ({
            id: Number(r.id),
            code: String(r.code),
            title: String(r.title),
            type: (r.discount_type as DiscountCodeRecord['type']) || 'percent',
            value: Number(r.value || 0),
            minPurchase: Number(r.min_purchase || 0),
            maxUses: Number(r.max_uses || 100),
            usedCount: Number(r.used_count || 0),
            startDate: String(r.start_date),
            endDate: String(r.end_date),
            appliesToCategory: r.applies_to_category ? String(r.applies_to_category) : 'all',
            appliesToProductIds: Array.isArray(r.applies_to_product_ids)
              ? (r.applies_to_product_ids as number[])
              : [],
            isActive: r.is_active !== false,
            createdAt: String(r.created_at),
          }))
        : mem.discounts;

    const redirects: SeoRedirectRecord[] =
      Array.isArray(redRes.data) && redRes.data.length > 0
        ? redRes.data.map((r) => ({
            id: Number(r.id),
            fromPath: String(r.from_path),
            toPath: String(r.to_path),
            statusCode: Number(r.status_code) === 302 ? 302 : 301,
            hits: Number(r.hits || 0),
            isActive: r.is_active !== false,
            createdAt: String(r.created_at),
          }))
        : mem.redirects;

    const reviews: ProductReviewRecord[] =
      Array.isArray(revRes.data) && revRes.data.length > 0
        ? revRes.data.map((r) => ({
            id: Number(r.id),
            productId: Number(r.product_id),
            productTitle: String(r.product_title || ''),
            authorName: String(r.author_name),
            rating: Number(r.rating || 5),
            comment: String(r.comment),
            adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
            status: (r.status as ProductReviewRecord['status']) || 'pending',
            kind: (r.kind as ProductReviewRecord['kind']) || 'review',
            createdAt: String(r.created_at),
          }))
        : mem.reviews;

    const tickets: SupportTicketRecord[] =
      Array.isArray(tktRes.data) && tktRes.data.length > 0
        ? tktRes.data.map((r) => ({
            id: Number(r.id),
            ticketNumber: String(r.ticket_number),
            customerName: String(r.customer_name),
            customerContact: String(r.customer_contact),
            subject: String(r.subject),
            category: String(r.category || 'عمومی'),
            priority: (r.priority as SupportTicketRecord['priority']) || 'normal',
            status: (r.status as SupportTicketRecord['status']) || 'open',
            messages: Array.isArray(r.messages) ? (r.messages as SupportTicketRecord['messages']) : [],
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          }))
        : mem.tickets;

    const auditLogs: AuditLogRecord[] =
      Array.isArray(auditRes.data) && auditRes.data.length > 0
        ? auditRes.data.map((r) => ({
            id: Number(r.id),
            actorName: String(r.actor_name),
            actorRole: String(r.actor_role),
            action: String(r.action),
            resourceType: String(r.resource_type),
            resourceId: r.resource_id ? String(r.resource_id) : undefined,
            summary: String(r.summary),
            ipAddress: String(r.ip_address),
            createdAt: String(r.created_at),
          }))
        : mem.auditLogs;

    const systemLogs: SystemLogRecord[] =
      Array.isArray(sysRes.data) && sysRes.data.length > 0
        ? sysRes.data.map((r) => ({
            id: Number(r.id),
            level: (r.level as SystemLogRecord['level']) || 'info',
            source: (r.source as SystemLogRecord['source']) || 'api',
            message: String(r.message),
            details: r.details ? String(r.details) : undefined,
            createdAt: String(r.created_at),
          }))
        : mem.systemLogs;

    const revisions: ContentRevisionRecord[] =
      Array.isArray(revHistRes.data) && revHistRes.data.length > 0
        ? revHistRes.data.map((r) => ({
            id: Number(r.id),
            entityType: r.entity_type as ContentRevisionRecord['entityType'],
            entityId: String(r.entity_id),
            title: String(r.title),
            snapshot: r.snapshot,
            actorName: String(r.actor_name),
            createdAt: String(r.created_at),
          }))
        : mem.revisions;

    const backups: BackupRecord[] =
      Array.isArray(bkpRes.data) && bkpRes.data.length > 0
        ? bkpRes.data.map((r) => ({
            id: Number(r.id),
            label: String(r.label),
            trigger: (r.trigger_type as BackupRecord['trigger']) || 'manual',
            status: (r.status as BackupRecord['status']) || 'completed',
            sizeBytes: Number(r.size_bytes || 0),
            tablesIncluded: Array.isArray(r.tables_included) ? (r.tables_included as string[]) : [],
            createdBy: String(r.created_by),
            errorMessage: r.error_message ? String(r.error_message) : undefined,
            createdAt: String(r.created_at),
          }))
        : mem.backups;

    const trafficStats: TrafficStatPoint[] =
      Array.isArray(trafRes.data) && trafRes.data.length > 0
        ? trafRes.data.map((r) => ({
            date: String(r.stat_date),
            visits: Number(r.visits || 0),
            uniqueVisitors: Number(r.unique_visitors || 0),
            pageViews: Number(r.page_views || 0),
            ordersCount: Number(r.orders_count || 0),
            revenue: Number(r.revenue || 0),
          }))
        : mem.trafficStats;

    return {
      ...mem,
      orders,
      customers,
      pages,
      blogPosts,
      faqs,
      mediaAssets,
      discounts,
      redirects,
      reviews,
      tickets,
      auditLogs,
      systemLogs,
      revisions,
      backups,
      trafficStats,
      products: storefront.products,
    };
  } catch {
    return { ...mem, products: storefront.products };
  }
}

export async function validateCouponForCart(params: {
  code: string;
  subtotal: number;
  categorySlugs?: string[];
  productIds?: number[];
}): Promise<
  | {
      ok: true;
      discount: DiscountCodeRecord;
      discountAmount: number;
      discountPercent: number;
    }
  | { ok: false; error: string }
> {
  const cleaned = params.code.trim().toUpperCase();
  if (!cleaned) {
    return { ok: false, error: 'لطفاً کد تخفیف را وارد کنید.' };
  }

  const store = await getEnterpriseStore();
  const match = store.discounts.find(
    (d) =>
      d.code.toUpperCase() === cleaned ||
      (cleaned === 'مولینو' && d.code.toUpperCase() === 'MOLINO')
  );

  if (!match || !match.isActive) {
    return { ok: false, error: 'کد تخفیف معتبر یا فعال نیست.' };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (match.startDate && today < match.startDate) {
    return { ok: false, error: 'زمان شروع این کد تخفیف هنوز فرا نرسیده است.' };
  }
  if (match.endDate && today > match.endDate) {
    return { ok: false, error: 'مهلت استفاده از این کد تخفیف به پایان رسیده است.' };
  }
  if (match.maxUses > 0 && match.usedCount >= match.maxUses) {
    return { ok: false, error: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.' };
  }
  if (params.subtotal < match.minPurchase) {
    return {
      ok: false,
      error: `حداقل مبلغ سبد برای این کد ${match.minPurchase.toLocaleString('fa-IR')} تومان است.`,
    };
  }

  if (
    match.appliesToCategory &&
    match.appliesToCategory !== 'all' &&
    Array.isArray(params.categorySlugs) &&
    params.categorySlugs.length > 0 &&
    !params.categorySlugs.includes(match.appliesToCategory)
  ) {
    return {
      ok: false,
      error: 'این کد تخفیف فقط برای گروه تخصصی مشخص‌شده فعال است.',
    };
  }

  const discountAmount =
    match.type === 'percent'
      ? Math.round((params.subtotal * Math.min(100, match.value)) / 100)
      : Math.min(params.subtotal, match.value);

  const discountPercent =
    match.type === 'percent'
      ? match.value
      : params.subtotal > 0
      ? Math.round((discountAmount / params.subtotal) * 100)
      : 0;

  return { ok: true, discount: match, discountAmount, discountPercent };
}

export async function createStorefrontOrder(input: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  postalCode?: string;
  paymentMethod?: string;
  shippingMethod?: string;
  couponCode?: string;
  items: { productId: number; quantity: number; selectedColor?: string }[];
}): Promise<
  | { ok: true; order: OrderRecord }
  | { ok: false; error: string; status: number }
> {
  const name = sanitizeText(input.customerName, 120);
  const phone = sanitizeText(input.customerPhone, 30);
  const address = sanitizeText(input.shippingAddress, 400);
  if (!name || !phone || !address) {
    return {
      ok: false,
      error: 'نام، شماره تماس و نشانی تحویل الزامی است.',
      status: 400,
    };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'سبد خرید خالی است.', status: 400 };
  }

  const storefront = await getStorefrontPayload();
  const config = storefront.config;
  const products = storefront.products;

  const lineItems: OrderLineItem[] = [];
  const categorySlugs: string[] = [];

  for (const reqItem of input.items) {
    const qty = Math.max(1, Math.min(999, Math.round(Number(reqItem.quantity) || 1)));
    const prod = products.find((p) => p.id === Number(reqItem.productId));
    if (!prod || !prod.inStock) continue;
    categorySlugs.push(prod.categorySlug);
    lineItems.push({
      productId: prod.id,
      title: prod.title,
      sku: prod.sku,
      colorName: sanitizeText(reqItem.selectedColor, 80) || prod.colors[0]?.name,
      unitPrice: prod.price,
      quantity: qty,
      totalPrice: prod.price * qty,
    });
  }

  if (lineItems.length === 0) {
    return { ok: false, error: 'کالای موجودی در سبد خرید یافت نشد.', status: 400 };
  }

  const subtotal = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
  let discountAmount = 0;
  let validCoupon: DiscountCodeRecord | undefined;

  if (input.couponCode && input.couponCode.trim()) {
    const couponCheck = await validateCouponForCart({
      code: input.couponCode,
      subtotal,
      categorySlugs,
    });
    if (couponCheck.ok) {
      discountAmount = couponCheck.discountAmount;
      validCoupon = couponCheck.discount;
    }
  }

  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxRate = config.storeSettings?.taxEnabled
    ? config.storeSettings.taxRatePercent
    : 0;
  const taxAmount = Math.round((taxableBase * taxRate) / 100);

  const freeThreshold = config.storeSettings?.freeShippingThreshold ?? 700000;
  const chosenShipping = config.storeSettings?.shippingMethods.find(
    (s) => s.id === input.shippingMethod || s.name === input.shippingMethod
  );
  const baseShippingCost = chosenShipping ? chosenShipping.cost : 65000;
  const shippingCost = subtotal >= freeThreshold ? 0 : baseShippingCost;
  const total = taxableBase + taxAmount + shippingCost;

  const mem = getMemoryState();
  const now = new Date().toISOString();
  const orderId = nextNumericId(mem.orders);
  const orderNumber = `MLN-1405-${orderId}`;
  const isOnlineGateway = Boolean(
    input.paymentMethod && !input.paymentMethod.includes('محل')
  );

  // Upsert customer
  let customer = mem.customers.find((c) => c.phone === phone);
  if (customer) {
    if (customer.status === 'blocked') {
      return {
        ok: false,
        error: 'این حساب کاربری موقتاً مسدود است. با پشتیبانی تماس بگیرید.',
        status: 403,
      };
    }
    customer.totalSpent += total;
    customer.ordersCount += 1;
    customer.lastOrderAt = now;
  } else {
    customer = {
      id: nextNumericId(mem.customers),
      name,
      phone,
      email: sanitizeText(input.customerEmail, 120) || undefined,
      address,
      group: 'regular',
      status: 'active',
      totalSpent: total,
      ordersCount: 1,
      createdAt: now,
      lastOrderAt: now,
    };
    mem.customers.push(customer);
  }

  const newOrder: OrderRecord = {
    id: orderId,
    orderNumber,
    customerId: customer.id,
    customerName: name,
    customerPhone: phone,
    customerEmail: sanitizeText(input.customerEmail, 120) || undefined,
    shippingAddress: address,
    postalCode: sanitizeText(input.postalCode, 20) || undefined,
    status: isOnlineGateway ? 'processing' : 'pending',
    paymentStatus: isOnlineGateway ? 'paid' : 'pending',
    paymentMethod: sanitizeText(input.paymentMethod, 80) || 'پرداخت در محل / کارت‌خوان سیار',
    transactionRef: isOnlineGateway ? `TX-${Date.now().toString().slice(-8)}` : undefined,
    shippingMethod: chosenShipping?.name || 'ارسال استاندارد',
    items: lineItems,
    subtotal,
    discountAmount,
    couponCode: validCoupon?.code,
    taxAmount,
    shippingCost,
    total,
    createdAt: now,
    updatedAt: now,
  };

  mem.orders.unshift(newOrder);

  // Update coupon usage
  if (validCoupon) {
    validCoupon.usedCount += 1;
  }

  // Deduct stock on products
  for (const line of lineItems) {
    const prod = getPreviewProducts().find((p) => p.id === line.productId);
    if (prod) {
      const nextQty = Math.max(0, (prod.stockQty ?? 25) - line.quantity);
      prod.stockQty = nextQty;
      prod.inStock = nextQty > 0;
    }
  }

  // Update today's traffic stats revenue/orders
  const todayKey = now.slice(0, 10);
  const todayStat = mem.trafficStats.find((t) => t.date === todayKey);
  if (todayStat) {
    todayStat.ordersCount += 1;
    todayStat.revenue += total;
  } else {
    mem.trafficStats.push({
      date: todayKey,
      visits: 1,
      uniqueVisitors: 1,
      pageViews: 3,
      ordersCount: 1,
      revenue: total,
    });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data: dbCust } = await supabase
        .from('customers')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();

      let dbCustomerId: number | null = dbCust ? Number(dbCust.id) : null;
      if (dbCust) {
        await supabase
          .from('customers')
          .update({
            total_spent: Number(dbCust.total_spent || 0) + total,
            orders_count: Number(dbCust.orders_count || 0) + 1,
            last_order_at: now,
          })
          .eq('id', dbCust.id);
      } else {
        const { data: insCust } = await supabase
          .from('customers')
          .insert({
            name,
            phone,
            email: customer.email ?? null,
            address,
            customer_group: 'regular',
            status: 'active',
            total_spent: total,
            orders_count: 1,
            last_order_at: now,
          })
          .select('id')
          .maybeSingle();
        if (insCust?.id) dbCustomerId = Number(insCust.id);
      }

      const { data: dbOrder, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_id: dbCustomerId,
          customer_name: name,
          customer_phone: phone,
          customer_email: newOrder.customerEmail ?? null,
          shipping_address: address,
          postal_code: newOrder.postalCode ?? null,
          status: newOrder.status,
          payment_status: newOrder.paymentStatus,
          payment_method: newOrder.paymentMethod,
          transaction_ref: newOrder.transactionRef ?? null,
          shipping_method: newOrder.shippingMethod ?? null,
          items: newOrder.items,
          subtotal,
          discount_amount: discountAmount,
          coupon_code: newOrder.couponCode ?? null,
          tax_amount: taxAmount,
          shipping_cost: shippingCost,
          total,
        })
        .select('*')
        .maybeSingle();

      if (!orderErr && dbOrder) {
        newOrder.id = Number(dbOrder.id);
      }

      if (validCoupon) {
        await supabase
          .from('discounts')
          .update({ used_count: validCoupon.usedCount })
          .eq('code', validCoupon.code);
      }

      for (const line of lineItems) {
        const p = products.find((item) => item.id === line.productId);
        if (p) {
          const nextQty = Math.max(0, (p.stockQty ?? 25) - line.quantity);
          await supabase
            .from('products')
            .update({ stock_qty: nextQty, in_stock: nextQty > 0 })
            .eq('id', p.id);
        }
      }
    } catch {
      // keep in-memory order
    }
  }

  await recordSystemLog({
    level: 'info',
    source: 'storefront',
    message: `سفارش جدید #${orderNumber} به مبلغ ${total.toLocaleString('fa-IR')} تومان ثبت شد.`,
  });

  return { ok: true, order: newOrder };
}

export async function updateOrderRecord(input: {
  id: number;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  trackingNumber?: string;
  internalNotes?: string;
  refundAmount?: number;
  refundReason?: string;
}): Promise<OrderRecord | null> {
  const mem = getMemoryState();
  const now = new Date().toISOString();
  const idx = mem.orders.findIndex((o) => o.id === input.id);
  const existing = idx >= 0 ? mem.orders[idx] : undefined;

  const updatedFields = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
    ...(input.trackingNumber !== undefined
      ? { trackingNumber: sanitizeText(input.trackingNumber, 80) }
      : {}),
    ...(input.internalNotes !== undefined
      ? { internalNotes: sanitizeText(input.internalNotes, 1000) }
      : {}),
    ...(input.refundAmount !== undefined
      ? { refundAmount: Math.max(0, Math.round(Number(input.refundAmount) || 0)) }
      : {}),
    ...(input.refundReason !== undefined
      ? { refundReason: sanitizeText(input.refundReason, 300) }
      : {}),
    updatedAt: now,
  };

  if (existing) {
    mem.orders[idx] = { ...existing, ...updatedFields };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const dbPatch: Record<string, unknown> = { updated_at: now };
    if (input.status) dbPatch.status = input.status;
    if (input.paymentStatus) dbPatch.payment_status = input.paymentStatus;
    if (input.trackingNumber !== undefined) dbPatch.tracking_number = updatedFields.trackingNumber;
    if (input.internalNotes !== undefined) dbPatch.internal_notes = updatedFields.internalNotes;
    if (input.refundAmount !== undefined) dbPatch.refund_amount = updatedFields.refundAmount;
    if (input.refundReason !== undefined) dbPatch.refund_reason = updatedFields.refundReason;

    await supabase.from('orders').update(dbPatch).eq('id', input.id);
  }

  return idx >= 0 ? mem.orders[idx] : null;
}

export async function upsertCustomerRecord(
  input: Partial<CustomerRecord> & { id?: number }
): Promise<CustomerRecord> {
  const mem = getMemoryState();
  const now = new Date().toISOString();
  const supabase = getSupabaseAdmin();

  if (input.id) {
    const idx = mem.customers.findIndex((c) => c.id === input.id);
    if (idx >= 0) {
      mem.customers[idx] = {
        ...mem.customers[idx],
        name: sanitizeText(input.name, 120) || mem.customers[idx].name,
        phone: sanitizeText(input.phone, 30) || mem.customers[idx].phone,
        email: input.email !== undefined ? sanitizeText(input.email, 120) : mem.customers[idx].email,
        city: input.city !== undefined ? sanitizeText(input.city, 60) : mem.customers[idx].city,
        address: input.address !== undefined ? sanitizeText(input.address, 300) : mem.customers[idx].address,
        group: input.group || mem.customers[idx].group,
        status: input.status || mem.customers[idx].status,
        internalNotes:
          input.internalNotes !== undefined
            ? sanitizeText(input.internalNotes, 1000)
            : mem.customers[idx].internalNotes,
      };
      if (supabase) {
        const c = mem.customers[idx];
        await supabase
          .from('customers')
          .update({
            name: c.name,
            phone: c.phone,
            email: c.email ?? null,
            city: c.city ?? null,
            address: c.address ?? null,
            customer_group: c.group,
            status: c.status,
            internal_notes: c.internalNotes ?? '',
          })
          .eq('id', c.id);
      }
      return mem.customers[idx];
    }
  }

  const created: CustomerRecord = {
    id: nextNumericId(mem.customers),
    name: sanitizeText(input.name, 120) || 'مشتری جدید',
    phone: sanitizeText(input.phone, 30) || '09120000000',
    email: sanitizeText(input.email, 120) || undefined,
    city: sanitizeText(input.city, 60) || 'تهران',
    address: sanitizeText(input.address, 300) || '',
    group: input.group || 'regular',
    status: input.status || 'active',
    totalSpent: 0,
    ordersCount: 0,
    internalNotes: sanitizeText(input.internalNotes, 1000),
    createdAt: now,
  };
  mem.customers.push(created);

  if (supabase) {
    const { data } = await supabase
      .from('customers')
      .insert({
        name: created.name,
        phone: created.phone,
        email: created.email ?? null,
        city: created.city ?? null,
        address: created.address ?? null,
        customer_group: created.group,
        status: created.status,
        internal_notes: created.internalNotes ?? '',
      })
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function upsertCmsPage(
  input: Partial<CmsPageRecord>,
  actorName: string
): Promise<CmsPageRecord> {
  const mem = getMemoryState();
  const now = new Date().toISOString();
  const slug = sanitizeSlug(input.slug || input.title, `page-${Date.now().toString().slice(-4)}`);
  const supabase = getSupabaseAdmin();

  const existingIdx = input.id
    ? mem.pages.findIndex((p) => p.id === input.id)
    : mem.pages.findIndex((p) => p.slug === slug);

  if (existingIdx >= 0) {
    await recordContentRevision({
      entityType: 'page',
      entityId: mem.pages[existingIdx].slug,
      title: mem.pages[existingIdx].title,
      snapshot: structuredClone(mem.pages[existingIdx]),
      actorName,
    });
    mem.pages[existingIdx] = {
      ...mem.pages[existingIdx],
      slug,
      title: sanitizeText(input.title, 180) || mem.pages[existingIdx].title,
      pageType: input.pageType || mem.pages[existingIdx].pageType,
      excerpt: input.excerpt !== undefined ? sanitizeText(input.excerpt, 400) : mem.pages[existingIdx].excerpt,
      content: input.content !== undefined ? sanitizeText(input.content, 12000) : mem.pages[existingIdx].content,
      status: input.status || mem.pages[existingIdx].status,
      scheduledAt: input.scheduledAt,
      seoTitle: sanitizeText(input.seoTitle, 160) || undefined,
      seoDescription: sanitizeText(input.seoDescription, 320) || undefined,
      canonicalUrl: sanitizeText(input.canonicalUrl, 240) || undefined,
      noIndex: Boolean(input.noIndex),
      updatedAt: now,
      updatedBy: actorName,
    };
    const p = mem.pages[existingIdx];
    if (supabase) {
      await supabase
        .from('cms_pages')
        .upsert(
          {
            slug: p.slug,
            title: p.title,
            page_type: p.pageType,
            excerpt: p.excerpt,
            content: p.content,
            status: p.status,
            scheduled_at: p.scheduledAt ?? null,
            seo_title: p.seoTitle ?? null,
            seo_description: p.seoDescription ?? null,
            canonical_url: p.canonicalUrl ?? null,
            no_index: Boolean(p.noIndex),
            updated_at: now,
            updated_by: actorName,
          },
          { onConflict: 'slug' }
        );
    }
    return p;
  }

  const created: CmsPageRecord = {
    id: nextNumericId(mem.pages),
    slug,
    title: sanitizeText(input.title, 180) || 'صفحه جدید',
    pageType: input.pageType || 'custom',
    excerpt: sanitizeText(input.excerpt, 400),
    content: sanitizeText(input.content, 12000),
    status: input.status || 'published',
    scheduledAt: input.scheduledAt,
    seoTitle: sanitizeText(input.seoTitle, 160) || undefined,
    seoDescription: sanitizeText(input.seoDescription, 320) || undefined,
    canonicalUrl: sanitizeText(input.canonicalUrl, 240) || undefined,
    noIndex: Boolean(input.noIndex),
    updatedAt: now,
    updatedBy: actorName,
  };
  mem.pages.push(created);

  if (supabase) {
    const { data } = await supabase
      .from('cms_pages')
      .upsert(
        {
          slug: created.slug,
          title: created.title,
          page_type: created.pageType,
          excerpt: created.excerpt,
          content: created.content,
          status: created.status,
          scheduled_at: created.scheduledAt ?? null,
          seo_title: created.seoTitle ?? null,
          seo_description: created.seoDescription ?? null,
          canonical_url: created.canonicalUrl ?? null,
          no_index: Boolean(created.noIndex),
          updated_at: now,
          updated_by: actorName,
        },
        { onConflict: 'slug' }
      )
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteCmsPage(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.pages = mem.pages.filter((p) => p.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from('cms_pages').delete().eq('id', id);
  }
}

export async function upsertBlogPost(
  input: Partial<BlogPostRecord>,
  actorName: string
): Promise<BlogPostRecord> {
  const mem = getMemoryState();
  const now = new Date().toISOString();
  const slug = sanitizeSlug(input.slug || input.title, `post-${Date.now().toString().slice(-4)}`);
  const supabase = getSupabaseAdmin();
  const existingIdx = input.id
    ? mem.blogPosts.findIndex((b) => b.id === input.id)
    : mem.blogPosts.findIndex((b) => b.slug === slug);

  if (existingIdx >= 0) {
    await recordContentRevision({
      entityType: 'blog_post',
      entityId: mem.blogPosts[existingIdx].slug,
      title: mem.blogPosts[existingIdx].title,
      snapshot: structuredClone(mem.blogPosts[existingIdx]),
      actorName,
    });
    mem.blogPosts[existingIdx] = {
      ...mem.blogPosts[existingIdx],
      slug,
      title: sanitizeText(input.title, 180) || mem.blogPosts[existingIdx].title,
      category: sanitizeText(input.category, 60) || mem.blogPosts[existingIdx].category,
      excerpt: sanitizeText(input.excerpt, 400),
      content: sanitizeText(input.content, 15000),
      coverImage: sanitizeText(input.coverImage, 1_800_000) || mem.blogPosts[existingIdx].coverImage,
      author: sanitizeText(input.author, 80) || actorName,
      tags: Array.isArray(input.tags) ? input.tags.map((t) => sanitizeText(t, 40)).filter(Boolean) : mem.blogPosts[existingIdx].tags,
      status: input.status || mem.blogPosts[existingIdx].status,
      scheduledAt: input.scheduledAt,
      seoTitle: sanitizeText(input.seoTitle, 160) || undefined,
      seoDescription: sanitizeText(input.seoDescription, 320) || undefined,
      readMinutes: Math.max(1, Math.round(Number(input.readMinutes || 4))),
      updatedAt: now,
    };
    const b = mem.blogPosts[existingIdx];
    if (supabase) {
      await supabase
        .from('blog_posts')
        .upsert(
          {
            slug: b.slug,
            title: b.title,
            category: b.category,
            excerpt: b.excerpt,
            content: b.content,
            cover_image: b.coverImage ?? null,
            author: b.author,
            tags: b.tags,
            status: b.status,
            scheduled_at: b.scheduledAt ?? null,
            seo_title: b.seoTitle ?? null,
            seo_description: b.seoDescription ?? null,
            read_minutes: b.readMinutes,
            published_at: b.publishedAt,
            updated_at: now,
          },
          { onConflict: 'slug' }
        );
    }
    return b;
  }

  const created: BlogPostRecord = {
    id: nextNumericId(mem.blogPosts),
    slug,
    title: sanitizeText(input.title, 180) || 'مقاله جدید',
    category: sanitizeText(input.category, 60) || 'معماری',
    excerpt: sanitizeText(input.excerpt, 400),
    content: sanitizeText(input.content, 15000),
    coverImage: sanitizeText(input.coverImage, 1_800_000) || undefined,
    author: sanitizeText(input.author, 80) || actorName,
    tags: Array.isArray(input.tags) ? input.tags.map((t) => sanitizeText(t, 40)).filter(Boolean) : [],
    status: input.status || 'published',
    scheduledAt: input.scheduledAt,
    seoTitle: sanitizeText(input.seoTitle, 160) || undefined,
    seoDescription: sanitizeText(input.seoDescription, 320) || undefined,
    readMinutes: Math.max(1, Math.round(Number(input.readMinutes || 4))),
    publishedAt: now,
    updatedAt: now,
  };
  mem.blogPosts.unshift(created);
  if (supabase) {
    const { data } = await supabase
      .from('blog_posts')
      .upsert(
        {
          slug: created.slug,
          title: created.title,
          category: created.category,
          excerpt: created.excerpt,
          content: created.content,
          cover_image: created.coverImage ?? null,
          author: created.author,
          tags: created.tags,
          status: created.status,
          scheduled_at: created.scheduledAt ?? null,
          seo_title: created.seoTitle ?? null,
          seo_description: created.seoDescription ?? null,
          read_minutes: created.readMinutes,
          published_at: now,
          updated_at: now,
        },
        { onConflict: 'slug' }
      )
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteBlogPost(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.blogPosts = mem.blogPosts.filter((b) => b.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from('blog_posts').delete().eq('id', id);
  }
}

export async function upsertFaq(input: Partial<FaqRecord>): Promise<FaqRecord> {
  const mem = getMemoryState();
  const supabase = getSupabaseAdmin();
  if (input.id) {
    const idx = mem.faqs.findIndex((f) => f.id === input.id);
    if (idx >= 0) {
      mem.faqs[idx] = {
        ...mem.faqs[idx],
        question: sanitizeText(input.question, 300) || mem.faqs[idx].question,
        answer: sanitizeText(input.answer, 2000) || mem.faqs[idx].answer,
        category: sanitizeText(input.category, 60) || mem.faqs[idx].category,
        sortOrder: Number(input.sortOrder ?? mem.faqs[idx].sortOrder),
        isPublished: input.isPublished !== false,
      };
      if (supabase) {
        const f = mem.faqs[idx];
        await supabase
          .from('faqs')
          .update({
            question: f.question,
            answer: f.answer,
            category: f.category,
            sort_order: f.sortOrder,
            is_published: f.isPublished,
          })
          .eq('id', f.id);
      }
      return mem.faqs[idx];
    }
  }
  const created: FaqRecord = {
    id: nextNumericId(mem.faqs),
    question: sanitizeText(input.question, 300) || 'سوال جدید',
    answer: sanitizeText(input.answer, 2000) || '',
    category: sanitizeText(input.category, 60) || 'عمومی',
    sortOrder: Number(input.sortOrder ?? mem.faqs.length + 1),
    isPublished: input.isPublished !== false,
  };
  mem.faqs.push(created);
  if (supabase) {
    const { data } = await supabase
      .from('faqs')
      .insert({
        question: created.question,
        answer: created.answer,
        category: created.category,
        sort_order: created.sortOrder,
        is_published: created.isPublished,
      })
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteFaq(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.faqs = mem.faqs.filter((f) => f.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) await supabase.from('faqs').delete().eq('id', id);
}

export async function upsertMediaAsset(
  input: Partial<MediaAssetRecord>
): Promise<MediaAssetRecord> {
  const mem = getMemoryState();
  const supabase = getSupabaseAdmin();
  if (input.id) {
    const idx = mem.mediaAssets.findIndex((m) => m.id === input.id);
    if (idx >= 0) {
      mem.mediaAssets[idx] = {
        ...mem.mediaAssets[idx],
        name: sanitizeText(input.name, 140) || mem.mediaAssets[idx].name,
        folder: input.folder || mem.mediaAssets[idx].folder,
        altText: input.altText !== undefined ? sanitizeText(input.altText, 240) : mem.mediaAssets[idx].altText,
      };
      const m = mem.mediaAssets[idx];
      if (supabase) {
        await supabase
          .from('media_assets')
          .update({ name: m.name, folder: m.folder, alt_text: m.altText })
          .eq('id', m.id);
      }
      return m;
    }
  }
  const created: MediaAssetRecord = {
    id: nextNumericId(mem.mediaAssets),
    name: sanitizeText(input.name, 140) || `asset-${Date.now().toString().slice(-4)}.jpg`,
    folder: input.folder || 'general',
    url: sanitizeText(input.url, 1_800_000),
    altText: sanitizeText(input.altText, 240),
    mimeType: sanitizeText(input.mimeType, 60) || 'image/jpeg',
    sizeBytes: Math.max(0, Math.round(Number(input.sizeBytes || 0))),
    width: input.width ? Number(input.width) : undefined,
    height: input.height ? Number(input.height) : undefined,
    createdAt: new Date().toISOString(),
  };
  mem.mediaAssets.unshift(created);
  if (supabase) {
    const { data } = await supabase
      .from('media_assets')
      .insert({
        name: created.name,
        folder: created.folder,
        url: created.url,
        alt_text: created.altText,
        mime_type: created.mimeType,
        size_bytes: created.sizeBytes,
        width: created.width ?? null,
        height: created.height ?? null,
      })
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteMediaAsset(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.mediaAssets = mem.mediaAssets.filter((m) => m.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) await supabase.from('media_assets').delete().eq('id', id);
}

export async function upsertDiscountCode(
  input: Partial<DiscountCodeRecord>
): Promise<DiscountCodeRecord> {
  const mem = getMemoryState();
  const code = sanitizeText(input.code, 40).toUpperCase() || `CODE${Date.now().toString().slice(-4)}`;
  const supabase = getSupabaseAdmin();
  if (input.id) {
    const idx = mem.discounts.findIndex((d) => d.id === input.id);
    if (idx >= 0) {
      mem.discounts[idx] = {
        ...mem.discounts[idx],
        code,
        title: sanitizeText(input.title, 140) || mem.discounts[idx].title,
        type: input.type || mem.discounts[idx].type,
        value: Math.max(0, Math.round(Number(input.value ?? mem.discounts[idx].value))),
        minPurchase: Math.max(0, Math.round(Number(input.minPurchase ?? 0))),
        maxUses: Math.max(0, Math.round(Number(input.maxUses ?? 100))),
        startDate: sanitizeText(input.startDate, 20) || mem.discounts[idx].startDate,
        endDate: sanitizeText(input.endDate, 20) || mem.discounts[idx].endDate,
        appliesToCategory: sanitizeText(input.appliesToCategory, 80) || 'all',
        isActive: input.isActive !== false,
      };
      const d = mem.discounts[idx];
      if (supabase) {
        await supabase
          .from('discounts')
          .update({
            code: d.code,
            title: d.title,
            discount_type: d.type,
            value: d.value,
            min_purchase: d.minPurchase,
            max_uses: d.maxUses,
            start_date: d.startDate,
            end_date: d.endDate,
            applies_to_category: d.appliesToCategory ?? 'all',
            is_active: d.isActive,
          })
          .eq('id', d.id);
      }
      return d;
    }
  }
  const created: DiscountCodeRecord = {
    id: nextNumericId(mem.discounts),
    code,
    title: sanitizeText(input.title, 140) || 'کد تخفیف جدید',
    type: input.type || 'percent',
    value: Math.max(0, Math.round(Number(input.value ?? 10))),
    minPurchase: Math.max(0, Math.round(Number(input.minPurchase ?? 0))),
    maxUses: Math.max(0, Math.round(Number(input.maxUses ?? 100))),
    usedCount: 0,
    startDate: sanitizeText(input.startDate, 20) || new Date().toISOString().slice(0, 10),
    endDate: sanitizeText(input.endDate, 20) || new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
    appliesToCategory: sanitizeText(input.appliesToCategory, 80) || 'all',
    isActive: input.isActive !== false,
    createdAt: new Date().toISOString(),
  };
  mem.discounts.unshift(created);
  if (supabase) {
    const { data } = await supabase
      .from('discounts')
      .upsert(
        {
          code: created.code,
          title: created.title,
          discount_type: created.type,
          value: created.value,
          min_purchase: created.minPurchase,
          max_uses: created.maxUses,
          used_count: 0,
          start_date: created.startDate,
          end_date: created.endDate,
          applies_to_category: created.appliesToCategory ?? 'all',
          is_active: created.isActive,
        },
        { onConflict: 'code' }
      )
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteDiscountCode(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.discounts = mem.discounts.filter((d) => d.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) await supabase.from('discounts').delete().eq('id', id);
}

export async function upsertRedirectRule(
  input: Partial<SeoRedirectRecord>
): Promise<SeoRedirectRecord> {
  const mem = getMemoryState();
  const fromPath = sanitizeText(input.fromPath, 200).startsWith('/')
    ? sanitizeText(input.fromPath, 200)
    : `/${sanitizeText(input.fromPath, 199)}`;
  const toPath = sanitizeText(input.toPath, 240) || '/';
  const supabase = getSupabaseAdmin();

  if (input.id) {
    const idx = mem.redirects.findIndex((r) => r.id === input.id);
    if (idx >= 0) {
      mem.redirects[idx] = {
        ...mem.redirects[idx],
        fromPath,
        toPath,
        statusCode: Number(input.statusCode) === 302 ? 302 : 301,
        isActive: input.isActive !== false,
      };
      const r = mem.redirects[idx];
      if (supabase) {
        await supabase
          .from('seo_redirects')
          .update({
            from_path: r.fromPath,
            to_path: r.toPath,
            status_code: r.statusCode,
            is_active: r.isActive,
          })
          .eq('id', r.id);
      }
      return r;
    }
  }
  const created: SeoRedirectRecord = {
    id: nextNumericId(mem.redirects),
    fromPath,
    toPath,
    statusCode: Number(input.statusCode) === 302 ? 302 : 301,
    hits: 0,
    isActive: input.isActive !== false,
    createdAt: new Date().toISOString(),
  };
  mem.redirects.unshift(created);
  if (supabase) {
    const { data } = await supabase
      .from('seo_redirects')
      .upsert(
        {
          from_path: created.fromPath,
          to_path: created.toPath,
          status_code: created.statusCode,
          is_active: created.isActive,
        },
        { onConflict: 'from_path' }
      )
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function deleteRedirectRule(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.redirects = mem.redirects.filter((r) => r.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) await supabase.from('seo_redirects').delete().eq('id', id);
}

export async function submitProductReview(input: {
  productId: number;
  productTitle: string;
  authorName: string;
  rating: number;
  comment: string;
  kind?: 'review' | 'question';
}): Promise<ProductReviewRecord> {
  const mem = getMemoryState();
  const created: ProductReviewRecord = {
    id: nextNumericId(mem.reviews),
    productId: Number(input.productId),
    productTitle: sanitizeText(input.productTitle, 180),
    authorName: sanitizeText(input.authorName, 80) || 'کاربر فروشگاه',
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating || 5)))),
    comment: sanitizeText(input.comment, 1000),
    status: 'pending',
    kind: input.kind === 'question' ? 'question' : 'review',
    createdAt: new Date().toISOString(),
  };
  mem.reviews.unshift(created);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from('product_reviews')
      .insert({
        product_id: created.productId,
        product_title: created.productTitle,
        author_name: created.authorName,
        rating: created.rating,
        comment: created.comment,
        status: 'pending',
        kind: created.kind,
      })
      .select('id')
      .maybeSingle();
    if (data?.id) created.id = Number(data.id);
  }
  return created;
}

export async function moderateProductReview(input: {
  id: number;
  status?: 'pending' | 'approved' | 'rejected';
  adminReply?: string;
}): Promise<ProductReviewRecord | null> {
  const mem = getMemoryState();
  const idx = mem.reviews.findIndex((r) => r.id === input.id);
  if (idx < 0) return null;
  if (input.status) mem.reviews[idx].status = input.status;
  if (input.adminReply !== undefined) {
    mem.reviews[idx].adminReply = sanitizeText(input.adminReply, 1000);
  }
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('product_reviews')
      .update({
        status: mem.reviews[idx].status,
        admin_reply: mem.reviews[idx].adminReply ?? null,
      })
      .eq('id', input.id);
  }
  return mem.reviews[idx];
}

export async function deleteProductReview(id: number): Promise<void> {
  const mem = getMemoryState();
  mem.reviews = mem.reviews.filter((r) => r.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) await supabase.from('product_reviews').delete().eq('id', id);
}

export async function createSupportTicket(input: {
  customerName: string;
  customerContact: string;
  subject: string;
  category?: string;
  priority?: SupportTicketRecord['priority'];
  message: string;
}): Promise<SupportTicketRecord> {
  const mem = getMemoryState();
  const now = new Date().toISOString();
  const id = nextNumericId(mem.tickets);
  const ticket: SupportTicketRecord = {
    id,
    ticketNumber: `TKT-${4050 + id}`,
    customerName: sanitizeText(input.customerName, 100) || 'مشتری',
    customerContact: sanitizeText(input.customerContact, 120) || 'نامشخص',
    subject: sanitizeText(input.subject, 200) || 'درخواست پشتیبانی',
    category: sanitizeText(input.category, 60) || 'پشتیبانی عمومی',
    priority: input.priority || 'normal',
    status: 'open',
    messages: [
      {
        sender: 'customer',
        author: sanitizeText(input.customerName, 100) || 'مشتری',
        text: sanitizeText(input.message, 2000),
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  mem.tickets.unshift(ticket);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from('support_tickets')
      .insert({
        ticket_number: ticket.ticketNumber,
        customer_name: ticket.customerName,
        customer_contact: ticket.customerContact,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        messages: ticket.messages,
      })
      .select('id')
      .maybeSingle();
    if (data?.id) ticket.id = Number(data.id);
  }
  return ticket;
}

export async function replyOrUpdateTicket(input: {
  id: number;
  status?: SupportTicketRecord['status'];
  replyText?: string;
  adminName?: string;
}): Promise<SupportTicketRecord | null> {
  const mem = getMemoryState();
  const idx = mem.tickets.findIndex((t) => t.id === input.id);
  if (idx < 0) return null;
  const now = new Date().toISOString();
  if (input.status) mem.tickets[idx].status = input.status;
  if (input.replyText && input.replyText.trim()) {
    mem.tickets[idx].messages.push({
      sender: 'admin',
      author: input.adminName || 'پشتیبانی مولینو',
      text: sanitizeText(input.replyText, 2000),
      createdAt: now,
    });
    if (!input.status && mem.tickets[idx].status === 'open') {
      mem.tickets[idx].status = 'in_progress';
    }
  }
  mem.tickets[idx].updatedAt = now;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('support_tickets')
      .update({
        status: mem.tickets[idx].status,
        messages: mem.tickets[idx].messages,
        updated_at: now,
      })
      .eq('id', input.id);
  }
  return mem.tickets[idx];
}

export async function createFullBackupSnapshot(params: {
  label?: string;
  trigger?: 'manual' | 'scheduled';
  createdBy: string;
}): Promise<{ backup: BackupRecord; payload: unknown }> {
  const store = await getEnterpriseStore();
  const storefront = await getStorefrontPayload({ includeInactive: true });
  const payload = {
    exportedAt: new Date().toISOString(),
    config: storefront.config,
    products: storefront.products,
    orders: store.orders,
    customers: store.customers,
    pages: store.pages,
    blogPosts: store.blogPosts,
    faqs: store.faqs,
    mediaAssets: store.mediaAssets,
    discounts: store.discounts,
    redirects: store.redirects,
    reviews: store.reviews,
    tickets: store.tickets,
  };
  const serialized = JSON.stringify(payload);
  const mem = getMemoryState();
  const backupEntry: BackupRecord & { payload?: unknown } = {
    id: nextNumericId(mem.backups),
    label:
      sanitizeText(params.label, 140) ||
      `بکاپ کامل ${new Date().toLocaleDateString('fa-IR')}`,
    trigger: params.trigger || 'manual',
    status: 'completed',
    sizeBytes: serialized.length,
    tablesIncluded: [
      'site_settings',
      'products',
      'orders',
      'customers',
      'cms_pages',
      'blog_posts',
      'discounts',
      'media_assets',
      'reviews',
      'tickets',
    ],
    createdBy: params.createdBy,
    payload,
    createdAt: new Date().toISOString(),
  };

  mem.backups.unshift(backupEntry);
  if (mem.backups.length > (mem.backupSchedule.retentionCount || 10)) {
    mem.backups.length = mem.backupSchedule.retentionCount || 10;
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from('backups')
      .insert({
        label: backupEntry.label,
        trigger_type: backupEntry.trigger,
        status: backupEntry.status,
        size_bytes: backupEntry.sizeBytes,
        tables_included: backupEntry.tablesIncluded,
        created_by: backupEntry.createdBy,
        payload,
      })
      .select('id')
      .maybeSingle();
    if (data?.id) backupEntry.id = Number(data.id);
  }

  const { payload: _omit, ...publicRecord } = backupEntry;
  void _omit;
  return { backup: publicRecord, payload };
}

export async function getBackupPayloadById(id: number): Promise<unknown | null> {
  const mem = getMemoryState();
  const local = mem.backups.find((b) => b.id === id);
  if (local?.payload) return local.payload;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from('backups')
      .select('payload')
      .eq('id', id)
      .maybeSingle();
    if (data?.payload) return data.payload;
  }
  // Return current live snapshot if initial seed backup has empty payload
  const storefront = await getStorefrontPayload({ includeInactive: true });
  return {
    config: storefront.config,
    products: storefront.products,
    orders: mem.orders,
    customers: mem.customers,
    pages: mem.pages,
    blogPosts: mem.blogPosts,
    discounts: mem.discounts,
  };
}

export async function restoreBackupById(id: number): Promise<{ ok: boolean; error?: string }> {
  const raw = await getBackupPayloadById(id);
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'نسخه پشتیبان یافت نشد.' };
  }
  const snap = raw as Record<string, unknown>;
  const mem = getMemoryState();

  if (snap.config) {
    await saveSiteConfig(snap.config as ReturnType<typeof getPreviewConfig>);
  }
  if (Array.isArray(snap.products)) {
    for (const p of snap.products) {
      const val = validateProductPayload(p);
      if (val.ok) await upsertProduct(val.data);
    }
  }
  if (Array.isArray(snap.orders)) mem.orders = snap.orders as OrderRecord[];
  if (Array.isArray(snap.customers)) mem.customers = snap.customers as CustomerRecord[];
  if (Array.isArray(snap.pages)) mem.pages = snap.pages as CmsPageRecord[];
  if (Array.isArray(snap.blogPosts)) mem.blogPosts = snap.blogPosts as BlogPostRecord[];
  if (Array.isArray(snap.discounts)) mem.discounts = snap.discounts as DiscountCodeRecord[];
  if (Array.isArray(snap.mediaAssets)) mem.mediaAssets = snap.mediaAssets as MediaAssetRecord[];

  return { ok: true };
}

export async function seedFullEnterpriseDatabase(): Promise<{
  ok: boolean;
  source: 'supabase' | 'memory-preview';
  error?: string;
}> {
  const baseSeed = await seedDefaultStorefront();
  if (!baseSeed.ok) return baseSeed;

  globalThis.__molinoEnterpriseState = undefined;
  const mem = getMemoryState();
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return { ok: true, source: 'memory-preview' };
  }

  try {
    await Promise.all([
      supabase.from('customers').delete().gte('id', 0),
      supabase.from('orders').delete().gte('id', 0),
      supabase.from('cms_pages').delete().gte('id', 0),
      supabase.from('blog_posts').delete().gte('id', 0),
      supabase.from('faqs').delete().gte('id', 0),
      supabase.from('media_assets').delete().gte('id', 0),
      supabase.from('discounts').delete().gte('id', 0),
      supabase.from('seo_redirects').delete().gte('id', 0),
      supabase.from('product_reviews').delete().gte('id', 0),
      supabase.from('support_tickets').delete().gte('id', 0),
      supabase.from('traffic_stats').delete().neq('stat_date', ''),
    ]);

    await supabase.from('customers').insert(
      mem.customers.map((c) => ({
        name: c.name,
        phone: c.phone,
        email: c.email ?? null,
        city: c.city ?? null,
        address: c.address ?? null,
        customer_group: c.group,
        status: c.status,
        total_spent: c.totalSpent,
        orders_count: c.ordersCount,
        internal_notes: c.internalNotes ?? '',
        created_at: c.createdAt,
        last_order_at: c.lastOrderAt ?? null,
      }))
    );

    await supabase.from('orders').insert(
      mem.orders.map((o) => ({
        order_number: o.orderNumber,
        customer_name: o.customerName,
        customer_phone: o.customerPhone,
        customer_email: o.customerEmail ?? null,
        shipping_address: o.shippingAddress,
        postal_code: o.postalCode ?? null,
        status: o.status,
        payment_status: o.paymentStatus,
        payment_method: o.paymentMethod,
        transaction_ref: o.transactionRef ?? null,
        tracking_number: o.trackingNumber ?? null,
        shipping_method: o.shippingMethod ?? null,
        items: o.items,
        subtotal: o.subtotal,
        discount_amount: o.discountAmount,
        coupon_code: o.couponCode ?? null,
        tax_amount: o.taxAmount,
        shipping_cost: o.shippingCost,
        total: o.total,
        refund_amount: o.refundAmount ?? 0,
        refund_reason: o.refundReason ?? null,
        internal_notes: o.internalNotes ?? '',
        created_at: o.createdAt,
        updated_at: o.updatedAt,
      }))
    );

    await supabase.from('cms_pages').insert(
      mem.pages.map((p) => ({
        slug: p.slug,
        title: p.title,
        page_type: p.pageType,
        excerpt: p.excerpt,
        content: p.content,
        status: p.status,
        seo_title: p.seoTitle ?? null,
        seo_description: p.seoDescription ?? null,
        updated_at: p.updatedAt,
        updated_by: p.updatedBy ?? 'admin',
      }))
    );

    await supabase.from('blog_posts').insert(
      mem.blogPosts.map((b) => ({
        slug: b.slug,
        title: b.title,
        category: b.category,
        excerpt: b.excerpt,
        content: b.content,
        cover_image: b.coverImage ?? null,
        author: b.author,
        tags: b.tags,
        status: b.status,
        seo_title: b.seoTitle ?? null,
        seo_description: b.seoDescription ?? null,
        read_minutes: b.readMinutes,
        published_at: b.publishedAt,
        updated_at: b.updatedAt,
      }))
    );

    await supabase.from('faqs').insert(
      mem.faqs.map((f) => ({
        question: f.question,
        answer: f.answer,
        category: f.category,
        sort_order: f.sortOrder,
        is_published: f.isPublished,
      }))
    );

    await supabase.from('media_assets').insert(
      mem.mediaAssets.map((m) => ({
        name: m.name,
        folder: m.folder,
        url: m.url,
        alt_text: m.altText,
        mime_type: m.mimeType,
        size_bytes: m.sizeBytes,
        width: m.width ?? null,
        height: m.height ?? null,
      }))
    );

    await supabase.from('discounts').insert(
      mem.discounts.map((d) => ({
        code: d.code,
        title: d.title,
        discount_type: d.type,
        value: d.value,
        min_purchase: d.minPurchase,
        max_uses: d.maxUses,
        used_count: d.usedCount,
        start_date: d.startDate,
        end_date: d.endDate,
        applies_to_category: d.appliesToCategory ?? 'all',
        is_active: d.isActive,
      }))
    );

    await supabase.from('seo_redirects').insert(
      mem.redirects.map((r) => ({
        from_path: r.fromPath,
        to_path: r.toPath,
        status_code: r.statusCode,
        hits: r.hits,
        is_active: r.isActive,
      }))
    );

    await supabase.from('product_reviews').insert(
      mem.reviews.map((rev) => ({
        product_id: rev.productId,
        product_title: rev.productTitle,
        author_name: rev.authorName,
        rating: rev.rating,
        comment: rev.comment,
        admin_reply: rev.adminReply ?? null,
        status: rev.status,
        kind: rev.kind,
        created_at: rev.createdAt,
      }))
    );

    await supabase.from('support_tickets').insert(
      mem.tickets.map((t) => ({
        ticket_number: t.ticketNumber,
        customer_name: t.customerName,
        customer_contact: t.customerContact,
        subject: t.subject,
        category: t.category,
        priority: t.priority,
        status: t.status,
        messages: t.messages,
        created_at: t.createdAt,
        updated_at: t.updatedAt,
      }))
    );

    await supabase.from('traffic_stats').insert(
      mem.trafficStats.map((t) => ({
        stat_date: t.date,
        visits: t.visits,
        unique_visitors: t.uniqueVisitors,
        page_views: t.pageViews,
        orders_count: t.ordersCount,
        revenue: t.revenue,
      }))
    );

    return { ok: true, source: 'supabase' };
  } catch {
    return {
      ok: false,
      source: 'supabase',
      error: 'خطا در همگام‌سازی جداول تکمیلی در Supabase.',
    };
  }
}

export function buildPublicWorkspaceSummary(
  store: EnterpriseMemoryState,
  extra: Pick<EnterpriseWorkspacePayload, 'adminUsers' | 'sessions'>
): EnterpriseWorkspacePayload {
  return {
    orders: store.orders,
    customers: store.customers,
    pages: store.pages,
    blogPosts: store.blogPosts,
    faqs: store.faqs,
    mediaAssets: store.mediaAssets,
    discounts: store.discounts,
    redirects: store.redirects,
    reviews: store.reviews,
    tickets: store.tickets,
    adminUsers: extra.adminUsers,
    sessions: extra.sessions,
    auditLogs: store.auditLogs,
    systemLogs: store.systemLogs,
    revisions: store.revisions,
    backups: store.backups.map(({ payload: _omit, ...rest }) => {
      void _omit;
      return rest;
    }),
    backupSchedule: store.backupSchedule,
    trafficStats: store.trafficStats,
    cronJobs: store.cronJobs,
  };
}

export function getMutableEnterpriseState() {
  return getMemoryState();
}
