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
  categories: CATEGORIES,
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
};
