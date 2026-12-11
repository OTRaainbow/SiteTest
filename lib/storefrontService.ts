import { PRODUCTS as DEFAULT_PRODUCTS } from '@/data/products';
import { DEFAULT_SITE_CONFIG } from '@/data/defaultConfig';
import {
  getSupabaseAdmin,
  isMissingTableError,
  isSupabaseConfigured,
} from '@/lib/supabaseAdmin';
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
  if (!globalThis.__molinoPreviewConfig) {
    globalThis.__molinoPreviewConfig = structuredClone(DEFAULT_SITE_CONFIG);
  }
  return globalThis.__molinoPreviewConfig;
}

export function getPreviewProducts(): Product[] {
  if (!globalThis.__molinoPreviewProducts) {
    globalThis.__molinoPreviewProducts = structuredClone(DEFAULT_PRODUCTS);
  }
  return globalThis.__molinoPreviewProducts;
}

export async function getStorefrontPayload(options?: {
  includeInactive?: boolean;
}): Promise<StorefrontPayload> {
  const supabaseConfigured = isSupabaseConfigured();
  const supabase = getSupabaseAdmin();
  const includeInactive = Boolean(options?.includeInactive);

  if (!supabase) {
    const hasMemoryEdits = Boolean(
      globalThis.__molinoPreviewConfig || globalThis.__molinoPreviewProducts
    );
    const allProds = getPreviewProducts();
    return {
      config: getPreviewConfig(),
      products: includeInactive
        ? allProds
        : allProds.filter((p) => p.isActive !== false),
      source: hasMemoryEdits ? 'memory-preview' : 'default',
      supabaseConfigured: false,
      tablesReady: false,
      needsSeed: false,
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
      const allProds = getPreviewProducts();
      return {
        config: getPreviewConfig(),
        products: includeInactive
          ? allProds
          : allProds.filter((p) => p.isActive !== false),
        source: 'default',
        supabaseConfigured: true,
        tablesReady: false,
        needsSeed: true,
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

    const hasSettingsRow = Boolean(settingsRes.data?.config);
    const config = hasSettingsRow
      ? mergeWithDefaultSiteConfig(settingsRes.data?.config)
      : structuredClone(DEFAULT_SITE_CONFIG);

    const needsSeed = !hasSettingsRow && dbProducts.length === 0;
    const baseProducts =
      dbProducts.length > 0 ? dbProducts : structuredClone(DEFAULT_PRODUCTS);

    return {
      config,
      products: includeInactive
        ? baseProducts
        : baseProducts.filter((p) => p.isActive !== false),
      source: needsSeed ? 'default' : 'supabase',
      supabaseConfigured: true,
      tablesReady: true,
      needsSeed,
    };
  } catch {
    const allProds = getPreviewProducts();
    return {
      config: getPreviewConfig(),
      products: includeInactive
        ? allProds
        : allProds.filter((p) => p.isActive !== false),
      source: 'default',
      supabaseConfigured: true,
      tablesReady: false,
      needsSeed: false,
    };
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<{
  ok: boolean;
  config: SiteConfig;
  source: 'supabase' | 'memory-preview';
  error?: string;
}> {
  const normalized = mergeWithDefaultSiteConfig(config);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase.from('site_settings').upsert({
      id: 'primary',
      config: normalized,
      updated_at: new Date().toISOString(),
    });

    if (!error) {
      globalThis.__molinoPreviewConfig = normalized;
      return { ok: true, config: normalized, source: 'supabase' };
    }

    if (!isMissingTableError(error)) {
      return {
        ok: false,
        config: normalized,
        source: 'supabase',
        error: 'خطا در ذخیره‌سازی تنظیمات در Supabase.',
      };
    }
  }

  globalThis.__molinoPreviewConfig = normalized;
  return { ok: true, config: normalized, source: 'memory-preview' };
}

export async function upsertProduct(payload: ValidatedProductPayload): Promise<{
  ok: boolean;
  product?: Product;
  source: 'supabase' | 'memory-preview';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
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
      image_url: payload.image ?? null,
      gallery: payload.gallery ?? [],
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
      if (error && !isMissingTableError(error)) {
        return {
          ok: false,
          source: 'supabase',
          error: 'به‌روزرسانی محصول در Supabase با خطا مواجه شد.',
        };
      }
    } else {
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
      if (error && !isMissingTableError(error)) {
        return {
          ok: false,
          source: 'supabase',
          error: 'ثبت محصول جدید در Supabase با خطا مواجه شد.',
        };
      }
    }
  }

  const list = getPreviewProducts();
  if (payload.id) {
    const idx = list.findIndex((item) => item.id === payload.id);
    const updated: Product = { ...payload, id: payload.id };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    return { ok: true, product: updated, source: 'memory-preview' };
  }

  const nextId =
    list.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
  const created: Product = { ...payload, id: nextId };
  list.push(created);
  return { ok: true, product: created, source: 'memory-preview' };
}

export async function removeProduct(productId: number): Promise<{
  ok: boolean;
  source: 'supabase' | 'memory-preview';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (!error) {
      return { ok: true, source: 'supabase' };
    }
    if (!isMissingTableError(error)) {
      return {
        ok: false,
        source: 'supabase',
        error: 'حذف محصول از Supabase ناموفق بود.',
      };
    }
  }

  const list = getPreviewProducts();
  globalThis.__molinoPreviewProducts = list.filter((p) => p.id !== productId);
  return { ok: true, source: 'memory-preview' };
}

