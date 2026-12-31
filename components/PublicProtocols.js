'use client';

import { useEffect, useMemo, useState } from 'react';
import { DirectoryHeader, useDirectory, DirectorySearch, normalize } from './PublicDirectory';

export default function PublicProtocols() {
  const {items:protocols,feedback} = useDirectory('protocols');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');

  useEffect(()=>{
    const id = new URLSearchParams(window.location.search).get('protocolo');
    const match = protocols.find(item=>String(item.id)===id || item.sourceIds?.includes(id));
    if (!match) return;
    setOpenId(String(match.id));
    document.getElementById('protocolo-'+match.id)?.scrollIntoView({block:'start'});
  },[protocols]);

  function toggle(id) {
    const next = openId===id?'':id;
    setOpenId(next);
    const url = new URL(window.location.href);
    if(next) url.searchParams.set('protocolo',next);
    else url.searchParams.delete('protocolo');
    window.history.replaceState(null,'',url);
  }

  const visible = useMemo(() => {
    const value = normalize(query);
    const sorted = [...protocols].sort((a,b)=>a.titulo.localeCompare(b.titulo,'es',{numeric:true}));
    if (!value) return sorted;
    return sorted.filter(item => normalize([item.titulo, ...(item.applications || []).map(a => a.name), ...(item.products || []).map(p => p.name)]
      .join(' ')).includes(value));
  }, [protocols, query]);

  return <main className="public-content-page">
    <DirectoryHeader section="protocols"/>
    <aside className="public-protocol-notice"><b>Información de uso en revisión</b>
      <p>Los textos detallados de uso no se muestran hasta ser revisados por profesionales de salud. La OPS no recomienda el uso oral o parenteral de productos con dióxido de cloro o clorito de sodio y advierte de posibles efectos adversos graves.</p>
      <a href="https://www.paho.org/en/node/72109" target="_blank" rel="noreferrer">Leer la advertencia de la OPS/OMS</a>
    </aside>
    <DirectorySearch query={query} onChange={setQuery} placeholder="Buscar protocolo, aplicación o producto"/>
    {feedback || (!visible.length?<p className="public-empty">No se encontraron protocolos.</p>:
      <div className="public-protocol-list"><small role="status">{visible.length} {visible.length===1?'protocolo':'protocolos'}</small>{visible.map(protocol=>{
        const opened = openId === String(protocol.id);
        return <article className="public-protocol" id={'protocolo-'+protocol.id} key={protocol.id}>
          <button className="public-protocol-toggle" aria-expanded={opened} onClick={()=>toggle(String(protocol.id))}>
            {protocol.image&&<img src={protocol.image} alt="" loading="lazy"/>}<span>{protocol.titulo}</span><b aria-hidden="true">{opened?'−':'+'}</b>
          </button>
          {opened&&<div className="public-protocol-body">
            {protocol.applications?.length>0&&<section><h2>Aplicaciones relacionadas</h2><div className="public-protocol-tags">{protocol.applications.map(item=><span key={item.id}>{item.name}</span>)}</div></section>}
            {protocol.products?.length>0&&<section><h2>Productos relacionados</h2><div className="public-protocol-tags">{protocol.products.map(item=><a key={item.id} href={'/producto/'+(item.slug||item.id)}>{item.name}</a>)}</div></section>}
            {!protocol.applications?.length&&!protocol.products?.length&&<p className="public-protocol-legacy">Aún no hay productos o aplicaciones vinculados a este protocolo.</p>}
          </div>}
        </article>;
      })}</div>)}
  </main>;
}
