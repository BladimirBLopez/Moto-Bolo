import { notFound } from 'next/navigation';
import MotoBoloApp from '../../../../components/MotoBoloApp';
import { adminModuleFromSlug } from '../../../../lib/adminNavigation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración | Dioxilife Bolivia' };

export default async function AdminModulePage({ params }) {
  const { module } = await params;
  const initialPage = adminModuleFromSlug(module);
  if (!initialPage) notFound();
  return <MotoBoloApp key={initialPage} initialPage={initialPage} />;
}
