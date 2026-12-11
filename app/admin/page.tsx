import type { Metadata } from 'next';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { getAdminAuthStatus } from '@/lib/adminAuth';
import { getStorefrontPayload } from '@/lib/storefrontService';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'پنل مدیریت و حسابداری فروشگاه | Molino Admin Console',
  description: 'کنسول جامع حسابداری، مدیریت فروشگاه، انبار، سفارش‌ها، محتوا، سئو و پایگاه داده Supabase',
};

export default async function AdminPage() {
  const [initialStorefront, initialAuthStatus] = await Promise.all([
    getStorefrontPayload({ includeInactive: true }),
    getAdminAuthStatus(),
  ]);

  return (
    <AdminDashboard
      initialStorefront={initialStorefront}
      initialAuthStatus={initialAuthStatus}
    />
  );
}
