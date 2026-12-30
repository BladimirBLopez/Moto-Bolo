'use client';

import { useEffect, useState } from 'react';

export default function PublicBranches() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch('/api/store/content', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('No se pudieron cargar las sucursales.');
      return response.json();
    }).then(data => { if (active) setBranches(Array.isArray(data.branches) ? data.branches : []); })
      .catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="public-content-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <header className="public-page-heading"><span>Dioxilife Bolivia</span><h1>Sucursales</h1>
      <p>Encuentra los puntos de atención y sus datos públicos de contacto.</p>
    </header>
    {loading?<p className="public-empty">Cargando sucursales…</p>:!branches.length?<p className="public-empty">No hay sucursales publicadas.</p>:
      <div className="public-branch-grid">{branches.map(branch=><article className="public-branch-card" key={branch.id}>
        <span>{branch.departamento}</span><h2>{branch.nombre||branch.departamento}</h2>
        {branch.direccion&&<p>{branch.direccion}</p>}
        <div>{branch.telefono&&<a href={'tel:'+branch.telefono}>{branch.telefono}</a>}{branch.maps&&<a href={branch.maps} target="_blank" rel="noreferrer">Abrir mapa</a>}
          {branch.facebook&&<a href={branch.facebook} target="_blank" rel="noreferrer">Facebook</a>}{branch.instagram&&<a href={branch.instagram} target="_blank" rel="noreferrer">Instagram</a>}{branch.tiktok&&<a href={branch.tiktok} target="_blank" rel="noreferrer">TikTok</a>}</div>
      </article>)}</div>}
  </main>;
}
