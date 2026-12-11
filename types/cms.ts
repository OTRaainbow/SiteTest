import type {
  Product,
  ProductAttribute,
  ProductColor,
  ProductVisualVariant,
  ColorPaletteSwatch,
} from '@/data/products';
import type { NavMenuItem, StoreSettingsConfig, MarketingSettingsConfig, SeoSettingsConfig } from '@/types/admin';

export type {
  Product,
  ProductAttribute,
  ProductColor,
  ProductVisualVariant,
  ColorPaletteSwatch,
};

export interface CategoryItem {
  id: string;
  name: string;
  count: number;
  parentId?: string;
  subcategories?: string[];
}

export interface BrandSettings {
  siteName: string;
  wordmark: string;
  logoMode: 'wordmark' | 'image' | 'both';
  logoUrl: string;
  logoAlt: string;
  browserTitle: string;
  metaDescription: string;
  contactPhone: string;
}

export interface AnnouncementSettings {
  enabled: boolean;
  text: string;
  highlightText: string;
  suffixText: string;
  showPhone: boolean;
  showAccountLink: boolean;
}

export interface ClassicHeroSlide {
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  image: string;
}

export interface BentoCardItem {
  title: string;
  subtitle: string;
  catId: string;
  tag: string;
  image: string;
}

export interface ModernQuickCategory {
  title: string;
  catId: string;
  image: string;
}

export interface HeroSettings {
  classicSlides: ClassicHeroSlide[];
  bentoItems: BentoCardItem[];
  modernHero: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaText: string;
    image: string;
    quickCategories: ModernQuickCategory[];
  };
  decorativeHero: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaText: string;
    image: string;
  };
  featuredProductId: number;
}

export interface ServicePillar {
  title: string;
  desc: string;
}

export interface FooterSettings {
  aboutText: string;
  address: string;
  phone: string;
  newsletterTitle: string;
  newsletterDesc: string;
  copyrightText: string;
  servicePillars: ServicePillar[];
}

export interface NavigationSettings {
  headerLinks: NavMenuItem[];
  footerLinks: NavMenuItem[];
}

export interface SiteConfig {
  brand: BrandSettings;
  announcement: AnnouncementSettings;
  heroes: HeroSettings;
  categories: CategoryItem[];
  ralPalettes: ColorPaletteSwatch[];
  footer: FooterSettings;
  navigation: NavigationSettings;
  seo: SeoSettingsConfig;
  marketing: MarketingSettingsConfig;
  storeSettings: StoreSettingsConfig;
}

export interface StorefrontPayload {
  config: SiteConfig;
  products: Product[];
  source: 'supabase' | 'error' | 'memory-preview' | 'default';
  supabaseConfigured: boolean;
  tablesReady: boolean;
  needsSeed: boolean;
  dbConnected: boolean;
  dbError?: string;
  checkedAt?: string;
}