export async function seedDefaultStorefront(): Promise<{
  ok: boolean;
  source: 'supabase' | 'memory-preview';
  error?: string;
}> {
  const supabase = getSupabaseAdmin();
  const defaultConfig = structuredClone(DEFAULT_SITE_CONFIG);
  const defaultProducts = structuredClone(DEFAULT_PRODUCTS);

  if (supabase) {
    const { error: deleteErr } = await supabase
      .from('products')
      .delete()
      .gte('id', 0);

    if (deleteErr) {
      if (isMissingTableError(deleteErr)) {
        return {
          ok: false,
          source: 'supabase',
          error:
            'جداول Supabase هنوز ایجاد نشده‌اند. ابتدا اسکریپت SQL را در Supabase SQL Editor اجرا کنید.',
        };
      }
      return {
        ok: false,
        source: 'supabase',
        error: 'خطا در بازنشانی لیست محصولات Supabase.',
      };
    }

    const rows = defaultProducts.map((p, index) => ({
      title: p.title,
      slug: p.slug ?? null,
      category: p.category,
      category_slug: p.categorySlug,
      subcategory: p.subcategory ?? null,
      price: p.price,
      old_price: p.oldPrice ?? null,
      rating: p.rating,
      reviews_count: p.reviewsCount,
      sku: p.sku,
      badge: p.badge ?? null,
      image_url: p.image ?? null,
      gallery: p.gallery ?? [],
      visual_variant: p.visualVariant,
      description: p.description,
      volume: p.volume,
      coverage: p.coverage,
      drying_time: p.dryingTime,
      finish_type: p.finishType,
      colors: p.colors,
      tags: p.tags ?? [],
      attributes: p.attributes ?? [],
      in_stock: p.inStock,
      stock_qty: p.stockQty ?? 25,
      low_stock_threshold: p.lowStockThreshold ?? 5,
      is_featured: Boolean(p.isFeatured),
      is_bestseller: Boolean(p.isBestseller),
      is_active: p.isActive !== false,
      seo_title: p.seoTitle ?? null,
      seo_description: p.seoDescription ?? null,
      canonical_url: p.canonicalUrl ?? null,
      no_index: Boolean(p.noIndex),
      sort_order: index + 1,
      updated_at: new Date().toISOString(),
    }));

    const { data: insertedRows, error: insertErr } = await supabase
      .from('products')
      .insert(rows)
      .select('*')
      .order('sort_order', { ascending: true });

    if (insertErr) {
      return {
        ok: false,
        source: 'supabase',
        error: 'خطا در ثبت محصولات پیش‌فرض در Supabase.',
      };
    }

    const insertedProducts = Array.isArray(insertedRows)
      ? insertedRows.map((row) =>
          mapDbRowToProduct(row as Record<string, unknown>)
        )
      : defaultProducts;

    if (insertedProducts[0]?.id) {
      defaultConfig.heroes.featuredProductId = insertedProducts[0].id;
    }

    const settingsRes = await supabase.from('site_settings').upsert({
      id: 'primary',
      config: defaultConfig,
      updated_at: new Date().toISOString(),
    });

    if (settingsRes.error) {
      return {
        ok: false,
        source: 'supabase',
        error: 'خطا در ثبت تنظیمات اولیه در Supabase.',
      };
    }

    globalThis.__molinoPreviewConfig = defaultConfig;
    globalThis.__molinoPreviewProducts = insertedProducts;
    return { ok: true, source: 'supabase' };
  }

  globalThis.__molinoPreviewConfig = defaultConfig;
  globalThis.__molinoPreviewProducts = defaultProducts;
  return { ok: true, source: 'memory-preview' };
}
