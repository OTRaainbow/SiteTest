import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';
import {
  getSupabaseAdmin,
  isMissingTableError,
  isSupabaseConfigured,
} from '@/lib/supabaseAdmin';
import { uploadImageToSupabaseStorage } from '@/lib/supabaseStorage';
import {
  mapDbRowToProduct,
  mergeWithDefaultSiteConfig,
  type ValidatedProductPayload,
} from '@/lib/validation';
import type { Product, SiteConfig, StorefrontPayload } from '@/types/cms';

declare global {
  var __molinoPreviewConfig: SiteConfig | undefined;
  var __molinoPreviewProducts: Product[] | undefined;
}

export function getPreviewConfig(): SiteConfig {
  return structuredClone(CLEAN_BASE_SITE_CONFIG);
}

export function getPreviewProducts(): Product[] {
  return [];
}

function withLiveCategoryCounts(config: SiteConfig, products: Product[]): SiteConfig {
  const counts = new Map<string, number>();
  for (const prod of products) {
    counts.set(prod.categorySlug, (counts.get(prod.categorySlug) ?? 0) + 1);
  }
  return {
    ...config,
    categories: config.categories.map((cat) => ({
      ...cat,
      count: cat.id === 'all' ? products.length : counts.get(cat.id) ?? 0,
    })),
  };
}

async function maybeOffloadDataUrl(
  value: string | undefined,
  folder: string,
  fileName: string
): Promise<string | undefined> {
  if (!value || !value.startsWith('data:image/')) return value;
  const uploaded = await uploadImageToSupabaseStorage({
    dataUrl: value,
    folder,
    fileName,
  });
  return uploaded.url;
}

async function offloadSiteConfigImages(config: SiteConfig): Promise<SiteConfig> {
  const cloned = structuredClone(config);
  cloned.brand.logoUrl =
    (await maybeOffloadDataUrl(cloned.brand.logoUrl, 'branding', 'brand-logo')) || '';
  cloned.seo.defaultOgImage =
    (await maybeOffloadDataUrl(cloned.seo.defaultOgImage, 'branding', 'og-image')) ||
    cloned.seo.defaultOgImage;
  cloned.heroes.modernHero.image =
    (await maybeOffloadDataUrl(cloned.heroes.modernHero.image, 'heroes', 'modern-hero')) ||
    cloned.heroes.modernHero.image;
  cloned.heroes.decorativeHero.image =
    (await maybeOffloadDataUrl(
      cloned.heroes.decorativeHero.image,
      'heroes',
      'decorative-hero'
    )) || cloned.heroes.decorativeHero.image;

  for (let i = 0; i < cloned.heroes.classicSlides.length; i += 1) {
    const slide = cloned.heroes.classicSlides[i];
    slide.image =
      (await maybeOffloadDataUrl(slide.image, 'heroes', `classic-slide-${i + 1}`)) ||
      slide.image;
  }

  for (let i = 0; i < cloned.heroes.bentoItems.length; i += 1) {
    const bento = cloned.heroes.bentoItems[i];
    bento.image =
      (await maybeOffloadDataUrl(bento.image, 'heroes', `bento-${i + 1}`)) ||
      bento.image;
  }

  for (let i = 0; i < cloned.heroes.modernHero.quickCategories.length; i += 1) {
    const qc = cloned.heroes.modernHero.quickCategories[i];
    qc.image =
      (await maybeOffloadDataUrl(qc.image, 'heroes', `quick-cat-${i + 1}`)) ||
      qc.image;
  }

  return cloned;
}

