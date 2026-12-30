import '@fontsource-variable/inter';
import './globals.css';
import './storefront.css';
import './design.css';
import './responsive.css';
import './admin-theme.css';
import './admin-workspace.css';
import './storefront-polish.css';
import './admin-saas.css';
import './brand-theme.css';
import { Toaster } from 'sonner';

export const metadata = {
  title: 'Dioxilife Bolivia | Catálogo de productos',
  description: 'Explora el catálogo de productos Dioxilife Bolivia, consulta precios y arma tu solicitud por WhatsApp.',
  applicationName: 'Dioxilife Bolivia',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.png', apple: '/icon.png' }
};

export const viewport = { themeColor: '#2916a3', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return <html lang="es"><body>{children}<Toaster position="bottom-right" richColors closeButton toastOptions={{duration:3500}}/></body></html>;
}
