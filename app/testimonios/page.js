import { redirect } from 'next/navigation';
import { publicSections } from '../../lib/publicSections';

export default function TestimonialsPage() {
  redirect(publicSections.reviews.url+'?tipo=experiencias');
}
