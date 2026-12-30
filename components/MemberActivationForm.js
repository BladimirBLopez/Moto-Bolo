'use client';

import { useEffect, useState } from 'react';

export default function MemberActivationForm({ token }) {
  const [member, setMember] = useState(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/multinivel/activar?token=${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error); if (active) setMember(result.member); })
      .catch(reason => { if (active) setError(reason.message || 'No se pudo validar el enlace.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  async function submit(event) {
    event.preventDefault(); setError('');
    if (password.length < 8 || password.length > 128) return setError('La contraseña debe tener entre 8 y 128 caracteres.');
    if (password !== confirm) return setError('Las contraseñas no coinciden.');
    setSaving(true);
    try {
      const response = await fetch('/api/multinivel/activar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo activar la cuenta.');
      setDone(true); setPassword(''); setConfirm('');
    } catch (reason) { setError(reason.message || 'No se pudo activar la cuenta.'); }
    finally { setSaving(false); }
  }

  return <main className="member-activation"><section className="card member-activation-card">
    <div className="kicker">DIOXILIFE · CUENTA DE DISTRIBUIDOR</div>
    {loading ? <p>Validando enlace…</p> : done ? <><h1>Cuenta activada</h1><p>La contraseña quedó guardada y tu cuenta de distribuidor está activa en Dioxilife.</p><p>Usuario: <strong>{member?.email}</strong></p></> : member ? <>
      <h1>Activa tu cuenta</h1><p>Hola {member.name}{member.surname ? ` ${member.surname}` : ''}. Define una contraseña para <strong>{member.email}</strong>.</p>
      {error && <div className="error" role="alert">{error}</div>}
      <form className="member-activation-form" onSubmit={submit}>
        <label>Contraseña<input type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} required /></label>
        <label>Confirmar contraseña<input type="password" autoComplete="new-password" minLength={8} maxLength={128} value={confirm} onChange={event => setConfirm(event.target.value)} required /></label>
        <button className="primary" disabled={saving}>{saving ? 'Activando…' : 'Activar cuenta'}</button>
      </form>
    </> : <><h1>Enlace no disponible</h1><p>{error || 'Solicita un enlace de activación nuevo al administrador.'}</p></>}
  </section></main>;
}
