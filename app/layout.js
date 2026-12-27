import './globals.css';
import './storefront.css';
import './design.css';
export const metadata = {
  title: 'Moto Bolo | Tienda de bebidas',
  description: 'Explora el catálogo de bebidas de Moto Bolo y consulta tu pedido por WhatsApp.'
};
export default function RootLayout({children}) { return <html lang="es"><body>{children}</body></html>; }
