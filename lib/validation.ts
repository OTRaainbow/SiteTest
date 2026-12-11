import type {
  Product,
  ProductColor,
  ProductVisualVariant,
  SiteConfig,
} from '@/types/cms';
import { DEFAULT_SITE_CONFIG } from '@/data/defaultConfig';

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
    // Cap inline data URIs at ~1.2MB for database cleanliness
    return trimmed.length <= 1_600_000;
  }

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

export function isValidHex(value: unknown): boolean {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value.trim());
}

export interface ValidatedProductPayload {
  id?: number;
  title: string;
  category: string;
  categorySlug: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  sku: string;
  badge?: string;
  image?: string;
  visualVariant: ProductVisualVariant;
  description: string;
  volume: string;
  coverage: string;
  dryingTime: string;
  finishType: string;
  colors: ProductColor[];
  inStock: boolean;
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

  const image = sanitizeText(input.image, 1_600_000);
  if (image && !isSafeImageUrl(image)) {
    return {
      ok: false,
      error: 'آدرس تصویر معتبر نیست. از لینک https یا تصویر استاندارد استفاده کنید.',
    };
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

  const badge = sanitizeText(input.badge, 60) || undefined;
  const idNum =
    input.id !== undefined && input.id !== null ? Number(input.id) : undefined;

  return {
    ok: true,
    data: {
      id: idNum && Number.isFinite(idNum) && idNum > 0 ? Math.round(idNum) : undefined,
      title,
      category: category || 'رنگ ساختمانی',
      categorySlug,
      price,
      oldPrice,
      rating,
      reviewsCount,
      sku: sku || `MLN-${Date.now().toString().slice(-4)}`,
      badge,
      image: image || undefined,
      visualVariant,
      description: sanitizeText(input.description, 1500),
      volume: sanitizeText(input.volume, 120),
      coverage: sanitizeText(input.coverage, 120),
      dryingTime: sanitizeText(input.dryingTime, 120),
      finishType: sanitizeText(input.finishType, 120),
      colors,
      inStock: input.inStock !== false,
    },
  };
}

export function mergeWithDefaultSiteConfig(partial: unknown): SiteConfig {
  if (!partial || typeof partial !== 'object') {
    return structuredClone(DEFAULT_SITE_CONFIG);
  }
  const p = partial as Partial<SiteConfig>;
  const def = DEFAULT_SITE_CONFIG;

  return {
    brand: {
      siteName: sanitizeText(p.brand?.siteName, 120) || def.brand.siteName,
      wordmark: sanitizeText(p.brand?.wordmark, 60) || def.brand.wordmark,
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
      logoAlt: sanitizeText(p.brand?.logoAlt, 120) || def.brand.logoAlt,
      browserTitle:
        sanitizeText(p.brand?.browserTitle, 140) || def.brand.browserTitle,
      metaDescription:
        sanitizeText(p.brand?.metaDescription, 300) || def.brand.metaDescription,
      contactPhone:
        sanitizeText(p.brand?.contactPhone, 40) || def.brand.contactPhone,
    },
    announcement: {
      enabled:
        typeof p.announcement?.enabled === 'boolean'
          ? p.announcement.enabled
          : def.announcement.enabled,
      text: sanitizeText(p.announcement?.text, 160) || def.announcement.text,
      highlightText:
        sanitizeText(p.announcement?.highlightText, 80) ||
        def.announcement.highlightText,
      suffixText:
        sanitizeText(p.announcement?.suffixText, 120) ||
        def.announcement.suffixText,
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
      classicSlides:
        Array.isArray(p.heroes?.classicSlides) &&
        p.heroes.classicSlides.length > 0
          ? p.heroes.classicSlides.map((s, idx) => {
              const fb = def.heroes.classicSlides[idx % def.heroes.classicSlides.length];
              return {
                kicker: sanitizeText(s?.kicker, 120) || fb.kicker,
                title: sanitizeText(s?.title, 180) || fb.title,
                subtitle: sanitizeText(s?.subtitle, 400) || fb.subtitle,
                cta: sanitizeText(s?.cta, 60) || fb.cta,
                image:
                  s?.image && isSafeImageUrl(s.image) ? s.image.trim() : fb.image,
              };
            })
          : def.heroes.classicSlides,
      bentoItems:
        Array.isArray(p.heroes?.bentoItems) && p.heroes.bentoItems.length > 0
          ? p.heroes.bentoItems.map((b, idx) => {
              const fb = def.heroes.bentoItems[idx % def.heroes.bentoItems.length];
              return {
                title: sanitizeText(b?.title, 140) || fb.title,
                subtitle: sanitizeText(b?.subtitle, 220) || fb.subtitle,
                catId: sanitizeText(b?.catId, 80) || fb.catId,
                tag: sanitizeText(b?.tag, 80) || fb.tag,
                image:
                  b?.image && isSafeImageUrl(b.image) ? b.image.trim() : fb.image,
              };
            })
          : def.heroes.bentoItems,
      modernHero: {
        kicker:
          sanitizeText(p.heroes?.modernHero?.kicker, 120) ||
          def.heroes.modernHero.kicker,
        title:
          sanitizeText(p.heroes?.modernHero?.title, 180) ||
          def.heroes.modernHero.title,
        subtitle:
          sanitizeText(p.heroes?.modernHero?.subtitle, 400) ||
          def.heroes.modernHero.subtitle,
        ctaText:
          sanitizeText(p.heroes?.modernHero?.ctaText, 60) ||
          def.heroes.modernHero.ctaText,
        image:
          p.heroes?.modernHero?.image &&
          isSafeImageUrl(p.heroes.modernHero.image)
            ? p.heroes.modernHero.image.trim()
            : def.heroes.modernHero.image,
        quickCategories:
          Array.isArray(p.heroes?.modernHero?.quickCategories) &&
          p.heroes.modernHero.quickCategories.length > 0
            ? p.heroes.modernHero.quickCategories.map((qc, idx) => {
                const fb =
                  def.heroes.modernHero.quickCategories[
                    idx % def.heroes.modernHero.quickCategories.length
                  ];
                return {
                  title: sanitizeText(qc?.title, 100) || fb.title,
                  catId: sanitizeText(qc?.catId, 80) || fb.catId,
                  image:
                    qc?.image && isSafeImageUrl(qc.image)
                      ? qc.image.trim()
                      : fb.image,
                };
              })
            : def.heroes.modernHero.quickCategories,
      },
      decorativeHero: {
        kicker:
          sanitizeText(p.heroes?.decorativeHero?.kicker, 120) ||
          def.heroes.decorativeHero.kicker,
        title:
          sanitizeText(p.heroes?.decorativeHero?.title, 180) ||
          def.heroes.decorativeHero.title,
        subtitle:
          sanitizeText(p.heroes?.decorativeHero?.subtitle, 400) ||
          def.heroes.decorativeHero.subtitle,
        ctaText:
          sanitizeText(p.heroes?.decorativeHero?.ctaText, 60) ||
          def.heroes.decorativeHero.ctaText,
        image:
          p.heroes?.decorativeHero?.image &&
          isSafeImageUrl(p.heroes.decorativeHero.image)
            ? p.heroes.decorativeHero.image.trim()
            : def.heroes.decorativeHero.image,
      },
      featuredProductId:
        Number.isFinite(Number(p.heroes?.featuredProductId)) &&
        Number(p.heroes?.featuredProductId) > 0
          ? Number(p.heroes?.featuredProductId)
          : def.heroes.featuredProductId,
    },
    categories:
      Array.isArray(p.categories) && p.categories.length > 0
        ? p.categories
            .map((c) => ({
              id: sanitizeText(c?.id, 80),
              name: sanitizeText(c?.name, 100),
              count: Math.max(0, Math.round(Number(c?.count ?? 0))),
            }))
            .filter((c) => c.id && c.name)
        : def.categories,
    ralPalettes:
      Array.isArray(p.ralPalettes) && p.ralPalettes.length > 0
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
        : def.ralPalettes,
    footer: {
      aboutText: sanitizeText(p.footer?.aboutText, 500) || def.footer.aboutText,
      address: sanitizeText(p.footer?.address, 250) || def.footer.address,
      phone: sanitizeText(p.footer?.phone, 40) || def.footer.phone,
      newsletterTitle:
        sanitizeText(p.footer?.newsletterTitle, 120) ||
        def.footer.newsletterTitle,
      newsletterDesc:
        sanitizeText(p.footer?.newsletterDesc, 250) ||
        def.footer.newsletterDesc,
      copyrightText:
        sanitizeText(p.footer?.copyrightText, 180) || def.footer.copyrightText,
      servicePillars:
        Array.isArray(p.footer?.servicePillars) &&
        p.footer.servicePillars.length > 0
          ? p.footer.servicePillars.slice(0, 6).map((sp, idx) => {
              const fb =
                def.footer.servicePillars[idx % def.footer.servicePillars.length];
              return {
                title: sanitizeText(sp?.title, 100) || fb.title,
                desc: sanitizeText(sp?.desc, 220) || fb.desc,
              };
            })
          : def.footer.servicePillars,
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
  return {
    id: Number(row.id),
    title: String(row.title || ''),
    category: String(row.category || ''),
    categorySlug: String(row.category_slug || ''),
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
    inStock: row.in_stock !== false,
  };
}
