'use client';

import { useEffect, useMemo, useState } from 'react';

export default function PublicApplications() {
  const [applications, setApplications] = useState([]);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(18);
  const [letter, setLetter] = useState('');
  const [onlyWithProtocol, setOnlyWithProtocol] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/store/applications', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('No se pudieron cargar las aplicaciones.');
      return response.json();
    }).then(data => { if (active) setApplications(Array.isArray(data.applications) ? data.applications : []); })
      .catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visible = useMemo(() => {
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
    const value = normalize(query);
    return applications.filter(item => {
      const matchesQuery = normalize([item.nombre, ...(item.protocols || []).map(protocol => protocol.title)].join(' ')).includes(value);
      const matchesLetter = !letter || normalize(item.nombre).startsWith(normalize(letter));
      return matchesQuery && matchesLetter && (!onlyWithProtocol || item.protocols?.length > 0);
    });
  }, [applications, query, letter, onlyWithProtocol]);

  return <main className="public-content-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <header className="public-page-heading"><span>Información Dioxilife Bolivia</span><h1>Aplicaciones CDS</h1>
      <p>Explora los registros y sus relaciones publicadas con protocolos. Esta página no proporciona indicaciones de uso.</p>
    </header>
    <aside className="public-protocol-notice"><b>Contenido de salud en revisión</b>
      <p>La base contiene descripciones y afirmaciones de salud que no se reproducen aquí hasta ser verificadas por profesionales. Los nombres listados no son recomendaciones de prevención, tratamiento o cura.</p>
      <a href="https://www.paho.org/en/node/72109" target="_blank" rel="noreferrer">Consultar la advertencia de la OPS/OMS sobre productos con dióxido de cloro</a>
    </aside>
    <label className="public-search">Buscar aplicación<input value={query} onChange={event=>{setQuery(event.target.value);setLimit(18);}} placeholder="Buscar por nombre o protocolo"/></label>
    <div className="public-app-filter-row"><button className={!onlyWithProtocol?'selected':''} onClick={()=>{setOnlyWithProtocol(false);setLimit(18);}}>Todas</button><button className={onlyWithProtocol?'selected':''} onClick={()=>{setOnlyWithProtocol(value=>!value);setLimit(18);}}>Con protocolo</button></div>
    <nav className="public-letters" aria-label="Filtrar por letra"><button className={!letter?'selected':''} onClick={()=>{setLetter('');setLimit(18);}}>Todas</button>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(value=><button className={letter===value?'selected':''} key={value} onClick={()=>{setLetter(value);setLimit(18);}}>{value}</button>)}</nav>
    {loading?<p className="public-empty">Cargando aplicaciones…</p>:!visible.length?<p className="public-empty">No se encontraron aplicaciones.</p>:<>
      <p className="public-result-count">{visible.length} {visible.length===1?'aplicación':'aplicaciones'}</p>
      <div className="shop-editorial-grid public-application-grid">{visible.slice(0,limit).map(item=><article className="shop-editorial-card" key={item.id}>
        {item.image&&<img src={item.image} alt="" loading="lazy"/>}<div><h2>{item.nombre}</h2>
          {item.protocols?.length>0&&<div className="shop-content-tags">{item.protocols.map(protocol=><a key={protocol.id} href={'/protocolos?protocolo='+encodeURIComponent(protocol.id)}>{protocol.title}</a>)}</div>}
        </div>
      </article>)}</div>
      {visible.length>limit&&<button className="public-load-more" onClick={()=>setLimit(value=>value+18)}>Cargar más aplicaciones</button>}
    </>}
  </main>;
}
