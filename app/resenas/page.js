import PublicReviews from '../../components/PublicReviews';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Opiniones | Dioxilife Bolivia', description: 'Opiniones aprobadas para publicación por Dioxilife Bolivia.' };

export default function ResenasPage() {
  return <div className="shop public-page-shell"><PublicReviews/></div>;
}
