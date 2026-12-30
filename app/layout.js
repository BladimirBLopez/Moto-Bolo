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
  description: 'Explora el catalogo de bebidas de Moto Bolo y consulta tu pedido por WhatsApp.',
  applicationName: 'Moto Bolo',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.png', apple: '/icon.png' }
};

export const viewport = { themeColor: '#102c19', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return <html lang="es"><body>{children}<Toaster position="bottom-right" richColors closeButton toastOptions={{duration:3500}}/></body></html>;
}
