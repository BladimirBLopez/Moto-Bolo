'use client';
import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, FileText, Package, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';

export default function NotificationBell({mode,data,onNavigate}) {
  const [open,setOpen]=useState(false), [feed,setFeed]=useState({items:[],unread:0});
  const [localRead,setLocalRead]=useState([]), [message,setMessage]=useState('');
  const seen=useRef(null), root=useRef(null);
  useEffect(()=>{
    try {setLocalRead(JSON.parse(localStorage.getItem('mb-demo-notification-read')||'[]'));} catch {}
  },[]);
  useEffect(()=>{
    if(mode!=='neon')return;
    let active=true, running=false;
    async function refresh(){
      if(running)return;
      running=true;
      try {
        const r=await fetch('/api/notifications',{cache:'no-store'}), result=await r.json();
        if(!r.ok)throw Error(result.error);
        if(!active)return;
        if(result.migration){setMessage('Ejecuta db/007_notifications.sql en Neon para activar los avisos.');return;}
        if(seen.current)for(const n of result.items)if(!seen.current.has(n.id)&&!n.readAt)toast(n.message,{id:'notification:'+n.id});
        seen.current=new Set(result.items.map(n=>n.id));
        setFeed(result);setMessage('');
      } catch {if(active)setMessage('No se pudieron actualizar los avisos.');}
      finally {running=false;}
    }
    refresh();
    const timer=setInterval(()=>{if(!document.hidden)refresh();},30000);
    window.addEventListener('focus',refresh);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);seen.current=null;};
  },[mode]);
  useEffect(()=>{
    if(!open)return;
    function close(e){if(e.type==='keydown'?e.key==='Escape':!root.current?.contains(e.target))setOpen(false);}
    document.addEventListener('pointerdown',close);document.addEventListener('keydown',close);
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close);};
  },[open]);
  const demoItems=mode==='demo'&&data?[
    ...(data.business?.orders||[]).filter(o=>o.status==='Pendiente').map(o=>({id:'order:'+o.id,kind:'order',referenceId:o.id,message:'Nuevo pedido web #'+o.id,createdAt:o.date})),
    ...data.products.filter(p=>p.stock<=p.min).map(p=>({id:'stock:'+p.id,kind:'stock',referenceId:p.id,message:p.name+': stock bajo ('+p.stock+' uds.)'}))
  ].map(n=>({...n,readAt:localRead.includes(n.id)?true:null})):[];
  const items=mode==='demo'?demoItems:feed.items;
  const unread=mode==='demo'?items.filter(n=>!n.readAt).length:feed.unread||0;
  async function mark(id,all=false){
    if(mode==='demo'){
      const next=[...new Set([...localRead,...(all?items.map(n=>n.id):[id])])];
      setLocalRead(next);try{localStorage.setItem('mb-demo-notification-read',JSON.stringify(next));}catch{}
      return true;
    }
    try{
      const r=await fetch('/api/notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(all?{all:true}:{id})});
      if(!r.ok)throw Error();
      const next=await fetch('/api/notifications',{cache:'no-store'}).then(r=>r.json());
      setFeed(next);return true;
    }catch{toast.error('No se pudo marcar el aviso.');return false;}
  }
  async function visit(n){
    if(!n.readAt&&!await mark(n.id))return;
    setOpen(false);onNavigate(n.kind==='order'?'orders':n.kind==='report'?'reports':'stock');
  }
  return <div className="notification-root" ref={root}>
    <button className="notification-trigger" aria-label={'Notificaciones, '+unread+' sin leer'} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
      <Bell size={20}/>{unread>0&&<span>{unread>99?'99+':unread}</span>}
    </button>
    {open&&<section className="notification-panel" aria-label="Notificaciones">
      <header><div><b>Notificaciones</b><small>{unread} sin leer</small></div>
        <button disabled={!unread} onClick={()=>mark(null,true)}><CheckCheck size={16}/> Marcar todas</button></header>
      {message&&<p className="notification-message">{message}</p>}
      {!message&&!items.length&&<p className="notification-message">No hay notificaciones.</p>}
      <div className="notification-list">{items.map(n=><button key={n.id} className={'notification-item '+(!n.readAt?'unread':'')} onClick={()=>visit(n)}>
        <span className="notification-icon">{n.kind==='order'?<ShoppingBag size={18}/>:n.kind==='report'?<FileText size={18}/>:<Package size={18}/>}</span>
        <span><b>{n.message}</b><small>{n.createdAt?new Date(n.createdAt).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'}):'Inventario'}</small></span>
      </button>)}</div>
    </section>}
  </div>;
}
