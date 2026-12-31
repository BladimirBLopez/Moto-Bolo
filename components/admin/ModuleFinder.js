'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { adminModules, groupFor } from '../../lib/adminNavigation';
import { normalizeCatalogText } from '../../lib/catalog';
import { Icon } from '../../lib/icons';

export default function ModuleFinder({page,go}) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [query,setQuery] = useState('');
  const results = adminModules.filter(item=>normalizeCatalogText(
    [item.label,groupFor(item.id)?.label,item.area,item.id].join(' ')
  ).includes(normalizeCatalogText(query)));

  function open() {
    if(document.querySelector('dialog[open], [aria-modal="true"]')) return;
    dialog.current.showModal();
    input.current.focus();
  }
  useEffect(()=>{
    function shortcut(event) {
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault();
        open();
      }
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[]);

  function select(id) {
    dialog.current.close();
    go(id);
  }
  return <>
    <button className="finder-launch" onClick={open} aria-label="Buscar módulo" aria-keyshortcuts="Control+k Meta+k">
      <Search size={17}/><span>Buscar módulo</span><kbd>Ctrl K</kbd>
    </button>
    <dialog className="module-finder" ref={dialog} aria-label="Buscar módulo" onClose={()=>setQuery('')}>
      <form onSubmit={event=>{event.preventDefault();if(results.length)select(results[0].id);}}>
        <Search size={20}/>
        <input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por módulo o área" aria-label="Buscar por módulo o área"/>
        <button type="button" aria-label="Cerrar" onClick={()=>dialog.current.close()}><X size={19}/></button>
      </form>
      <div className="finder-list">
        {!results.length&&<p role="status">No hay coincidencias. Prueba con «ventas» o «stock».</p>}
        {results.map(item=><button key={item.id} aria-current={page===item.id?'page':undefined} onClick={()=>select(item.id)}>
          <Icon name={item.icon} size={19}/><span>{item.label}</span>
          <small>{page===item.id?'Actual':item.area}</small><ChevronRight size={15}/>
        </button>)}
      </div>
    </dialog>
  </>;
}
