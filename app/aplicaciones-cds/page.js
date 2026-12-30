import PublicApplications from '../../components/PublicApplications';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Aplicaciones CDS | Dioxilife Bolivia', description: 'Explora las aplicaciones registradas y sus relaciones con protocolos de Dioxilife Bolivia.' };

export default function AplicacionesPage() {
  return <div className="shop public-page-shell"><PublicApplications/></div>;
}
