import { useEffect, useState } from 'react';
import { CalendarCheck, MessagesSquare, Network, ChevronRight } from 'lucide-react';
import { money } from '../../lib/format';

export default function DioxilifeOverview({snapshot,go}) {
  const [summary,setSummary]=useState(null);
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/admin/dioxilife-modules?type=overview',{cache:'no-store',signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw new Error();
        const result=await response.json();
        if(controller.signal.aborted)return;
        setSummary(result);
        setFailed(false);
      }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[snapshot,retry]);

  if(failed)return <p role="alert">No se pudieron actualizar los indicadores de Dioxilife. <button className="subtle" onClick={()=>setRetry(n=>n+1)}>Reintentar</button></p>;
  if(!summary)return <p role="status">Actualizando atención y red…</p>;
  const cards=[
    ['followUp',CalendarCheck,'Seguimientos activos',summary.ongoing,summary.waiting+' pendientes de inicio'],
    ['reviews',MessagesSquare,'Reseñas sin aprobar',summary.reviews,'Revisar opiniones'],
    ['multilevel',Network,'Comisiones pendientes',money(summary.commissions),summary.members+' miembros activos']
  ];
  return <section className="dio-overview" aria-label="Atención y red Dioxilife">
    {cards.map(([id,Symbol,label,value,note])=>
      <button key={id} onClick={()=>go(id)}>
        <i><Symbol size={21}/></i>
        <span>{label}<strong>{value}</strong><small>{note}</small></span>
        <ChevronRight size={17}/>
      </button>)}
  </section>;
}
