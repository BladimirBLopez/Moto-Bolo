'use client';

import { useEffect, useState } from 'react';

export default function PublicReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch('/api/store/reviews', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('No se pudieron cargar las opiniones.');
      return response.json();
    }).then(data => { if (active) setReviews(Array.isArray(data.reviews) ? data.reviews : []); })
      .catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="public-content-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <header className="public-page-heading"><span>Comunidad Dioxilife</span><h1>Opiniones publicadas</h1>
      <p>Comentarios aprobados para publicación, vinculados al producto o aplicación cuando existe esa relación.</p>
    </header>
    <aside className="public-protocol-notice"><b>Importante</b><p>Las opiniones son experiencias personales; no constituyen evidencia clínica ni consejo médico y no garantizan resultados.</p></aside>
    {loading?<p className="public-empty">Cargando opiniones…</p>:!reviews.length?<p className="public-empty">Todavía no hay opiniones publicadas.</p>:
      <div className="public-review-grid">{reviews.map(item=><article className="public-review-card" key={item.id}>
        {Number(item.rating)>0&&<div className="shop-review-rating" aria-label={`${item.rating} de 5 estrellas`}>{'★'.repeat(Math.min(5,Number(item.rating)))}</div>}
        <p>“{item.comment}”</p><strong>{item.name}</strong>
        {(item.productName||item.applicationName)&&<small>{item.productName||item.applicationName}</small>}
        {item.timeUsed&&<small>{item.timeUsed}</small>}
      </article>)}</div>}
  </main>;
}
