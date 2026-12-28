'use client';
import { useState } from 'react';
import { LogOut } from 'lucide-react';

export default function LogoutButton() {
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (busy) return;
    setBusy(true);
    const res = await fetch('/api/auth', { method: 'DELETE' }).catch(() => null);
    if (res?.ok) window.location.assign('/login');
    setBusy(false);
  }
  return <button className="logout-button" onClick={logout} disabled={busy} type="button">
    <LogOut size={17} aria-hidden="true" />
    <span>{busy ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
  </button>;
}
