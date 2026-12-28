'use client';
export default function LogoutButton() {
  async function logout() {
    const res = await fetch('/api/auth', { method: 'DELETE' }).catch(() => null);
    if (res?.ok) window.location.assign('/login');
  }
  return <button onClick={logout} style={{ position: 'fixed', left: 12, bottom: 84, zIndex: 100, padding: '8px 12px' }}>Cerrar sesión</button>;
}
