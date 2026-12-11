import type {
  Product,
  ProductAttribute,
  ProductColor,
  ProductVisualVariant,
  SiteConfig,
} from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

const ALLOWED_VISUAL_VARIANTS: ProductVisualVariant[] = [
  'photo',
  'brush',
  'insulation',
  'solvent',
];

const SAFE_RASTER_DATA_URI =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function isSafeImageUrl(value: string | undefined | null): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();

  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }

  if (SAFE_RASTER_DATA_URI.test(trimmed)) {
    return trimmed.length <= 1_800_000;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHref(value: string | undefined | null): boolean {
  if (!value || !value.trim()) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('#')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeText(value: unknown, maxLen = 600): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function sanitizeSlug(value: unknown, fallback = 'item'): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  return cleaned || fallback;
}

export function isValidHex(value: unknown): boolean {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value.trim());
}

export interface ValidatedProductPayload {
  id?: number;
  title: string;
  slug?: string;
  category: string;
  categorySlug: string;
  subcategory?: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  sku: string;
  badge?: string;
  image?: string;
  gallery?: string[];
  visualVariant: ProductVisualVariant;
  description: string;
  volume: string;
  coverage: string;
  dryingTime: string;
  finishType: string;
  colors: ProductColor[];
  tags?: string[];
  attributes?: ProductAttribute[];
  inStock: boolean;
  stockQty: number;
  lowStockThreshold: number;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

export function validateProductPayload(
  raw: unknown
): { ok: true; data: ValidatedProductPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'ساختار اطلاعات محصول نامعتبر است.' };
  }

  const input = raw as Record<string, unknown>;
  const title = sanitizeText(input.title, 180);
  const category = sanitizeText(input.category, 100);
  const categorySlug = sanitizeText(input.categorySlug, 80);
  const sku = sanitizeText(input.sku, 60);

  if (!title) {
    return { ok: false, error: 'عنوان محصول الزامی است.' };
  }
  if (!categorySlug) {
    return { ok: false, error: 'شناسه دسته‌بندی محصول الزامی است.' };
  }

  const price = Math.round(Number(input.price));
  if (!Number.isFinite(price) || price < 0) {
    return { ok: false, error: 'قیمت محصول باید یک عدد معتبر باشد.' };
  }

  let oldPrice: number | undefined = undefined;
  if (
    input.oldPrice !== undefined &&
    input.oldPrice !== null &&
    input.oldPrice !== ''
  ) {
    const parsedOld = Math.round(Number(input.oldPrice));
    if (!Number.isFinite(parsedOld) || parsedOld < 0) {
      return { ok: false, error: 'قیمت قبلی نامعتبر است.' };
    }
    if (parsedOld > 0) oldPrice = parsedOld;
  }

  const ratingRaw = Number(input.rating ?? 5);
  const rating = Number.isFinite(ratingRaw)
    ? Math.min(5, Math.max(1, Math.round(ratingRaw * 10) / 10))
    : 5;

  const reviewsCountRaw = Math.round(Number(input.reviewsCount ?? 0));
  const reviewsCount = Number.isFinite(reviewsCountRaw)
    ? Math.max(0, reviewsCountRaw)
    : 0;

  const image = sanitizeText(input.image, 1_800_000);
  if (image && !isSafeImageUrl(image)) {
    return {
      ok: false,
      error: 'آدرس تصویر معتبر نیست. از لینک https یا تصویر استاندارد استفاده کنید.',
    };
  }

  const gallery: string[] = [];
  if (Array.isArray(input.gallery)) {
    for (const g of input.gallery.slice(0, 8)) {
      if (typeof g === 'string' && g.trim() && isSafeImageUrl(g.trim())) {
        gallery.push(g.trim());
      }
    }
  }

  const rawVariant = sanitizeText(input.visualVariant, 30) as ProductVisualVariant;
  const visualVariant = ALLOWED_VISUAL_VARIANTS.includes(rawVariant)
    ? rawVariant
    : 'photo';

  const colors: ProductColor[] = [];
  if (Array.isArray(input.colors)) {
    for (const item of input.colors.slice(0, 12)) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      const name = sanitizeText(c.name, 80);
      const hex = isValidHex(c.hex) ? String(c.hex).trim() : '#849178';
      const ral = sanitizeText(c.ral, 30);
      if (name) {
        colors.push(ral ? { name, hex, ral } : { name, hex });
      }
    }
  }
  if (colors.length === 0) {
    colors.push({ name: 'استاندارد مولینو', hex: '#849178', ral: 'RAL 6011' });
  }

  const tags: string[] = Array.isArray(input.tags)
    ? input.tags
        .map((t) => sanitizeText(t, 40))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const attributes: ProductAttribute[] = Array.isArray(input.attributes)
    ? input.attributes
        .map((a) => {
          if (!a || typeof a !== 'object') return null;
          const rec = a as Record<string, unknown>;
          const name = sanitizeText(rec.name, 60);
          const values = Array.isArray(rec.values)
            ? rec.values.map((v) => sanitizeText(v, 60)).filter(Boolean)
            : [];
          return name && values.length > 0 ? { name, values } : null;
        })
        .filter((x): x is ProductAttribute => x !== null)
    : [];

  const stockQtyRaw = Math.round(Number(input.stockQty ?? (input.inStock === false ? 0 : 25)));
  const stockQty = Number.isFinite(stockQtyRaw) ? Math.max(0, stockQtyRaw) : 25;
  const lowStockRaw = Math.round(Number(input.lowStockThreshold ?? 5));
  const lowStockThreshold = Number.isFinite(lowStockRaw) ? Math.max(0, lowStockRaw) : 5;
  const inStock = input.inStock === false ? false : stockQty > 0;

  const badge = sanitizeText(input.badge, 60) || undefined;
  const idNum =
    input.id !== undefined && input.id !== null ? Number(input.id) : undefined;

  const canonicalRaw = sanitizeText(input.canonicalUrl, 300);

  return {
    ok: true,
    data: {
      id: idNum && Number.isFinite(idNum) && idNum > 0 ? Math.round(idNum) : undefined,
      title,
      slug: sanitizeSlug(input.slug || title, `product-${Date.now().toString().slice(-4)}`),
      category: category || 'رنگ ساختمانی',
      categorySlug,
      subcategory: sanitizeText(input.subcategory, 80) || undefined,
      price,
      oldPrice,
      rating,
      reviewsCount,
      sku: sku || `MLN-${Date.now().toString().slice(-4)}`,
      badge,
      image: image || undefined,
      gallery,
      visualVariant,
      description: sanitizeText(input.description, 2000),
      volume: sanitizeText(input.volume, 120),
      coverage: sanitizeText(input.coverage, 120),
      dryingTime: sanitizeText(input.dryingTime, 120),
      finishType: sanitizeText(input.finishType, 120),
      colors,
      tags,
      attributes,
      inStock,
      stockQty,
      lowStockThreshold,
      isFeatured: Boolean(input.isFeatured),
      isBestseller: Boolean(input.isBestseller),
      isActive: input.isActive !== false,
      seoTitle: sanitizeText(input.seoTitle, 160) || undefined,
      seoDescription: sanitizeText(input.seoDescription, 320) || undefined,
      canonicalUrl: canonicalRaw && isSafeHref(canonicalRaw) ? canonicalRaw : undefined,
      noIndex: Boolean(input.noIndex),
    },
  };
}

