'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { publicSections } from '../lib/publicSections';
export { normalizeCatalogText as normalize } from '../lib/catalog';

export function DirectoryHeader({section}) {
  const {label:title,icon:Icon,description} = publicSections[section];
  return <>
    <div className="directory-top">
      <a href="/"><ArrowLeft size={17}/>Tienda</a>
      <img src="/dioxilife-logo.webp" alt="Dioxilife Bolivia" width="72" height="56"/>
      <a href="/mi-cuenta">Mi cuenta</a>
    </div>
    <header className="public-page-heading">
      <Icon aria-hidden="true" strokeWidth={1.25}/>
      <h1>{title}</h1><p>{description}</p>
    </header>
    <nav className="directory-nav" aria-label="Explorar Dioxilife">
      {Object.entries(publicSections).map(([key,{url,label}])=>
        <a key={key} href={url} aria-current={section===key?'page':undefined}>{label}</a>)}
    </nav>
  </>;
}


export function DirectorySearch({query,onChange,placeholder}) {
  return <label className="directory-search"><Search size={19} aria-hidden="true"/>
    <input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={e=>onChange(e.target.value)}/>
  </label>;
}

export function useDirectory(section,filter='') {
  const [items,setItems] = useState([]);
  const [status,setStatus] = useState('loading');
  useEffect(()=>{setStatus('loading');},[section,filter]);
  useEffect(()=>{
    if(status!=='loading') return;
    const controller = new AbortController();
    const endpoint = section==='branches'?'content':section;
    fetch('/api/store/'+endpoint+(filter?'?tipo='+encodeURIComponent(filter):''),{cache:'no-store',signal:controller.signal})
      .then(async response=>{
        if(!response.ok) throw new Error();
        const data = await response.json();
        if(!Array.isArray(data[section])) throw new Error();
        if(controller.signal.aborted) return;
        setItems(data[section]);
        setStatus('ready');
      }).catch(()=>{if(!controller.signal.aborted) setStatus('error');});
    return ()=>controller.abort();
  },[section,status,filter]);
  const feedback = status==='error'
    ? <div className="public-empty" role="alert">No pudimos cargar el contenido. <button onClick={()=>setStatus('loading')}>Reintentar</button></div>
    : status==='loading'?<p className="public-empty" role="status">Cargando…</p>:null;
  return {items,feedback};
}
