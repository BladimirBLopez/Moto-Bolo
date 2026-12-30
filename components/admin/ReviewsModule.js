'use client';

import { useEffect, useMemo, useState } from 'react';

export default function ReviewsModule() {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    setError('');
    try {
      const response = await fetch('/api/admin/reviews', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudieron cargar las opiniones.');
      setReviews(Array.isArray(result.reviews) ? result.reviews : []);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  const visible = useMemo(() => reviews.filter(item => status === 'all' || (status === 'pending' ? !item.approved : item.approved)), [reviews, status]);

  async function update(item, approved) {
    setBusyId(item.id);
    setError('');
    try {
      const response = await fetch('/api/admin/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, approved, featured: approved && item.featured }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar la opinión.');
      setReviews(items => items.map(review => review.id === item.id ? { ...review, approved, featured: approved && review.featured } : review));
    } catch (requestError) {
      setError(requestError.message || 'No se pudo conectar con el servidor.');
    } finally {
      setBusyId('');
    }
  }

  const pendingCount = reviews.filter(item => !item.approved).length;
  return <>
    <div className="page-head"><div><div className="kicker">TIENDA PÚBLICA</div><h1>Opiniones</h1><p>Revisa los envíos antes de hacerlos visibles en la tienda.</p></div><button className="subtle" onClick={refresh} disabled={loading}>Actualizar</button></div>
    <div className="review-admin-filters" role="group" aria-label="Filtrar opiniones">
      <button className={status === 'all' ? 'selected' : ''} onClick={() => setStatus('all')}>Todas · {reviews.length}</button>
      <button className={status === 'pending' ? 'selected' : ''} onClick={() => setStatus('pending')}>Pendientes · {pendingCount}</button>
      <button className={status === 'published' ? 'selected' : ''} onClick={() => setStatus('published')}>Publicadas · {reviews.length - pendingCount}</button>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {loading ? <p className="review-admin-empty">Cargando opiniones…</p> : !visible.length ? <section className="card review-admin-empty">No hay opiniones en este filtro.</section> :
      <div className="review-admin-list">{visible.map(item => <article className="card review-admin-card" key={item.id}>
        <div className="review-admin-card-head"><div><strong>{item.name}</strong><span>{item.type === 'EXPERIENCIA' ? 'Experiencia' : 'Opinión de producto'} · {new Date(item.createdAt).toLocaleDateString('es-BO')}</span></div><span className={`review-admin-status ${item.approved ? 'is-published' : 'is-pending'}`}>{item.approved ? 'Publicada' : 'Pendiente'}</span></div>
        {item.rating && <p className="review-admin-rating" aria-label={`${item.rating} de 5 estrellas`}>{'★'.repeat(Math.min(5, Number(item.rating)))}</p>}
        {(item.productName || item.applicationName) && <small className="review-admin-related">{item.productName || item.applicationName}</small>}
        <p className="review-admin-comment">{item.comment}</p>
        {item.timeUsed && <small className="review-admin-related">Tiempo indicado: {item.timeUsed}</small>}
        <div className="review-admin-actions">{item.approved ? <button className="subtle" disabled={busyId === item.id} onClick={() => update(item, false)}>Retirar de publicación</button> : <button className="primary" disabled={busyId === item.id} onClick={() => update(item, true)}>{busyId === item.id ? 'Guardando…' : 'Aprobar y publicar'}</button>}</div>
      </article>)}</div>}
  </>;
}
