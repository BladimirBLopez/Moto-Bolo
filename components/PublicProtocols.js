'use client';

import { useEffect, useMemo, useState } from 'react';

export default function PublicProtocols() {
  const [protocols, setProtocols] = useState([]);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/store/protocols', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('No se pudieron cargar los protocolos.');
      return response.json();
    }).then(data => {
      if (!active) return;
      const list = Array.isArray(data.protocols) ? data.protocols : [];
      setProtocols(list);
      const initialId = new URLSearchParams(window.location.search).get('protocolo');
      if (initialId && list.some(item => item.id === initialId)) {
        setOpenId(initialId);
        window.setTimeout(() => document.getElementById('protocolo-' + initialId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      }
    }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visible = useMemo(() => {
    const value = query.trim().toLocaleLowerCase('es');
    if (!value) return protocols;
    return protocols.filter(item => [item.titulo, ...(item.applications || []).map(a => a.name)]
      .join(' ').toLocaleLowerCase('es').includes(value));
  }, [protocols, query]);

  return <main className="public-content-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <header className="public-page-heading"><span>Información Dioxilife Bolivia</span><h1>Protocolos</h1>
      <p>Busca protocolos y revisa las aplicaciones y productos que la base registra como relacionados.</p>
    </header>
    <aside className="public-protocol-notice"><b>Información de uso en revisión</b>
      <p>Los textos detallados de uso no se muestran hasta ser revisados por profesionales de salud. La OPS no recomienda el uso oral o parenteral de productos con dióxido de cloro o clorito de sodio y advierte de posibles efectos adversos graves.</p>
      <a href="https://www.paho.org/en/node/72109" target="_blank" rel="noreferrer">Leer la advertencia de la OPS/OMS</a>
    </aside>
    <label className="public-search">Buscar protocolo<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ej. Protocolo B"/></label>
    {loading?<p className="public-empty">Cargando protocolos…</p>:!visible.length?<p className="public-empty">No se encontraron protocolos.</p>:
      <div className="public-protocol-list">{visible.map(protocol=>{
        const opened = openId === protocol.id;
        return <article className="public-protocol" id={'protocolo-'+protocol.id} key={protocol.id}>
          <button className="public-protocol-toggle" aria-expanded={opened} onClick={()=>setOpenId(opened?'':protocol.id)}>
            {protocol.image&&<img src={protocol.image} alt="" loading="lazy"/>}<span>{protocol.titulo}</span><b aria-hidden="true">{opened?'−':'+'}</b>
          </button>
          {opened&&<div className="public-protocol-body">
            {protocol.applications?.length>0&&<section><h2>Aplicaciones relacionadas</h2><div className="public-protocol-tags">{protocol.applications.map(item=><span key={item.id}>{item.name}</span>)}</div></section>}
            {protocol.products?.length>0&&<section><h2>Productos relacionados</h2><div className="public-protocol-tags">{protocol.products.map(item=><a key={item.id} href={'/producto/'+(item.slug||item.id)}>{item.name}</a>)}</div></section>}
            {!protocol.applications?.length&&!protocol.products?.length&&<p className="public-protocol-legacy">Aún no hay productos o aplicaciones vinculados a este protocolo.</p>}
          </div>}
        </article>;
      })}</div>}
  </main>;
}
