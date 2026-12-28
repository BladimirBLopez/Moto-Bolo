import '@fontsource-variable/inter';
import './globals.css';
import './storefront.css';
import './design.css';
import './responsive.css';
import './admin-theme.css';
import './admin-workspace.css';
import './storefront-polish.css';
import './admin-saas.css';
import { Toaster } from 'sonner';
export const metadata = {
  title: 'Moto Bolo | Tienda de bebidas',
  description: 'Explora el catálogo de bebidas de Moto Bolo y consulta tu pedido por WhatsApp.'
};
export default function RootLayout({children}) { return <html lang="es"><body>{children}<Toaster position="bottom-right" richColors closeButton toastOptions={{duration:3500}}/></body></html>; }
