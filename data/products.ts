import heroArchitecturalImg from '@/src/assets/images/hero_architectural_paint_1796946311684.jpg';
import acrylicPaintImg from '@/src/assets/images/product_acrylic_paint_1796946313054.jpg';
import alkydEnamelImg from '@/src/assets/images/product_alkyd_enamel_1796946311507.jpg';
import epoxyCoatingImg from '@/src/assets/images/product_epoxy_coating_1796946311868.jpg';
import sprayCanImg from '@/src/assets/images/product_spray_can_1796946311877.jpg';
import rollerBrushImg from '@/src/assets/images/product_roller_brush_1796946312413.jpg';

export type ProductVisualVariant = 'photo' | 'brush' | 'insulation' | 'solvent';

export interface ProductColor {
  name: string;
  hex: string;
  ral?: string;
}

export interface ProductAttribute {
  name: string;
  values: string[];
}

export interface Product {
  id: number;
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
  stockQty?: number;
  lowStockThreshold?: number;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isActive?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

export interface ColorPaletteSwatch {
  name: string;
  ral: string;
  hex: string;
  category: string;
  lrv: number;
  finish: string;
  notes: string;
}

export const STUDIO_MEDIA = {
  heroArchitectural: heroArchitecturalImg.src,
  acrylicPaint: acrylicPaintImg.src,
  alkydEnamel: alkydEnamelImg.src,
  epoxyCoating: epoxyCoatingImg.src,
  sprayCan: sprayCanImg.src,
  rollerBrush: rollerBrushImg.src,
};

export const PRODUCTS: Product[] = [
  {
    id: 1,
    title: 'رنگ اکریلیک مات پایه آب پرمیوم مولینو',
    slug: 'molino-premium-matte-acrylic',
    category: 'رنگ ساختمانی',
    categorySlug: 'architectural-paint',
    subcategory: 'اکریلیک داخلی',
    price: 345000,
    oldPrice: 390000,
    rating: 5,
    reviewsCount: 24,
    sku: 'MLN-ACR-01',
    badge: 'پرفروش‌ترین',
    image: STUDIO_MEDIA.acrylicPaint,
    gallery: [STUDIO_MEDIA.acrylicPaint, STUDIO_MEDIA.heroArchitectural],
    visualVariant: 'photo',
    description:
      'رنگ اکریلیک ۱۰۰٪ خالص با تکنولوژی نانو، بدون بو و عاری از حلال‌های آلی فرار. پوشش‌دهی فوق‌العاده و قابلیت شستشوی کامل مناسب سطوح گچی، سیمانی و کناف داخلی.',
    volume: 'گالن ۴ لیتری (۵ کیلوگرم)',
    coverage: '۱۲ تا ۱۴ متر مربع بر لیتر',
    dryingTime: 'سطحی ۱ ساعت · نهایی ۴ ساعت',
    finishType: 'مات مخملی دکوراتیو',
    colors: [
      { name: 'سفید یخچالی', hex: '#F6F6F4', ral: 'RAL 9010' },
      { name: 'استخوانی روشن', hex: '#EDE7DF', ral: 'RAL 1013' },
      { name: 'طوسی سنگی', hex: '#C8C6C1', ral: 'RAL 7035' },
      { name: 'خاکی معماری', hex: '#B9AC98', ral: 'RAL 7032' },
      { name: 'سبز مریم‌گلی', hex: '#94A187', ral: 'RAL 6011' },
    ],
    tags: ['اکریلیک', 'بدون بو', 'قابل شستشو'],
    attributes: [
      { name: 'حجم بسته‌بندی', values: ['گالن ۴ لیتری', 'دبه ۱۰ لیتری'] },
      { name: 'درجه درخشش', values: ['مات مخملی', 'پوسته تخم‌مرغی'] },
    ],
    inStock: true,
    stockQty: 42,
    lowStockThreshold: 8,
    isFeatured: true,
    isBestseller: true,
    isActive: true,
    seoTitle: 'خرید رنگ اکریلیک مات پایه آب پرمیوم مولینو',
    seoDescription: 'رنگ اکریلیک بدون بو و قابل شستشو با قابلیت ترکیب کامپیوتری کد RAL.',
  },
  {
    id: 2,
    title: 'رنگ روغنی براق آلکیدی سوپر لوکس',
    slug: 'molino-super-gloss-alkyd',
    category: 'رنگ روغنی',
    categorySlug: 'oil-paint',
    subcategory: 'آلکیدی چوب و فلز',
    price: 410000,
    rating: 5,
    reviewsCount: 18,
    sku: 'MLN-ALK-02',
    image: STUDIO_MEDIA.alkydEnamel,
    gallery: [STUDIO_MEDIA.alkydEnamel],
    visualVariant: 'photo',
    description:
      'رزین آلکیدی با بالاترین براقیت و انعکاس نور، مقاومت مکانیکی و جوی استثنایی در برابر تابش آفتاب و رطوبت. ایده‌آل برای درب‌ها، قرنیز چوبی و سازه‌های فلزی.',
    volume: 'قوطی ۱ کیلوگرمی',
    coverage: '۱۰ تا ۱۲ متر مربع بر کیلوگرم',
    dryingTime: 'سطحی ۴ ساعت · عمقی ۱۶ ساعت',
    finishType: 'براق آینه‌ای مقاوم',
    colors: [
      { name: 'سبز زیتونی معدنی', hex: '#4F6348', ral: 'RAL 6003' },
      { name: 'سفید خالص براق', hex: '#FFFFFF', ral: 'RAL 9016' },
      { name: 'مشکی زاغ', hex: '#1A1A1A', ral: 'RAL 9005' },
      { name: 'سرمه‌ای درباری', hex: '#1E3A8A', ral: 'RAL 5002' },
    ],
    tags: ['آلکیدی', 'ضد UV', 'چوب و فلز'],
    inStock: true,
    stockQty: 19,
    lowStockThreshold: 5,
    isFeatured: true,
    isBestseller: false,
    isActive: true,
  },
  {
    id: 3,
    title: 'رنگ اپوکسی خودتراز کف صنعتی دوجزئی',
    slug: 'molino-industrial-self-leveling-epoxy',
    category: 'رنگ صنعتی و اپوکسی',
    categorySlug: 'industrial-epoxy',
    subcategory: 'اپوکسی کف',
    price: 1850000,
    oldPrice: 2100000,
    rating: 5,
    reviewsCount: 42,
    sku: 'MLN-EPX-03',
    badge: 'صنعتی درجه ۱',
    image: STUDIO_MEDIA.epoxyCoating,
    gallery: [STUDIO_MEDIA.epoxyCoating],
    visualVariant: 'photo',
    description:
      'پوشش فوق‌مقاوم پلی‌آمین اپوکسی بدون حلال (Solvent-Free). مقاومت بسیار بالا در برابر تردد سنگین، ریزش روغن، اسیدها و مواد شوینده صنعتی.',
    volume: 'ست ۲۰ کیلوگرمی (رزین + هاردنر)',
    coverage: 'هر کیلوگرم پوشش ۱ میلی‌متر در متر مربع',
    dryingTime: 'تردد پیاده ۲۴ ساعت · نهایی ۷ روز',
    finishType: 'نیمه‌براق سخت و بدون درز',
    colors: [
      { name: 'طوسی بتنی', hex: '#A8ACB2', ral: 'RAL 7035' },
      { name: 'گرافیت صنعتی', hex: '#63686E', ral: 'RAL 7040' },
      { name: 'آبی ترافیکی', hex: '#2271B3', ral: 'RAL 5015' },
      { name: 'سبز کارگاهی', hex: '#4D6F39', ral: 'RAL 6010' },
    ],
    tags: ['اپوکسی', 'کف صنعتی', 'دوجزئی'],
    inStock: true,
    stockQty: 14,
    lowStockThreshold: 4,
    isFeatured: true,
    isBestseller: true,
    isActive: true,
  },
  {
    id: 4,
    title: 'اسپری رنگ نسوز ۶۰۰ درجه مات مشکی',
    slug: 'molino-heat-resistant-spray-600c',
    category: 'اسپری رنگ',
    categorySlug: 'spray-paint',
    subcategory: 'اسپری حرارتی',
    price: 145000,
    rating: 4,
    reviewsCount: 31,
    sku: 'MLN-SPR-04',
    image: STUDIO_MEDIA.sprayCan,
    gallery: [STUDIO_MEDIA.sprayCan],
    visualVariant: 'photo',
    description:
      'فرمولاسیون پیشرفته بر پایه رزین‌های سیلیکونی مقاوم تا دمای ۶۰۰ درجه سانتی‌گراد. مناسب برای لوله‌های اگزوز، شومینه، باربیکیو و قطعات فلزی داغ.',
    volume: '۴۰۰ میلی‌لیتر آئروسل',
    coverage: 'حدود ۲ متر مربع برای هر قوطی',
    dryingTime: 'خشک شدن لمسی ۲۰ دقیقه',
    finishType: 'مات حرارتی آنودایز',
    colors: [
      { name: 'مشکی مات حرارتی', hex: '#222222', ral: 'RAL 9004' },
      { name: 'نقره‌ای آلومینیومی', hex: '#BFC2C7', ral: 'RAL 9006' },
    ],
    tags: ['اسپری', 'نسوز', 'سیلیکونی'],
    inStock: true,
    stockQty: 3,
    lowStockThreshold: 6,
    isFeatured: false,
    isBestseller: false,
    isActive: true,
  },
  {
    id: 5,
    title: 'ست غلطک میکروفایبر و قلم‌موی چوب راش',
    slug: 'molino-microfiber-roller-beech-set',
    category: 'ابزارآلات و لوازم نقاشی',
    categorySlug: 'tools-brushes',
    subcategory: 'ست ابزار اجرا',
    price: 245000,
    rating: 5,
    reviewsCount: 15,
    sku: 'MLN-ROL-05',
    badge: 'پیشنهاد استادکار',
    image: STUDIO_MEDIA.rollerBrush,
    gallery: [STUDIO_MEDIA.rollerBrush],
    visualVariant: 'photo',
    description:
      'ست حرفه‌ای شامل غلطک ۲۰ سانتی‌متری بدون پرز با جذب یکنواخت رنگ و قلم‌موی دسته راش روغن‌خورده برای برش دقیق خطوط کنج و قرنیز.',
    volume: 'پک ۲ عددی (غلطک ۲۰cm + قلم‌مو ۲.۵ اینچ)',
    coverage: 'مناسب کلیه رنگ‌های اکریلیک و روغنی',
    dryingTime: 'شستشوی آسان با آب یا حلال',
    finishType: 'اجرای ابریشمی بدون رد قلم',
    colors: [{ name: 'چوب راش و الیاف سفید', hex: '#C69F73' }],
    tags: ['غلطک', 'قلم‌مو', 'چوب راش'],
    inStock: true,
    stockQty: 31,
    lowStockThreshold: 6,
    isFeatured: false,
    isBestseller: true,
    isActive: true,
  },
  {
    id: 6,
    title: 'قلم‌موی دست‌ساز موی طبیعی شماره ۳ معماری',
    slug: 'molino-artisan-natural-brush-3',
    category: 'ابزارآلات و لوازم نقاشی',
    categorySlug: 'tools-brushes',
    subcategory: 'قلم‌مو',
    price: 95000,
    rating: 4,
    reviewsCount: 19,
    sku: 'MLN-BRS-06',
    visualVariant: 'brush',
    description:
      'طراحی ارگونومیک با دسته چوب راش و بست فرول استیل ضدزنگ. موی طبیعی کالیبره‌شده برای کنترل خطوط دقیق و پوشش یکنواخت لبه‌ها و زوایا.',
    volume: 'عرض ۷۵ میلی‌متر (۳ اینچ)',
    coverage: 'خطوط برش دقیق کنج دیوارها',
    dryingTime: 'شستشو با تینر یا آب متناسب با رنگ',
    finishType: 'برش تمیز بدون ریزش مو',
    colors: [
      { name: 'چوب راش طبیعی', hex: '#8B5A2B' },
      { name: 'آبنوس تیره', hex: '#2D2926' },
    ],
    tags: ['قلم‌مو', 'موی طبیعی'],
    inStock: false,
    stockQty: 0,
    lowStockThreshold: 5,
    isFeatured: false,
    isBestseller: false,
    isActive: true,
  },
  {
    id: 7,
    title: 'عایق رطوبتی نانو پلیمری دوجزئی استخر و بام',
    slug: 'molino-nano-polymer-waterproofing',
    category: 'عایق و بتونه',
    categorySlug: 'insulation-putty',
    subcategory: 'عایق رطوبتی',
    price: 1280000,
    oldPrice: 1450000,
    rating: 5,
    reviewsCount: 37,
    sku: 'MLN-INS-07',
    badge: 'ضد نفوذ ۱۰۰٪',
    visualVariant: 'insulation',
    description:
      'سیستم آب‌بندی پیشرفته الاستومریک نانوپلیمر با چسبندگی فوق‌العاده به بتن و سیمان. مقاوم در برابر ترک‌خوردگی، فشار مثبت و منفی آب و یخبندان.',
    volume: 'کیت ۲۵ کیلوگرم (پودر ۲۰ کیلو + مایع ۵ لیتر)',
    coverage: '۱.۵ تا ۲ کیلوگرم برای هر متر مربع در دو لایه',
    dryingTime: 'فاصله دو لایه ۴ ساعت · نهایی ۷۲ ساعت',
    finishType: 'پوشش یکپارچه الاستیک ضدآب',
    colors: [
      { name: 'آبی استخری', hex: '#2F6FED', ral: 'RAL 5012' },
      { name: 'سفید بازتابنده گرما', hex: '#F6F6F4', ral: 'RAL 9010' },
      { name: 'طوسی سیمانی', hex: '#9CA3AF', ral: 'RAL 7004' },
    ],
    tags: ['عایق استخری', 'نانوپلیمر', 'ضدآب'],
    inStock: true,
    stockQty: 11,
    lowStockThreshold: 4,
    isFeatured: true,
    isBestseller: false,
    isActive: true,
  },
  {
    id: 8,
    title: 'تینر فوری ۲۰۰۰۰ تخصصی رزین و خودرویی',
    slug: 'molino-thinner-20000',
    category: 'حلال‌ها و تینر',
    categorySlug: 'solvents-thinners',
    subcategory: 'تینر فوری',
    price: 220000,
    rating: 5,
    reviewsCount: 28,
    sku: 'MLN-SLV-08',
    visualVariant: 'solvent',
    description:
      'خلوص ۹۹.۸٪ بدون آب و ناخالصی با سرعت تبخیر کنترل‌شده جهت رقیق‌سازی رنگ‌های صنعتی، چوب، اتومبیلی و شستشوی ابزار پیستوله.',
    volume: 'گالن ۴ لیتری فلزی ایمن',
    coverage: 'رقیق‌کننده استاندارد ۲۰٪ وزنی',
    dryingTime: 'تبخیر کامل بدون مات‌کنندگی سطح',
    finishType: 'شفاف و با حلالیت سریع',
    colors: [{ name: 'فرمول استاندارد صنعتی', hex: '#CBD5E1' }],
    tags: ['تینر', 'حلال صنعتی'],
    inStock: true,
    stockQty: 26,
    lowStockThreshold: 6,
    isFeatured: false,
    isBestseller: false,
    isActive: true,
  },
];

export const CATEGORIES = [
  { id: 'all', name: 'همه محصولات', count: 8 },
  { id: 'architectural-paint', name: 'رنگ‌های ساختمانی و اکریلیک', count: 18 },
  { id: 'oil-paint', name: 'رنگ‌های روغنی و آلکیدی', count: 14 },
  { id: 'industrial-epoxy', name: 'رنگ‌های صنعتی و اپوکسی', count: 12 },
  { id: 'spray-paint', name: 'اسپری رنگ صنعتی و دکوراتیو', count: 26 },
  { id: 'tools-brushes', name: 'ابزارآلات، غلطک و قلم‌مو', count: 35 },
  { id: 'insulation-putty', name: 'عایق‌های نانو، بتونه و چسب', count: 16 },
  { id: 'solvents-thinners', name: 'تینر و حلال‌های تخصصی', count: 9 },
];

export const COLOR_PALETTES: ColorPaletteSwatch[] = [
  {
    name: 'سفید گالری آهکی',
    ral: 'RAL 9010',
    hex: '#F6F5F0',
    category: 'خنثی',
    lrv: 86,
    finish: 'مات مخملی',
    notes: 'ایده‌آل برای نشیمن‌های پرنور و نمایشگاه‌های مینیمال',
  },
  {
    name: 'استخوانی گرم سنگ‌تراورتن',
    ral: 'RAL 1013',
    hex: '#EAE3D6',
    category: 'کلاسیک',
    lrv: 74,
    finish: 'مات ابریشمی',
    notes: 'هماهنگی کامل با چوب بلوط روشن و سنگ‌های طبیعی',
  },
  {
    name: 'طوسی کبوتری آرام',
    ral: 'RAL 7035',
    hex: '#C9CBC7',
    category: 'مدرن',
    lrv: 58,
    finish: 'مات معماری',
    notes: 'پس‌زمینه خنثی و بی‌زمان برای فضاهای اداری و مدرن',
  },
  {
    name: 'کرم شنی کویر',
    ral: 'RAL 1015',
    hex: '#DFD4C1',
    category: 'طبیعی',
    lrv: 66,
    finish: 'پوسته تخم‌مرغی',
    notes: 'تلطیف نور تند جنوبی در اتاق‌های خواب و لابی',
  },
  {
    name: 'خاکی کتان گرم',
    ral: 'RAL 7032',
    hex: '#B3AA9B',
    category: 'گرم',
    lrv: 42,
    finish: 'مات عمیق',
    notes: 'عمق‌بخش فضاهای غذاخوری و دیوارهای تاکیدی',
  },
  {
    name: 'سبز مریم‌گلی سنگی',
    ral: 'RAL 6011',
    hex: '#849178',
    category: 'طبیعت',
    lrv: 29,
    finish: 'مات معدنی',
    notes: 'الهام‌گرفته از برگ‌های زیتون، آرام‌بخش و متعادل',
  },
  {
    name: 'آبی لاجوردی عمیق',
    ral: 'RAL 5002',
    hex: '#223656',
    category: 'معماری',
    lrv: 8,
    finish: 'ساتن مخملی',
    notes: 'انتخاب شاخص برای کتابخانه، فضای کار و درب‌های چوبی',
  },
  {
    name: 'اخرایی سفال دست‌ساز',
    ral: 'RAL 8004',
    hex: '#A64632',
    category: 'ایرانی',
    lrv: 16,
    finish: 'مات پودری',
    notes: 'گرمای خاک پخته برای دیوارهای شاخص و فضاهای هنری',
  },
  {
    name: 'زغالی ابسیدین',
    ral: 'RAL 9004',
    hex: '#222224',
    category: 'تیره',
    lrv: 5,
    finish: 'اولترا مات',
    notes: 'کنتراست قاطع برای قاب پنجره‌ها و فضاهای گالری',
  },
];