export async function getStorefrontPayload(options?: {
  includeInactive?: boolean;
}): Promise<StorefrontPayload> {
  const supabase = getSupabaseAdmin();
  const includeInactive = Boolean(options?.includeInactive);
  const checkedAt = new Date().toISOString();

  if (!supabase) {
    return {
      config: structuredClone(CLEAN_BASE_SITE_CONFIG),
      products: [],
      source: 'error',
      supabaseConfigured: false,
      tablesReady: false,
      needsSeed: false,
      dbConnected: false,
      dbError: 'اتصال به پایگاه داده Supabase برقرار نیست (متغیرهای محیطی دیتابیس تنظیم نشده‌اند).',
      checkedAt,
    };
  }

  try {
    const [settingsRes, productsRes] = await Promise.all([
      supabase
        .from('site_settings')
        .select('config')
        .eq('id', 'primary')
        .maybeSingle(),
      supabase
        .from('products')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
    ]);

    if (
      isMissingTableError(settingsRes.error) ||
      isMissingTableError(productsRes.error)
    ) {
      return {
        config: structuredClone(CLEAN_BASE_SITE_CONFIG),
        products: [],
        source: 'error',
        supabaseConfigured: true,
        tablesReady: false,
        needsSeed: false,
        dbConnected: false,
        dbError: 'جداول پایگاه داده در Supabase یافت نشدند. لطفاً اسکریپت SQL جداول را اجرا کنید.',
        checkedAt,
      };
    }

    if (settingsRes.error || productsRes.error) {
      throw new Error('Failed to load storefront data from Supabase');
    }

    const dbProducts = Array.isArray(productsRes.data)
      ? productsRes.data.map((row) =>
          mapDbRowToProduct(row as Record<string, unknown>)
        )
      : [];

    let config: SiteConfig;
    if (settingsRes.data?.config) {
      config = mergeWithDefaultSiteConfig(settingsRes.data.config);
    } else {
      config = structuredClone(CLEAN_BASE_SITE_CONFIG);
      await supabase
        .from('site_settings')
        .upsert({
          id: 'primary',
          config,
          updated_at: checkedAt,
        })
        .then(() => null);
    }

    const visibleProducts = includeInactive
      ? dbProducts
      : dbProducts.filter((p) => p.isActive !== false);

    return {
      config: withLiveCategoryCounts(config, visibleProducts),
      products: visibleProducts,
      source: 'supabase',
      supabaseConfigured: true,
      tablesReady: true,
      needsSeed: false,
      dbConnected: true,
      checkedAt,
    };
  } catch {
    return {
      config: structuredClone(CLEAN_BASE_SITE_CONFIG),
      products: [],
      source: 'error',
      supabaseConfigured: isSupabaseConfigured(),
      tablesReady: false,
      needsSeed: false,
      dbConnected: false,
      dbError: 'برقراری ارتباط با پایگاه داده Supabase ناموفق بود.',
      checkedAt,
    };
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<{
  ok: boolean;
  config: SiteConfig;
  source: 'supabase' | 'error';
  error?: string;
}> {
  let normalized = mergeWithDefaultSiteConfig(config);
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      config: normalized,
      source: 'error',
      error: 'اتصال به پایگاه داده Supabase برقرار نیست؛ امکان ذخیره تنظیمات وجود ندارد.',
    };
  }

  normalized = await offloadSiteConfigImages(normalized);
  const { error } = await supabase.from('site_settings').upsert({
    id: 'primary',
    config: normalized,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return {
      ok: false,
      config: normalized,
      source: 'error',
      error: isMissingTableError(error)
        ? 'جدول site_settings در پایگاه داده ایجاد نشده است.'
        : 'خطا در ذخیره‌سازی تنظیمات در پایگاه داده Supabase.',
    };
  }

  return { ok: true, config: normalized, source: 'supabase' };
}

export async function upsertProduct(payload: ValidatedProductPayload): Promise<{
  ok: boolean;
  product?: Product;
  source: 'supabase' | 'error';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      source: 'error',
      error: 'اتصال به پایگاه داده Supabase برقرار نیست؛ محصول در دیتابیس ثبت نشد.',
    };
  }

  const mainImage = await maybeOffloadDataUrl(
    payload.image,
    'products',
    payload.slug || payload.sku || payload.title
  );
  const galleryImages: string[] = [];
  if (Array.isArray(payload.gallery)) {
    for (let i = 0; i < payload.gallery.length; i += 1) {
      const uploaded = await maybeOffloadDataUrl(
        payload.gallery[i],
        'products',
        `${payload.slug || payload.sku || 'item'}-gal-${i + 1}`
      );
      if (uploaded) galleryImages.push(uploaded);
    }
  }

  const dbRow = {
    title: payload.title,
    slug: payload.slug ?? null,
    category: payload.category,
    category_slug: payload.categorySlug,
    subcategory: payload.subcategory ?? null,
    price: payload.price,
    old_price: payload.oldPrice ?? null,
    rating: payload.rating,
    reviews_count: payload.reviewsCount,
    sku: payload.sku,
    badge: payload.badge ?? null,
    image_url: mainImage ?? null,
    gallery: galleryImages,
    visual_variant: payload.visualVariant,
    description: payload.description,
    volume: payload.volume,
    coverage: payload.coverage,
    drying_time: payload.dryingTime,
    finish_type: payload.finishType,
    colors: payload.colors,
    tags: payload.tags ?? [],
    attributes: payload.attributes ?? [],
    in_stock: payload.inStock,
    stock_qty: payload.stockQty,
    low_stock_threshold: payload.lowStockThreshold,
    is_featured: payload.isFeatured,
    is_bestseller: payload.isBestseller,
    is_active: payload.isActive,
    seo_title: payload.seoTitle ?? null,
    seo_description: payload.seoDescription ?? null,
    canonical_url: payload.canonicalUrl ?? null,
    no_index: payload.noIndex ?? false,
    updated_at: new Date().toISOString(),
  };

  if (payload.id) {
    const { data, error } = await supabase
      .from('products')
      .update(dbRow)
      .eq('id', payload.id)
      .select('*')
      .maybeSingle();

    if (!error && data) {
      return {
        ok: true,
        product: mapDbRowToProduct(data as Record<string, unknown>),
        source: 'supabase',
      };
    }
    if (!error && !data) {
      const { data: inserted, error: insertErr } = await supabase
        .from('products')
        .insert({ ...dbRow, id: payload.id, sort_order: payload.id })
        .select('*')
        .single();
      if (!insertErr && inserted) {
        return {
          ok: true,
          product: mapDbRowToProduct(inserted as Record<string, unknown>),
          source: 'supabase',
        };
      }
    }
    return {
      ok: false,
      source: 'error',
      error: isMissingTableError(error)
        ? 'جدول products در پایگاه داده ایجاد نشده است.'
        : 'به‌روزرسانی محصول در Supabase با خطا مواجه شد.',
    };
  }

  const { data: inserted, error } = await supabase
    .from('products')
    .insert({ ...dbRow, sort_order: 999 })
    .select('*')
    .single();

  if (!error && inserted) {
    return {
      ok: true,
      product: mapDbRowToProduct(inserted as Record<string, unknown>),
      source: 'supabase',
    };
  }

  if (error && error.code === '23505') {
    const { data: maxRow } = await supabase
      .from('products')
      .select('id')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextId = (Number(maxRow?.id) || 0) + 1;
    const { data: retried, error: retryErr } = await supabase
      .from('products')
      .insert({ ...dbRow, id: nextId, sort_order: nextId })
      .select('*')
      .single();
    if (!retryErr && retried) {
      return {
        ok: true,
        product: mapDbRowToProduct(retried as Record<string, unknown>),
        source: 'supabase',
      };
    }
  }

  return {
    ok: false,
    source: 'error',
    error: isMissingTableError(error)
      ? 'جدول products در پایگاه داده ایجاد نشده است.'
      : 'ثبت محصول جدید در Supabase با خطا مواجه شد.',
  };
}