export function mergeWithDefaultSiteConfig(partial: unknown): SiteConfig {
  if (!partial || typeof partial !== 'object') {
    return structuredClone(CLEAN_BASE_SITE_CONFIG);
  }
  const p = partial as Partial<SiteConfig>;
  const def = CLEAN_BASE_SITE_CONFIG;

  return {
    brand: {
      siteName:
        p.brand?.siteName !== undefined
          ? sanitizeText(p.brand.siteName, 120) || def.brand.siteName
          : def.brand.siteName,
      wordmark:
        p.brand?.wordmark !== undefined
          ? sanitizeText(p.brand.wordmark, 60) || def.brand.wordmark
          : def.brand.wordmark,
      logoMode:
        p.brand?.logoMode === 'image' ||
        p.brand?.logoMode === 'both' ||
        p.brand?.logoMode === 'wordmark'
          ? p.brand.logoMode
          : def.brand.logoMode,
      logoUrl:
        p.brand?.logoUrl && isSafeImageUrl(p.brand.logoUrl)
          ? p.brand.logoUrl.trim()
          : '',
      logoAlt:
        p.brand?.logoAlt !== undefined
          ? sanitizeText(p.brand.logoAlt, 120)
          : def.brand.logoAlt,
      browserTitle:
        p.brand?.browserTitle !== undefined
          ? sanitizeText(p.brand.browserTitle, 140) || def.brand.browserTitle
          : def.brand.browserTitle,
      metaDescription:
        p.brand?.metaDescription !== undefined
          ? sanitizeText(p.brand.metaDescription, 300)
          : def.brand.metaDescription,
      contactPhone:
        p.brand?.contactPhone !== undefined
          ? sanitizeText(p.brand.contactPhone, 40)
          : def.brand.contactPhone,
    },
    announcement: {
      enabled:
        typeof p.announcement?.enabled === 'boolean'
          ? p.announcement.enabled
          : def.announcement.enabled,
      text:
        p.announcement?.text !== undefined
          ? sanitizeText(p.announcement.text, 160)
          : def.announcement.text,
      highlightText:
        p.announcement?.highlightText !== undefined
          ? sanitizeText(p.announcement.highlightText, 80)
          : def.announcement.highlightText,
      suffixText:
        p.announcement?.suffixText !== undefined
          ? sanitizeText(p.announcement.suffixText, 120)
          : def.announcement.suffixText,
      showPhone:
        typeof p.announcement?.showPhone === 'boolean'
          ? p.announcement.showPhone
          : def.announcement.showPhone,
      showAccountLink:
        typeof p.announcement?.showAccountLink === 'boolean'
          ? p.announcement.showAccountLink
          : def.announcement.showAccountLink,
    },
    heroes: {
      classicSlides: Array.isArray(p.heroes?.classicSlides)
        ? p.heroes.classicSlides.map((s) => ({
            kicker: sanitizeText(s?.kicker, 120),
            title: sanitizeText(s?.title, 180),
            subtitle: sanitizeText(s?.subtitle, 400),
            cta: sanitizeText(s?.cta, 60) || 'مشاهده محصولات',
            image: s?.image && isSafeImageUrl(s.image) ? s.image.trim() : '',
          }))
        : [],
      bentoItems: Array.isArray(p.heroes?.bentoItems)
        ? p.heroes.bentoItems.map((b) => ({
            title: sanitizeText(b?.title, 140),
            subtitle: sanitizeText(b?.subtitle, 220),
            catId: sanitizeText(b?.catId, 80) || 'all',
            tag: sanitizeText(b?.tag, 80),
            image: b?.image && isSafeImageUrl(b.image) ? b.image.trim() : '',
          }))
        : [],
      modernHero: {
        kicker:
          p.heroes?.modernHero?.kicker !== undefined
            ? sanitizeText(p.heroes.modernHero.kicker, 120)
            : def.heroes.modernHero.kicker,
        title:
          p.heroes?.modernHero?.title !== undefined
            ? sanitizeText(p.heroes.modernHero.title, 180)
            : def.heroes.modernHero.title,
        subtitle:
          p.heroes?.modernHero?.subtitle !== undefined
            ? sanitizeText(p.heroes.modernHero.subtitle, 400)
            : def.heroes.modernHero.subtitle,
        ctaText:
          p.heroes?.modernHero?.ctaText !== undefined
            ? sanitizeText(p.heroes.modernHero.ctaText, 60)
            : def.heroes.modernHero.ctaText,
        image:
          p.heroes?.modernHero?.image &&
          isSafeImageUrl(p.heroes.modernHero.image)
            ? p.heroes.modernHero.image.trim()
            : '',
        quickCategories: Array.isArray(p.heroes?.modernHero?.quickCategories)
          ? p.heroes.modernHero.quickCategories.map((qc) => ({
              title: sanitizeText(qc?.title, 100),
              catId: sanitizeText(qc?.catId, 80) || 'all',
              image:
                qc?.image && isSafeImageUrl(qc.image) ? qc.image.trim() : '',
            }))
          : [],
      },
      decorativeHero: {
        kicker:
          p.heroes?.decorativeHero?.kicker !== undefined
            ? sanitizeText(p.heroes.decorativeHero.kicker, 120)
            : def.heroes.decorativeHero.kicker,
        title:
          p.heroes?.decorativeHero?.title !== undefined
            ? sanitizeText(p.heroes.decorativeHero.title, 180)
            : def.heroes.decorativeHero.title,
        subtitle:
          p.heroes?.decorativeHero?.subtitle !== undefined
            ? sanitizeText(p.heroes.decorativeHero.subtitle, 400)
            : def.heroes.decorativeHero.subtitle,
        ctaText:
          p.heroes?.decorativeHero?.ctaText !== undefined
            ? sanitizeText(p.heroes.decorativeHero.ctaText, 60)
            : def.heroes.decorativeHero.ctaText,
        image:
          p.heroes?.decorativeHero?.image &&
          isSafeImageUrl(p.heroes.decorativeHero.image)
            ? p.heroes.decorativeHero.image.trim()
            : '',
      },
      featuredProductId:
        Number.isFinite(Number(p.heroes?.featuredProductId)) &&
        Number(p.heroes?.featuredProductId) > 0
          ? Number(p.heroes?.featuredProductId)
          : 0,
    },
    categories:
      Array.isArray(p.categories) && p.categories.length > 0
        ? p.categories
            .map((c) => ({
              id: sanitizeText(c?.id, 80),
              name: sanitizeText(c?.name, 100),
              count: Math.max(0, Math.round(Number(c?.count ?? 0))),
              subcategories: Array.isArray(c?.subcategories)
                ? c.subcategories.map((sc) => sanitizeText(sc, 60)).filter(Boolean)
                : [],
            }))
            .filter((c) => c.id && c.name)
        : structuredClone(def.categories),
    ralPalettes: Array.isArray(p.ralPalettes)
      ? p.ralPalettes
          .map((sw) => ({
            name: sanitizeText(sw?.name, 100),
            ral: sanitizeText(sw?.ral, 30) || 'RAL 9010',
            hex: isValidHex(sw?.hex) ? sw.hex.trim() : '#EAE3D6',
            category: sanitizeText(sw?.category, 50) || 'خنثی',
            lrv: Math.min(100, Math.max(0, Math.round(Number(sw?.lrv ?? 50)))),
            finish: sanitizeText(sw?.finish, 80) || 'مات معماری',
            notes: sanitizeText(sw?.notes, 240),
          }))
          .filter((sw) => sw.name)
      : [],
    footer: {
      aboutText:
        p.footer?.aboutText !== undefined
          ? sanitizeText(p.footer.aboutText, 500)
          : def.footer.aboutText,
      address:
        p.footer?.address !== undefined
          ? sanitizeText(p.footer.address, 250)
          : def.footer.address,
      phone:
        p.footer?.phone !== undefined
          ? sanitizeText(p.footer.phone, 40)
          : def.footer.phone,
      newsletterTitle:
        p.footer?.newsletterTitle !== undefined
          ? sanitizeText(p.footer.newsletterTitle, 120)
          : def.footer.newsletterTitle,
      newsletterDesc:
        p.footer?.newsletterDesc !== undefined
          ? sanitizeText(p.footer.newsletterDesc, 250)
          : def.footer.newsletterDesc,
      copyrightText:
        p.footer?.copyrightText !== undefined
          ? sanitizeText(p.footer.copyrightText, 180)
          : def.footer.copyrightText,
      servicePillars: Array.isArray(p.footer?.servicePillars)
        ? p.footer.servicePillars.slice(0, 6).map((sp) => ({
            title: sanitizeText(sp?.title, 100),
            desc: sanitizeText(sp?.desc, 220),
          }))
        : [],
    },
    navigation: {
      headerLinks: Array.isArray(p.navigation?.headerLinks)
        ? p.navigation.headerLinks.map((item, idx) => ({
            id: sanitizeText(item?.id, 40) || `nav-${idx}`,
            label: sanitizeText(item?.label, 60) || 'لینک',
            href: isSafeHref(item?.href) ? String(item.href).trim() : '#products-section',
            type: item?.type || 'anchor',
            targetSlug: sanitizeText(item?.targetSlug, 80) || undefined,
            visible: item?.visible !== false,
          }))
        : structuredClone(def.navigation.headerLinks),
      footerLinks: Array.isArray(p.navigation?.footerLinks)
        ? p.navigation.footerLinks.map((item, idx) => ({
            id: sanitizeText(item?.id, 40) || `foot-${idx}`,
            label: sanitizeText(item?.label, 60) || 'لینک',
            href: isSafeHref(item?.href) ? String(item.href).trim() : '/blog',
            type: item?.type || 'blog',
            targetSlug: sanitizeText(item?.targetSlug, 80) || undefined,
            visible: item?.visible !== false,
          }))
        : structuredClone(def.navigation.footerLinks),
    },
    seo: {
      siteUrl:
        p.seo?.siteUrl !== undefined
          ? sanitizeText(p.seo.siteUrl, 240)
          : def.seo.siteUrl,
      defaultOgImage:
        p.seo?.defaultOgImage && isSafeImageUrl(p.seo.defaultOgImage)
          ? p.seo.defaultOgImage.trim()
          : '',
      canonicalBase:
        p.seo?.canonicalBase !== undefined
          ? sanitizeText(p.seo.canonicalBase, 240)
          : def.seo.canonicalBase,
      robotsIndex:
        typeof p.seo?.robotsIndex === 'boolean'
          ? p.seo.robotsIndex
          : def.seo.robotsIndex,
      sitemapIncludeProducts:
        typeof p.seo?.sitemapIncludeProducts === 'boolean'
          ? p.seo.sitemapIncludeProducts
          : def.seo.sitemapIncludeProducts,
      sitemapIncludePages:
        typeof p.seo?.sitemapIncludePages === 'boolean'
          ? p.seo.sitemapIncludePages
          : def.seo.sitemapIncludePages,
      sitemapIncludeBlog:
        typeof p.seo?.sitemapIncludeBlog === 'boolean'
          ? p.seo.sitemapIncludeBlog
          : def.seo.sitemapIncludeBlog,
    },
    marketing: {
      activeCampaignEnabled:
        typeof p.marketing?.activeCampaignEnabled === 'boolean'
          ? p.marketing.activeCampaignEnabled
          : def.marketing.activeCampaignEnabled,
      activeCampaignBadge:
        p.marketing?.activeCampaignBadge !== undefined
          ? sanitizeText(p.marketing.activeCampaignBadge, 80)
          : def.marketing.activeCampaignBadge,
      activeCampaignTitle:
        p.marketing?.activeCampaignTitle !== undefined
          ? sanitizeText(p.marketing.activeCampaignTitle, 160)
          : def.marketing.activeCampaignTitle,
      activeCampaignSubtitle:
        p.marketing?.activeCampaignSubtitle !== undefined
          ? sanitizeText(p.marketing.activeCampaignSubtitle, 320)
          : def.marketing.activeCampaignSubtitle,
      activeCampaignCta:
        p.marketing?.activeCampaignCta !== undefined
          ? sanitizeText(p.marketing.activeCampaignCta, 60)
          : def.marketing.activeCampaignCta,
      activeCampaignCode:
        p.marketing?.activeCampaignCode !== undefined
          ? sanitizeText(p.marketing.activeCampaignCode, 40)
          : def.marketing.activeCampaignCode,
      specialOfferProductIds: Array.isArray(p.marketing?.specialOfferProductIds)
        ? p.marketing.specialOfferProductIds
            .map((id) => Number(id))
            .filter((id) => Number.isFinite(id) && id > 0)
        : [],
    },
    storeSettings: {
      currencyLabel:
        sanitizeText(p.storeSettings?.currencyLabel, 30) ||
        def.storeSettings.currencyLabel,
      currencyCode:
        p.storeSettings?.currencyCode === 'IRR' ||
        p.storeSettings?.currencyCode === 'USD' ||
        p.storeSettings?.currencyCode === 'IRT'
          ? p.storeSettings.currencyCode
          : def.storeSettings.currencyCode,
      taxEnabled:
        typeof p.storeSettings?.taxEnabled === 'boolean'
          ? p.storeSettings.taxEnabled
          : def.storeSettings.taxEnabled,
      taxRatePercent: Number.isFinite(Number(p.storeSettings?.taxRatePercent))
        ? Math.min(35, Math.max(0, Number(p.storeSettings?.taxRatePercent)))
        : def.storeSettings.taxRatePercent,
      taxId:
        p.storeSettings?.taxId !== undefined
          ? sanitizeText(p.storeSettings.taxId, 60)
          : def.storeSettings.taxId,
      freeShippingThreshold: Number.isFinite(
        Number(p.storeSettings?.freeShippingThreshold)
      )
        ? Math.max(0, Number(p.storeSettings?.freeShippingThreshold))
        : def.storeSettings.freeShippingThreshold,
      contactEmail:
        p.storeSettings?.contactEmail !== undefined
          ? sanitizeText(p.storeSettings.contactEmail, 120)
          : def.storeSettings.contactEmail,
      shippingMethods:
        Array.isArray(p.storeSettings?.shippingMethods)
          ? p.storeSettings.shippingMethods.map((sm, idx) => ({
              id: sanitizeText(sm?.id, 40) || `ship-${idx}`,
              name: sanitizeText(sm?.name, 100) || 'روش ارسال',
              cost: Math.max(0, Math.round(Number(sm?.cost ?? 0))),
              estimatedDays: sanitizeText(sm?.estimatedDays, 60) || '۲ روز کاری',
              enabled: sm?.enabled !== false,
            }))
          : structuredClone(def.storeSettings.shippingMethods),
      paymentGateways:
        Array.isArray(p.storeSettings?.paymentGateways)
          ? p.storeSettings.paymentGateways.map((pg, idx) => ({
              id: sanitizeText(pg?.id, 40) || `gw-${idx}`,
              name: sanitizeText(pg?.name, 100) || 'درگاه پرداخت',
              provider: pg?.provider || 'cod',
              enabled: pg?.enabled !== false,
              sandbox: Boolean(pg?.sandbox),
              merchantLabel: sanitizeText(pg?.merchantLabel, 80) || '',
            }))
          : structuredClone(def.storeSettings.paymentGateways),
      emailNotifications: {
        onOrder:
          typeof p.storeSettings?.emailNotifications?.onOrder === 'boolean'
            ? p.storeSettings.emailNotifications.onOrder
            : def.storeSettings.emailNotifications.onOrder,
        onShipping:
          typeof p.storeSettings?.emailNotifications?.onShipping === 'boolean'
            ? p.storeSettings.emailNotifications.onShipping
            : def.storeSettings.emailNotifications.onShipping,
        onLowStock:
          typeof p.storeSettings?.emailNotifications?.onLowStock === 'boolean'
            ? p.storeSettings.emailNotifications.onLowStock
            : def.storeSettings.emailNotifications.onLowStock,
        adminEmail:
          p.storeSettings?.emailNotifications?.adminEmail !== undefined
            ? sanitizeText(p.storeSettings.emailNotifications.adminEmail, 120)
            : def.storeSettings.emailNotifications.adminEmail,
      },
      smsNotifications: {
        enabled:
          typeof p.storeSettings?.smsNotifications?.enabled === 'boolean'
            ? p.storeSettings.smsNotifications.enabled
            : def.storeSettings.smsNotifications.enabled,
        senderNumber:
          p.storeSettings?.smsNotifications?.senderNumber !== undefined
            ? sanitizeText(p.storeSettings.smsNotifications.senderNumber, 30)
            : def.storeSettings.smsNotifications.senderNumber,
        onOrder:
          typeof p.storeSettings?.smsNotifications?.onOrder === 'boolean'
            ? p.storeSettings.smsNotifications.onOrder
            : def.storeSettings.smsNotifications.onOrder,
        onShipping:
          typeof p.storeSettings?.smsNotifications?.onShipping === 'boolean'
            ? p.storeSettings.smsNotifications.onShipping
            : def.storeSettings.smsNotifications.onShipping,
      },
      termsAndConditions:
        p.storeSettings?.termsAndConditions !== undefined
          ? sanitizeText(p.storeSettings.termsAndConditions, 3000)
          : def.storeSettings.termsAndConditions,
      maintenanceMode: Boolean(p.storeSettings?.maintenanceMode),
    },
  };
}

