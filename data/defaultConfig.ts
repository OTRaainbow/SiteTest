import { CATEGORIES, COLOR_PALETTES, STUDIO_MEDIA } from '@/data/products';
import type { SiteConfig } from '@/types/cms';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brand: {
    siteName: 'فروشگاه تخصصی رنگ مولینو',
    wordmark: 'molino',
    logoMode: 'wordmark',
    logoUrl: '',
    logoAlt: 'لوگوی فروشگاه رنگ مولینو',
    browserTitle: 'قالب فروشگاه رنگ مولینو | Molino Paint Store',
    metaDescription:
      'گالری تخصصی رنگ‌های معماری، پوشش‌های صنعتی اپوکسی و محاسبه‌گر متراژ رنگ مولینو',
    contactPhone: '021-7218202',
  },
  announcement: {
    enabled: true,
    text: 'ارسال رایگان سفارش‌های بالای',
    highlightText: '۷۰۰,۰۰۰ تومان',
    suffixText: 'به سراسر کشور',
    showPhone: true,
    showAccountLink: true,
  },
  heroes: {
    classicSlides: [
      {
        kicker: 'مجموعه معماری · ۱۲ فام منتخب',
        title: 'پوشش‌های مات و معدنی برای فضاهای آرام',
        subtitle:
          'فرمولاسیون پایه آب بدون بو با پیگمنت‌های مقاوم در برابر نور و قابلیت شستشوی کامل برای دیوارهای مسکونی و گالری‌ها.',
        cta: 'مشاهده کاتالوگ محصولات',
        image: STUDIO_MEDIA.heroArchitectural,
      },
      {
        kicker: 'پوشش‌های صنعتی · اپوکسی دوجزئی',
        title: 'مقاومت مهندسی در برابر سایش و حلال‌ها',
        subtitle:
          'سیستم‌های خودتراز پلی‌آمین بدون درز برای کف‌های کارگاهی، پارکینگ‌ها و محیط‌های صنعتی پرتردد.',
        cta: 'بررسی رزین‌های اپوکسی',
        image: STUDIO_MEDIA.epoxyCoating,
      },
      {
        kicker: 'ابزارهای دقیق اجرا · دست‌ساز',
        title: 'کنترل بی‌نقص لبه‌ها و بافت یکنواخت',
        subtitle:
          'قلم‌موهای چوب راش و غلطک‌های میکروفایبر با تراکم بالا جهت اجرای تمیز رنگ‌های اکریلیک و آلکیدی.',
        cta: 'مشاهده ابزارهای نقاشی',
        image: STUDIO_MEDIA.rollerBrush,
      },
    ],
    bentoItems: [
      {
        title: 'رنگ‌های صنعتی و اپوکسی کف',
        subtitle: 'پوشش‌های دوجزئی مقاوم در برابر فشار و حلال',
        catId: 'industrial-epoxy',
        tag: 'مشاهده کاتالوگ اپوکسی',
        image: STUDIO_MEDIA.epoxyCoating,
      },
      {
        title: 'رنگ چوب، آلکیدی و براق',
        subtitle: 'رزین‌های محافظتی با فیلتر UV و جلای آینه‌ای',
        catId: 'oil-paint',
        tag: 'مشاهده رنگ‌های روغنی',
        image: STUDIO_MEDIA.alkydEnamel,
      },
      {
        title: 'پوشش‌های مات ساختمانی',
        subtitle: 'اکریلیک پایه آب بی‌بو با قابلیت شستشوی کامل',
        catId: 'architectural-paint',
        tag: 'مشاهده رنگ‌های اکریلیک',
        image: STUDIO_MEDIA.acrylicPaint,
      },
    ],
    modernHero: {
      kicker: 'کالکشن معماری · رنگ‌های معدنی و صنعتی',
      title: 'مولینو؛ مرجع تخصصی فام و پوشش سطوح مدرن',
      subtitle:
        'پیگمنت‌های خالص اروپایی با ثبات نوری طولانی‌مدت و دسترسی دقیق به استانداردهای رنگی RAL برای معماران و پروژه‌های ساختمانی.',
      ctaText: 'مشاهده مجموعه محصولات',
      image: STUDIO_MEDIA.heroArchitectural,
      quickCategories: [
        {
          title: 'رنگ‌های اکریلیک مات',
          catId: 'architectural-paint',
          image: STUDIO_MEDIA.acrylicPaint,
        },
        {
          title: 'اسپری حرارتی ۶۰۰ درجه',
          catId: 'spray-paint',
          image: STUDIO_MEDIA.sprayCan,
        },
        {
          title: 'غلطک و قلم‌موهای راش',
          catId: 'tools-brushes',
          image: STUDIO_MEDIA.rollerBrush,
        },
        {
          title: 'پوشش اپوکسی صنعتی',
          catId: 'industrial-epoxy',
          image: STUDIO_MEDIA.epoxyCoating,
        },
      ],
    },
    decorativeHero: {
      kicker: 'طراحی داخلی · بافت‌های معدنی و مخملی',
      title: 'تعادل نور و رنگ در فضاهای مسکونی معاصر',
      subtitle:
        'پالت‌های رنگی مولینو بر پایه نور طبیعی صبح و عصر طراحی شده‌اند تا بدون ایجاد بازتاب زننده، عمق و آرامش سطح دیوارها را حفظ کنند.',
      ctaText: 'خرید رنگ‌های دکوراتیو',
      image: STUDIO_MEDIA.heroArchitectural,
    },
    featuredProductId: 1,
  },
  categories: CATEGORIES.map((c) => ({
    ...c,
    subcategories:
      c.id === 'architectural-paint'
        ? ['اکریلیک داخلی', 'نمای سیلیکونی']
        : c.id === 'industrial-epoxy'
        ? ['اپوکسی کف', 'ضدخوردگی']
        : [],
  })),
  ralPalettes: COLOR_PALETTES,
  footer: {
    aboutText:
      'خانه تخصصی رنگ‌های معماری، پوشش‌های صنعتی اپوکسی و ابزارآلات دقیق نقاشی با ترکیب کامپیوتری شیدهای استاندارد RAL.',
    address: 'تهران، خیابان سهروردی شمالی، کوچه نقاشان، پلاک ۲۴',
    phone: '021-7218202',
    newsletterTitle: 'خبرنامه کالیته‌های فصلی',
    newsletterDesc: 'معرفی رنگ‌های ترند معماری و راهنمای اجرای پوشش‌های نانو.',
    copyrightText: '© ۱۴۰۵ فروشگاه تخصصی رنگ مولینو. کلیه حقوق محفوظ است.',
    servicePillars: [
      {
        title: 'ارسال ایمن پروژه‌ای',
        desc: 'بسته‌بندی مقاوم و حمل تخصصی گالن‌ها به سراسر کشور',
      },
      {
        title: 'مشاوره فنی متراژ و فام',
        desc: 'تطبیق دقیق رنگ دیوار با نور محیط و محاسبه مصرف',
      },
      {
        title: 'ضمانت اصالت و استاندارد',
        desc: 'فرمولاسیون پایه آب و صنعتی با گواهی استاندارد ملی',
      },
      {
        title: 'تضمین تطابق کد RAL',
        desc: 'بازبینی دقیق فام ساخته‌شده پیش از ارسال نهایی',
      },
    ],
  },
  navigation: {
    headerLinks: [
      {
        id: 'nav-catalog',
        label: 'کاتالوگ محصولات',
        href: '#products-section',
        type: 'anchor',
        visible: true,
      },
      {
        id: 'nav-ral',
        label: 'استودیو رنگ RAL',
        href: '#ral-modal',
        type: 'modal',
        visible: true,
      },
      {
        id: 'nav-calc',
        label: 'محاسبه‌گر متراژ',
        href: '#studio-tools-section',
        type: 'anchor',
        visible: true,
      },
      {
        id: 'nav-blog',
        label: 'مجله و آموزش',
        href: '/blog',
        type: 'blog',
        visible: true,
      },
      {
        id: 'nav-about',
        label: 'درباره ما',
        href: '/pages/about-us',
        type: 'page',
        targetSlug: 'about-us',
        visible: true,
      },
    ],
    footerLinks: [
      {
        id: 'f-about',
        label: 'درباره مولینو',
        href: '/pages/about-us',
        type: 'page',
        targetSlug: 'about-us',
        visible: true,
      },
      {
        id: 'f-contact',
        label: 'تماس با ما و پشتیبانی',
        href: '/pages/contact-us',
        type: 'page',
        targetSlug: 'contact-us',
        visible: true,
      },
      {
        id: 'f-faq',
        label: 'پرسش‌های متداول',
        href: '/pages/faq',
        type: 'page',
        targetSlug: 'faq',
        visible: true,
      },
      {
        id: 'f-blog',
        label: 'مقالات فنی رنگ و پوشش',
        href: '/blog',
        type: 'blog',
        visible: true,
      },
    ],
  },
  seo: {
    siteUrl: 'https://molino-paint.vercel.app',
    defaultOgImage: STUDIO_MEDIA.heroArchitectural,
    canonicalBase: 'https://molino-paint.vercel.app',
    robotsIndex: true,
    sitemapIncludeProducts: true,
    sitemapIncludePages: true,
    sitemapIncludeBlog: true,
  },
  marketing: {
    activeCampaignEnabled: true,
    activeCampaignBadge: 'جشنواره پروژه‌های پاییزی',
    activeCampaignTitle: '۱۵٪ تخفیف ویژه سفارش‌های معماری و ابزار اجرا',
    activeCampaignSubtitle:
      'با ثبت کد تخفیف MOLINO روی سبدهای بالای ۳۰۰ هزار تومان از ارسال ایمن و محاسبه دقیق RAL بهره‌مند شوید.',
    activeCampaignCta: 'استفاده از کد تخفیف',
    activeCampaignCode: 'MOLINO',
    specialOfferProductIds: [1, 3, 7],
  },
  storeSettings: {
    currencyLabel: 'تومان',
    currencyCode: 'IRT',
    taxEnabled: true,
    taxRatePercent: 10,
    taxId: 'MLN-4109823411',
    freeShippingThreshold: 700000,
    contactEmail: 'support@molino-paint.ir',
    shippingMethods: [
      {
        id: 'tehran-express',
        name: 'پیک تخصصی تهران (ارسال همان‌روز)',
        cost: 65000,
        estimatedDays: '۱ روز کاری',
        enabled: true,
      },
      {
        id: 'iran-freight',
        name: 'باربری و تیپاکس سراسری گالن‌های رنگ',
        cost: 95000,
        estimatedDays: '۲ تا ۴ روز کاری',
        enabled: true,
      },
      {
        id: 'warehouse-pickup',
        name: 'تحویل حضوری از انبار سهروردی',
        cost: 0,
        estimatedDays: 'آماده در ۲ ساعت',
        enabled: true,
      },
    ],
    paymentGateways: [
      {
        id: 'cod',
        name: 'پرداخت در محل / کارت‌خوان سیار',
        provider: 'cod',
        enabled: true,
        sandbox: false,
        merchantLabel: 'تحویل در محل یا باربری',
      },
      {
        id: 'zarinpal',
        name: 'درگاه پرداخت اینترنتی زرین‌پال',
        provider: 'zarinpal',
        enabled: true,
        sandbox: true,
        merchantLabel: 'Zarinpal Sandbox',
      },
      {
        id: 'saman',
        name: 'درگاه پرداخت بانک سامان (سپ)',
        provider: 'saman',
        enabled: false,
        sandbox: true,
        merchantLabel: 'SEP Test Terminal',
      },
    ],
    emailNotifications: {
      onOrder: true,
      onShipping: true,
      onLowStock: true,
      adminEmail: 'orders@molino-paint.ir',
    },
    smsNotifications: {
      enabled: true,
      senderNumber: '3000884400',
      onOrder: true,
      onShipping: true,
    },
    termsAndConditions:
      'تمامی سفارش‌های ترکیب کامپیوتری فام RAL پس از تایید کد رنگ با کارشناس آزمایشگاه تولید و در بسته‌بندی ضدضربه ارسال می‌شوند.',
    maintenanceMode: false,
  },
};

