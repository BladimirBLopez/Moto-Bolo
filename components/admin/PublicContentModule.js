'use client';

import { useCallback, useEffect, useState } from 'react';

const configs = {
  applications: {
    title: 'Aplicaciones CDS', description: 'Registros de aplicaciones vinculados al catálogo Dioxilife.',
    fields: [
      { name: 'name', label: 'Nombre', required: true },
      { name: 'description', label: 'Descripción', multiline: true },
      { name: 'treatment', label: 'Tratamiento', multiline: true },
      { name: 'image', label: 'Imagen (URL HTTPS)' },
    ], summary: item => item.name,
    detail: item => item.description || item.treatment || 'Sin descripción registrada.',
  },
  protocols: {
    title: 'Protocolos', description: 'Protocolos existentes en Dioxilife. Los nuevos registros se guardan como borrador.',
    fields: [
      { name: 'title', label: 'Título', required: true },
      { name: 'content', label: 'Contenido', required: true, multiline: true },
      { name: 'image', label: 'Imagen (URL HTTPS)' },
      { name: 'video', label: 'Video (URL HTTPS)' },
    ], summary: item => item.title,
    detail: item => item.content || 'Sin contenido registrado.',
  },
  branches: {
    title: 'Sucursales', description: 'Puntos de atención de Dioxilife; los registros nuevos quedan como borrador.',
    fields: [
      { name: 'department', label: 'Departamento', required: true, select: [
        ['LA_PAZ','La Paz'],['SANTA_CRUZ','Santa Cruz'],['COCHABAMBA','Cochabamba'],['ORURO','Oruro'],['POTOSI','Potosí'],['CHUQUISACA','Chuquisaca'],['TARIJA','Tarija'],['BENI','Beni'],['PANDO','Pando'],
      ] },
      { name: 'name', label: 'Nombre de sucursal' },
      { name: 'address', label: 'Dirección' },
      { name: 'phone', label: 'Teléfono' },
      { name: 'maps', label: 'Mapa (URL HTTPS)' },
      { name: 'facebook', label: 'Facebook (URL HTTPS)' },
      { name: 'instagram', label: 'Instagram (URL HTTPS)' },
      { name: 'tiktok', label: 'TikTok (URL HTTPS)' },
    ], summary: item => item.name || item.department,
    detail: item => [item.department, item.address, item.phone].filter(Boolean).join(' · ') || 'Sin datos de contacto.',
  },
};

export default function PublicContentModule({ type }) {
  const config = configs[type];
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/admin/public-content?type=' + type, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo cargar el módulo.');
      setItems(Array.isArray(result.items) ? result.items : []);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => { refresh(); }, [refresh]);

  async function create(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/public-content', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, type }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar.');
      form.reset(); setShowForm(false);
      setNotice('Guardado como borrador en el registro de Dioxilife.');
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'No se pudo conectar con el servidor.');
    } finally { setSaving(false); }
  }

  async function setActive(item, active) {
    const label = config.summary(item) || 'este registro';
    const verb = active ? 'activar' : 'desactivar';
    if (!window.confirm(`¿${verb[0].toUpperCase() + verb.slice(1)} “${label}”? El registro se conservará en Dioxilife.`)) return;
    setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/public-content', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id: item.id, active }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo desactivar.');
      setNotice(`Registro ${active ? 'activado' : 'desactivado'} en la base de Dioxilife.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message || 'No se pudo conectar con el servidor.');
    }
  }

  if (!config) return null;
  return <>
    <div className="page-head"><div><div className="kicker">TIENDA WEB</div><h1>{config.title}</h1><p>{config.description}</p></div>
      <button className="primary" onClick={() => { setShowForm(value => !value); setError(''); }}>{showForm ? 'Cerrar formulario' : 'Nuevo borrador'}</button></div>
    {error && <div className="error" role="alert">{error}</div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    {showForm && <form className="card public-content-form" onSubmit={create}>
      <h2>Nuevo borrador</h2>
      {config.fields.map(field => <label key={field.name}>{field.label}
        {field.select ? <select name={field.name} required={field.required} defaultValue=""><option value="" disabled>Selecciona…</option>{field.select.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
          : field.multiline ? <textarea name={field.name} required={field.required} rows={5} maxLength={field.name === 'content' ? 20000 : 4000}/>
            : <input name={field.name} required={field.required} maxLength={field.name === 'name' || field.name === 'title' ? 180 : 2048}/>}
      </label>)}
      <div className="form-actions"><button type="button" className="subtle" disabled={saving} onClick={() => setShowForm(false)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar borrador'}</button></div>
    </form>}
    {loading ? <p>Cargando registros…</p> : !items.length ? <section className="card review-admin-empty">No hay registros para mostrar.</section> :
      <div className="business-list">{items.map(item => <article className="card business-entry" key={item.id}>
        <div><strong>{config.summary(item) || 'Sin nombre'}</strong><p>{config.detail(item)}</p></div>
        <div className="business-actions"><span className={item.active ? 'pill' : 'stock-pill'}>{item.active ? 'Activo' : 'Borrador / inactivo'}</span>
          {item.active ? <button type="button" className="subtle" onClick={() => setActive(item, false)}>Desactivar</button>
            : type !== 'protocols' && <button type="button" className="subtle" onClick={() => setActive(item, true)}>Activar</button>}
        </div>
      </article>)}</div>}
  </>;
}