export async function removeProduct(productId: number): Promise<{
  ok: boolean;
  source: 'supabase' | 'error';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return {
      ok: false,
      source: 'error',
      error: 'اتصال به پایگاه داده Supabase برقرار نیست.',
    };
  }

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);

  if (error) {
    return {
      ok: false,
      source: 'error',
      error: isMissingTableError(error)
        ? 'جدول products در پایگاه داده ایجاد نشده است.'
        : 'حذف محصول از Supabase ناموفق بود.',
    };
  }

  return { ok: true, source: 'supabase' };
}

export async function resetStorefrontToCleanStructure(): Promise<{
  ok: boolean;
  source: 'supabase' | 'error';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      ok: false,
      source: 'error',
      error: 'اتصال به پایگاه داده Supabase برقرار نیست.',
    };
  }

  const { error: deleteErr } = await supabase
    .from('products')
    .delete()
    .gte('id', 0);

  if (deleteErr) {
    return {
      ok: false,
      source: 'error',
      error: isMissingTableError(deleteErr)
        ? 'جداول Supabase هنوز ایجاد نشده‌اند. ابتدا اسکریپت SQL را در Supabase SQL Editor اجرا کنید.'
        : 'خطا در پاکسازی جدول محصولات در Supabase.',
    };
  }

  const cleanConfig = structuredClone(CLEAN_BASE_SITE_CONFIG);
  const settingsRes = await supabase.from('site_settings').upsert({
    id: 'primary',
    config: cleanConfig,
    updated_at: new Date().toISOString(),
  });

  if (settingsRes.error) {
    return {
      ok: false,
      source: 'error',
      error: 'خطا در ذخیره ساختار پایه سایت در جدول site_settings.',
    };
  }

  globalThis.__molinoPreviewConfig = undefined;
  globalThis.__molinoPreviewProducts = undefined;
  return { ok: true, source: 'supabase' };
}

export async function seedDefaultStorefront(): Promise<{
  ok: boolean;
  source: 'supabase' | 'error';
  error?: string;
}> {
  return resetStorefrontToCleanStructure();
}