export const CLEAN_BASE_SITE_CONFIG: SiteConfig = {
  brand: {
    siteName: 'فروشگاه تخصصی رنگ مولینو',
    wordmark: 'molino',
    logoMode: 'wordmark',
    logoUrl: '',
    logoAlt: 'لوگوی فروشگاه مولینو',
    browserTitle: 'فروشگاه تخصصی رنگ مولینو | Molino',
    metaDescription: 'فروشگاه تخصصی رنگ‌های معماری، پوشش‌های صنعتی و ابزار اجرا',
    contactPhone: '',
  },
  announcement: {
    enabled: false,
    text: '',
    highlightText: '',
    suffixText: '',
    showPhone: false,
    showAccountLink: true,
  },
  heroes: {
    classicSlides: [],
    bentoItems: [],
    modernHero: {
      kicker: '',
      title: '',
      subtitle: '',
      ctaText: 'مشاهده کاتالوگ محصولات',
      image: '',
      quickCategories: [],
    },
    decorativeHero: {
      kicker: '',
      title: '',
      subtitle: '',
      ctaText: 'مشاهده کاتالوگ محصولات',
      image: '',
    },
    featuredProductId: 0,
  },
  categories: CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    count: 0,
    subcategories: [],
  })),
  ralPalettes: [],
  footer: {
    aboutText: '',
    address: '',
    phone: '',
    newsletterTitle: 'خبرنامه فروشگاه',
    newsletterDesc: '',
    copyrightText: '© فروشگاه تخصصی رنگ مولینو. کلیه حقوق محفوظ است.',
    servicePillars: [],
  },
  navigation: {
    headerLinks: [
      {
        id: 'nav-catalog',
        label: 'کاتالوگ محصولات',
        href: '#products-section',
        type: 'anchor',
        visible: true,
      },
      {
        id: 'nav-ral',
        label: 'استودیو رنگ RAL',
        href: '#ral-modal',
        type: 'modal',
        targetSlug: 'ral-studio',
        visible: true,
      },
      {
        id: 'nav-calc',
        label: 'محاسبه‌گر متراژ',
        href: '#studio-tools-section',
        type: 'anchor',
        visible: true,
      },
      {
        id: 'nav-blog',
        label: 'مجله و آموزش',
        href: '/blog',
        type: 'blog',
        visible: true,
      },
    ],
    footerLinks: [
      {
        id: 'f-blog',
        label: 'مجله و مقالات فنی',
        href: '/blog',
        type: 'blog',
        visible: true,
      },
    ],
  },
  seo: {
    siteUrl: '',
    defaultOgImage: '',
    canonicalBase: '',
    robotsIndex: true,
    sitemapIncludeProducts: true,
    sitemapIncludePages: true,
    sitemapIncludeBlog: true,
  },
  marketing: {
    activeCampaignEnabled: false,
    activeCampaignBadge: '',
    activeCampaignTitle: '',
    activeCampaignSubtitle: '',
    activeCampaignCta: 'استفاده از کد تخفیف',
    activeCampaignCode: '',
    specialOfferProductIds: [],
  },
  storeSettings: {
    currencyLabel: 'تومان',
    currencyCode: 'IRT',
    taxEnabled: false,
    taxRatePercent: 10,
    taxId: '',
    freeShippingThreshold: 0,
    contactEmail: '',
    shippingMethods: [
      {
        id: 'standard-shipping',
        name: 'ارسال استاندارد فروشگاه',
        cost: 0,
        estimatedDays: '۲ تا ۴ روز کاری',
        enabled: true,
      },
    ],
    paymentGateways: [
      {
        id: 'cod',
        name: 'پرداخت در محل',
        provider: 'cod',
        enabled: true,
        sandbox: false,
        merchantLabel: 'تحویل در محل',
      },
    ],
    emailNotifications: {
      onOrder: false,
      onShipping: false,
      onLowStock: false,
      adminEmail: '',
    },
    smsNotifications: {
      enabled: false,
      senderNumber: '',
      onOrder: false,
      onShipping: false,
    },
    termsAndConditions: '',
    maintenanceMode: false,
  },
};

