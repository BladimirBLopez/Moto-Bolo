'use client';
import { useState } from 'react';

const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 12, margin: '6px 0 16px', fontSize: 16 };

export default function LoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const res = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (res.ok) return window.location.assign('/admin');
      setError((await res.json()).error);
    } catch { setError('No hay conexión. Intenta de nuevo.'); }
    setBusy(false);
  }
  return (
    <main style={{ maxWidth: 360, margin: '12vh auto', padding: 24 }}>
      <h1>Moto Bolo</h1>
      <form onSubmit={submit}>
        <label>Usuario<input name="username" autoComplete="username" required style={field} /></label>
        <label>Contraseña<input name="password" type="password" autoComplete="current-password" required style={field} /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} style={field}>{busy ? 'Entrando…' : 'Ingresar'}</button>
      </form>
    </main>
  );
}