export function validateSiteConfigUrls(
  raw: unknown
): { ok: true; data: SiteConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'فرمت تنظیمات سایت نامعتبر است.' };
  }
  const input = raw as Partial<SiteConfig>;

  if (input.brand?.logoUrl && !isSafeImageUrl(input.brand.logoUrl)) {
    return { ok: false, error: 'آدرس لوگوی واردشده معتبر یا ایمن نیست.' };
  }
  if (
    input.heroes?.modernHero?.image &&
    !isSafeImageUrl(input.heroes.modernHero.image)
  ) {
    return { ok: false, error: 'آدرس تصویر بنر مدرن معتبر نیست.' };
  }
  if (
    input.heroes?.decorativeHero?.image &&
    !isSafeImageUrl(input.heroes.decorativeHero.image)
  ) {
    return { ok: false, error: 'آدرس تصویر بنر دکوراتیو معتبر نیست.' };
  }
  if (Array.isArray(input.heroes?.classicSlides)) {
    for (const s of input.heroes.classicSlides) {
      if (s?.image && !isSafeImageUrl(s.image)) {
        return { ok: false, error: 'یکی از تصاویر اسلایدر کلاسیک معتبر نیست.' };
      }
    }
  }
  if (Array.isArray(input.heroes?.bentoItems)) {
    for (const b of input.heroes.bentoItems) {
      if (b?.image && !isSafeImageUrl(b.image)) {
        return { ok: false, error: 'یکی از تصاویر کارت‌های بنتو معتبر نیست.' };
      }
    }
  }

  return { ok: true, data: mergeWithDefaultSiteConfig(input) };
}

