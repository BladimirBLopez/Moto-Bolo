import { notFound, redirect } from 'next/navigation';
import { sectionDestination } from '../../../../../lib/adminSections';

export default async function SectionPage({params,searchParams}) {
  const {module,section}=await params;
  const target=sectionDestination(module,section,(await searchParams).clienteId);
  if(!target)notFound();
  redirect(target);
}
