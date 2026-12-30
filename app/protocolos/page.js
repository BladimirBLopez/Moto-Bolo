import PublicProtocols from '../../components/PublicProtocols';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Protocolos | Dioxilife Bolivia', description: 'Consulta los protocolos registrados y sus relaciones públicas en Dioxilife Bolivia.' };

export default function ProtocolosPage() {
  return <div className="shop public-page-shell"><PublicProtocols/></div>;
}
