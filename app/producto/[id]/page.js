import PublicProductPage from '../../../components/PublicProductPage';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Producto | Dioxilife Bolivia', description: 'Consulta el producto en la tienda pública de Dioxilife Bolivia.' };

export default async function ProductoPage({ params }) {
  const { id } = await params;
  return <div className="shop public-page-shell"><PublicProductPage id={id}/></div>;
}