export function mapDbRowToProduct(row: Record<string, unknown>): Product {
  const colors = Array.isArray(row.colors)
    ? (row.colors as ProductColor[])
    : [];
  const stockQty =
    row.stock_qty !== undefined && row.stock_qty !== null
      ? Number(row.stock_qty)
      : row.in_stock === false
      ? 0
      : 25;

  return {
    id: Number(row.id),
    title: String(row.title || ''),
    slug: row.slug ? String(row.slug) : undefined,
    category: String(row.category || ''),
    categorySlug: String(row.category_slug || ''),
    subcategory: row.subcategory ? String(row.subcategory) : undefined,
    price: Number(row.price || 0),
    oldPrice:
      row.old_price !== null && row.old_price !== undefined
        ? Number(row.old_price)
        : undefined,
    rating: Number(row.rating ?? 5),
    reviewsCount: Number(row.reviews_count ?? 0),
    sku: String(row.sku || ''),
    badge: row.badge ? String(row.badge) : undefined,
    image: row.image_url ? String(row.image_url) : undefined,
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : [],
    visualVariant: (ALLOWED_VISUAL_VARIANTS.includes(
      row.visual_variant as ProductVisualVariant
    )
      ? row.visual_variant
      : 'photo') as ProductVisualVariant,
    description: String(row.description || ''),
    volume: String(row.volume || ''),
    coverage: String(row.coverage || ''),
    dryingTime: String(row.drying_time || ''),
    finishType: String(row.finish_type || ''),
    colors:
      colors.length > 0
        ? colors
        : [{ name: 'استاندارد مولینو', hex: '#849178', ral: 'RAL 6011' }],
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    attributes: Array.isArray(row.attributes)
      ? (row.attributes as ProductAttribute[])
      : [],
    inStock: row.in_stock !== false,
    stockQty,
    lowStockThreshold:
      row.low_stock_threshold !== undefined && row.low_stock_threshold !== null
        ? Number(row.low_stock_threshold)
        : 5,
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isActive: row.is_active !== false,
    seoTitle: row.seo_title ? String(row.seo_title) : undefined,
    seoDescription: row.seo_description ? String(row.seo_description) : undefined,
    canonicalUrl: row.canonical_url ? String(row.canonical_url) : undefined,
    noIndex: Boolean(row.no_index),
  };
}
