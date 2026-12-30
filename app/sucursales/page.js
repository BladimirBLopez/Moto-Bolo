import PublicBranches from '../../components/PublicBranches';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sucursales | Dioxilife Bolivia', description: 'Consulta los puntos de atención y sucursales de Dioxilife Bolivia.' };

export default function SucursalesPage() {
  return <div className="shop public-page-shell"><PublicBranches/></div>;
}
