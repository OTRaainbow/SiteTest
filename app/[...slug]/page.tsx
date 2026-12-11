import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { getEnterpriseStore } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export default async function RedirectResolverPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const incomingPath = `/${slug.map((s) => decodeURIComponent(s)).join('/')}`;
  const store = await getEnterpriseStore();

  const match = store.redirects.find(
    (r) => r.isActive && r.fromPath.toLowerCase() === incomingPath.toLowerCase()
  );

  if (match) {
    match.hits += 1;
    if (match.statusCode === 301) {
      permanentRedirect(match.toPath);
    }
    redirect(match.toPath);
  }

  notFound();
}
