import type { Metadata } from 'next';
import { StorefrontClient } from '@/components/StorefrontClient';
import { getStorefrontPayload } from '@/lib/storefrontService';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { config } = await getStorefrontPayload();
  return {
    title: config.brand.browserTitle,
    description: config.brand.metaDescription,
    openGraph: {
      title: config.brand.browserTitle,
      description: config.brand.metaDescription,
      type: 'website',
    },
  };
}

export default async function HomePage() {
  const initialData = await getStorefrontPayload();
  return <StorefrontClient initialData={initialData} />;
}
