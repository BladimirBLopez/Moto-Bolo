'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export default function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const onBeforeInstall = event => { event.preventDefault(); setDeferredPrompt(event); };
    const onInstalled = () => { setInstalled(true); setDeferredPrompt(null); toast.success('Dioxilife Bolivia se instalo correctamente.'); };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      if (result.outcome === 'accepted') setInstalled(true);
      setDeferredPrompt(null);
      return;
    }
    if (isIos()) {
      toast('Para instalar Dioxilife Bolivia: toca Compartir y luego “Añadir a pantalla de inicio”.', { duration: 6000 });
      return;
    }
    toast('Abre el menu del navegador y selecciona “Instalar Dioxilife Bolivia” o “Añadir a pantalla de inicio”.', { duration: 6000 });
  }

  if (installed) return null;
  return <button type="button" className="install-app" onClick={install} title="Instalar Dioxilife Bolivia en este dispositivo">
    <Download size={17} strokeWidth={1.9} aria-hidden="true" /><span>Instalar app</span>
  </button>;
}
