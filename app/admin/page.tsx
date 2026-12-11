import type { Metadata } from 'next';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { getAdminAuthStatus } from '@/lib/adminAuth';
import { getStorefrontPayload } from '@/lib/storefrontService';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'پنل مدیریت فروشگاه | Admin Console',
  description: 'مدیریت نام سایت، لوگو، بنرها، محصولات و اتصال پایگاه داده Supabase',
};

export default async function AdminPage() {
  const [initialStorefront, initialAuthStatus] = await Promise.all([
    getStorefrontPayload(),
    getAdminAuthStatus(),
  ]);

  return (
    <AdminDashboard
      initialStorefront={initialStorefront}
      initialAuthStatus={initialAuthStatus}
    />
  );
}
