import type { AdminPermissionKey, AdminRoleKey, OrderStatus } from '@/types/admin';

export type AdminLang = 'fa' | 'en';

export type AdminModuleId =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'customers'
  | 'content'
  | 'media'
  | 'marketing'
  | 'seo'
  | 'reports'
  | 'settings'
  | 'support'
  | 'security'
  | 'system'
  | 'backups';

export interface AdminNavItem {
  id: AdminModuleId;
  permission: AdminPermissionKey;
  groupFa: string;
  groupEn: string;
  labelFa: string;
  labelEn: string;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: 'dashboard',
    permission: 'dashboard',
    groupFa: 'حسابداری و نمای کلی',
    groupEn: 'Accounting & Overview',
    labelFa: 'داشبورد و آمار فروش',
    labelEn: 'Dashboard & KPIs',
  },
  {
    id: 'orders',
    permission: 'orders',
    groupFa: 'حسابداری و نمای کلی',
    groupEn: 'Accounting & Overview',
    labelFa: 'مدیریت سفارش‌ها و فاکتور',
    labelEn: 'Orders & Invoices',
  },
  {
    id: 'reports',
    permission: 'reports',
    groupFa: 'حسابداری و نمای کلی',
    groupEn: 'Accounting & Overview',
    labelFa: 'گزارش‌های مالی و تحلیلی',
    labelEn: 'Financial & Analytics',
  },
  {
    id: 'products',
    permission: 'products',
    groupFa: 'کاتالوگ و فروش',
    groupEn: 'Catalog & Commerce',
    labelFa: 'محصولات و انبار',
    labelEn: 'Products & Inventory',
  },
  {
    id: 'customers',
    permission: 'customers',
    groupFa: 'کاتالوگ و فروش',
    groupEn: 'Catalog & Commerce',
    labelFa: 'مدیریت مشتریان (CRM)',
    labelEn: 'Customers (CRM)',
  },
  {
    id: 'marketing',
    permission: 'discounts',
    groupFa: 'کاتالوگ و فروش',
    groupEn: 'Catalog & Commerce',
    labelFa: 'تخفیف‌ها و کمپین‌ها',
    labelEn: 'Discounts & Marketing',
  },
  {
    id: 'content',
    permission: 'content',
    groupFa: 'محتوا، رسانه و سئو',
    groupEn: 'CMS, Media & SEO',
    labelFa: 'محتوا، صفحات و وبلاگ',
    labelEn: 'CMS, Pages & Blog',
  },
  {
    id: 'media',
    permission: 'media',
    groupFa: 'محتوا، رسانه و سئو',
    groupEn: 'CMS, Media & SEO',
    labelFa: 'کتابخانه رسانه',
    labelEn: 'Media Library',
  },
  {
    id: 'seo',
    permission: 'seo',
    groupFa: 'محتوا، رسانه و سئو',
    groupEn: 'CMS, Media & SEO',
    labelFa: 'مدیریت سئو و نقشه سایت',
    labelEn: 'SEO & Redirects',
  },
  {
    id: 'support',
    permission: 'support',
    groupFa: 'ارتباط با مشتری',
    groupEn: 'Customer Care',
    labelFa: 'نظرات، پرسش و تیکت‌ها',
    labelEn: 'Reviews & Support',
  },
  {
    id: 'settings',
    permission: 'settings',
    groupFa: 'پیکربندی و زیرساخت',
    groupEn: 'Settings & Infrastructure',
    labelFa: 'تنظیمات فروشگاه و پرداخت',
    labelEn: 'Store & Payment Settings',
  },
  {
    id: 'security',
    permission: 'security',
    groupFa: 'پیکربندی و زیرساخت',
    groupEn: 'Settings & Infrastructure',
    labelFa: 'امنیت، 2FA و نقش‌ها',
    labelEn: 'Security, 2FA & RBAC',
  },
  {
    id: 'system',
    permission: 'system',
    groupFa: 'پیکربندی و زیرساخت',
    groupEn: 'Settings & Infrastructure',
    labelFa: 'ابزارهای سرور و لاگ‌ها',
    labelEn: 'System, Cache & Cron',
  },
  {
    id: 'backups',
    permission: 'backups',
    groupFa: 'پیکربندی و زیرساخت',
    groupEn: 'Settings & Infrastructure',
    labelFa: 'بکاپ، بازیابی و Supabase',
    labelEn: 'Backups & Supabase SQL',
  },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { fa: string; en: string }> = {
  pending: { fa: 'در انتظار تایید', en: 'Pending' },
  processing: { fa: 'در حال آماده‌سازی', en: 'Processing' },
  shipped: { fa: 'ارسال شده', en: 'Shipped' },
  delivered: { fa: 'تحویل شده', en: 'Delivered' },
  cancelled: { fa: 'لغو شده', en: 'Cancelled' },
  refunded: { fa: 'مرجوع / مسترد شده', en: 'Refunded' },
};

export const ROLE_LABELS: Record<AdminRoleKey, { fa: string; en: string }> = {
  super_admin: { fa: 'مدیر کل سیستم', en: 'Super Admin' },
  store_manager: { fa: 'مدیر فروشگاه', en: 'Store Manager' },
  accountant: { fa: 'حسابدار مالی', en: 'Accountant' },
  content_editor: { fa: 'ویرایشگر محتوا و سئو', en: 'Content Editor' },
  support_agent: { fa: 'کارشناس پشتیبانی', en: 'Support Agent' },
};

export const PERMISSION_LABELS: Record<AdminPermissionKey, { fa: string; en: string }> = {
  dashboard: { fa: 'داشبورد فروش', en: 'Dashboard' },
  products: { fa: 'محصولات و انبار', en: 'Products' },
  orders: { fa: 'سفارش‌ها و فاکتور', en: 'Orders' },
  customers: { fa: 'مشتریان', en: 'Customers' },
  content: { fa: 'مدیریت محتوا و صفحات', en: 'CMS Content' },
  media: { fa: 'کتابخانه رسانه', en: 'Media' },
  discounts: { fa: 'تخفیف و کمپین', en: 'Discounts' },
  seo: { fa: 'سئو و ریدایرکت', en: 'SEO' },
  reports: { fa: 'گزارش‌های مالی', en: 'Reports' },
  settings: { fa: 'تنظیمات فروشگاه', en: 'Settings' },
  support: { fa: 'نظرات و تیکت‌ها', en: 'Support' },
  security: { fa: 'امنیت و مدیران', en: 'Security' },
  system: { fa: 'ابزارهای سرور', en: 'System' },
  backups: { fa: 'بکاپ و دیتابیس', en: 'Backups' },
};
