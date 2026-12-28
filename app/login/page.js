'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import './login.css';

function UserIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.5 3-5.5 7-5.5s6.3 2 7 5.5" /></svg>;
}

function LockIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h13M13 6l6 6-6 6" /></svg>;
}

export default function LoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return window.location.assign('/admin');
      const response = await res.json();
      setError(response.error || 'No pudimos iniciar sesión. Revisa tus datos.');
    } catch {
      setError('No hay conexión. Intenta de nuevo.');
    }
    setBusy(false);
  }

  return (
    <main className="login-page">
      <section className="login-showcase" aria-label="MotoBolo gestión comercial">
        <div className="showcase-glow showcase-glow-top" />
        <div className="showcase-glow showcase-glow-bottom" />
        <div className="showcase-content">
          <a className="login-brand" href="/" aria-label="Volver a la tienda MotoBolo">
            <span className="login-brand-mark"><img src="/motobolo-logo.webp" alt="" width="52" height="52" /></span>
            <span><strong>MotoBolo</strong><small>GESTIÓN COMERCIAL</small></span>
          </a>
          <div className="showcase-message">
            <span className="login-eyebrow"><i /> Panel administrativo</span>
            <h1>Todo tu negocio,<br /><em>en movimiento.</em></h1>
            <p>Controla tu catálogo, ventas y operaciones desde un solo lugar.</p>
          </div>
          <div className="showcase-footer"><span className="status-dot" /> Plataforma segura para tu equipo</div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand login-brand">
            <span className="login-brand-mark"><img src="/motobolo-logo.webp" alt="" width="48" height="48" /></span>
            <span><strong>MotoBolo</strong><small>GESTIÓN COMERCIAL</small></span>
          </div>
          <div className="login-heading">
            <span className="login-kicker">Bienvenido de nuevo</span>
            <h2>Inicia sesión</h2>
            <p>Accede a tu espacio de administración.</p>
          </div>

          <form onSubmit={submit} className="login-form">
            <label htmlFor="username">Usuario</label>
            <div className="login-input-wrap">
              <UserIcon />
              <input id="username" name="username" autoComplete="username" placeholder="Tu usuario" required autoFocus />
            </div>

            <label htmlFor="password">Contraseña</label>
            <div className="login-input-wrap">
              <LockIcon />
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Tu contraseña" required />
              <button className="password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </div>

            {error && <div className="login-error" role="alert"><span>!</span>{error}</div>}

            <button className="login-submit" disabled={busy} type="submit">
              <span>{busy ? 'Verificando…' : 'Ingresar al panel'}</span>
              {!busy && <ArrowIcon />}
            </button>
          </form>
          <p className="login-note"><span className="shield-icon">✓</span> Tus datos se transmiten de forma segura</p>
        </div>
        <footer className="login-copyright">© {new Date().getFullYear()} MotoBolo <span>·</span> Administración interna</footer>
      </section>
    </main>
  );
}
