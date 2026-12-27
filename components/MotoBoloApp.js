'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../lib/icons';
import { BrandEmblem } from './ShopArtwork';
import { createDemo } from '../lib/demo';
import { applyAction } from '../lib/operations';

const nav = [
  ['dashboard', 'Resumen', 'dashboard'], ['sales', 'Punto de venta', 'sales'],
  ['products', 'Productos', 'box'], ['stock', 'Inventario', 'stock'],
  ['cash', 'Caja', 'cash'], ['reports', 'Reportes', 'chart']
];
const money = n => 'Bs ' + Number(n || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const shortDate = d => new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short' });
const time = d => new Date(d).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const storageKey = 'moto-bolo-demo-v1';

function Brand() {
  return <div className="brand"><div className="brand-mark"><BrandEmblem size={38}/></div><div><strong>MOTO BOLO</strong><small>GESTIÓN COMERCIAL</small></div></div>;
}
function Artwork() {
  return <svg className="artwork" viewBox="0 0 420 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#b99243" stopOpacity=".42"/><stop offset=".52" stopColor="#5b421d" stopOpacity=".18"/><stop offset="1" stopColor="#d3aa55" stopOpacity=".45"/></linearGradient>
      <pattern id="lines" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v10" stroke="#e5bd68" strokeOpacity=".12" strokeWidth="1"/></pattern>
    </defs>
    <rect width="420" height="200" fill="url(#lines)"/>
    <g fill="none" stroke="#cfaa5f" strokeOpacity=".27"><circle cx="290" cy="105" r="91"/><circle cx="290" cy="105" r="111"/><circle cx="290" cy="105" r="133"/></g>
    <g transform="translate(233 10) rotate(13 35 90)" stroke="#d8b66e" strokeWidth="1.7">
      <path d="M24 4h22v35c0 9 3 13 12 20 6 5 8 11 8 20v105q0 7-7 7H11q-7 0-7-7V79c0-9 2-15 8-20 9-7 12-11 12-20Z" fill="url(#glass)"/>
      <rect x="22" y="4" width="26" height="13" rx="2" fill="#493821"/><path d="M10 91h50v57H10z" fill="#5c4828"/><path d="M15 97h40v45H15zM22 115h26M25 121h20" fill="none"/>
    </g>
    <g transform="translate(306 49) rotate(-9 28 75)" stroke="#d8b66e" strokeWidth="1.5">
      <path d="M19 3h18v29c0 8 3 13 10 18 5 4 7 9 7 17v89H2V67c0-8 2-13 7-17 7-5 10-10 10-18Z" fill="url(#glass)"/>
      <rect x="17" y="2" width="22" height="12" rx="2" fill="#493821"/><path d="M7 78h42v47H7zM13 85h30M13 116h30" fill="none"/>
    </g>
  </svg>;
}
function ProductVisual({ product, small = false }) {
  if (product.image) return <div className={'product-visual ' + (small ? 'small' : '')}><img src={product.image} alt=""/></div>;
  return <div className={'product-visual ' + (product.color || 'gold') + (small ? ' small' : '')}>
    <svg viewBox="0 0 38 62" aria-hidden="true"><path d="M14 3h10v13c0 5 2 7 6 10 3 3 4 6 4 11v20q0 3-3 3H7q-3 0-3-3V37c0-5 1-8 4-11 4-3 6-5 6-10Z" fill="currentColor" opacity=".88"/><path d="M13 3h12v7H13z" fill="currentColor"/><path d="M8 34h22v16H8z" fill="#fff" opacity=".75"/><path d="M12 40h14M15 44h8" stroke="currentColor" strokeWidth="1.5"/></svg>
  </div>;
}
function Chart({ sales }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const values = days.map(d => sales.filter(s => sameDay(s.date, d)).reduce((n, s) => n + s.total, 0));
  const max = Math.max(1000, Math.ceil(Math.max(...values) / 1000) * 1000);
  const pts = values.map((v, i) => [54 + i * 83, 160 - v / max * 132]);
  const line = pts.map(([x,y],i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  return <div className="chart-wrap"><svg viewBox="0 0 570 194" role="img" aria-label="Ventas de los últimos siete días">
    <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d6a43a" stopOpacity=".33"/><stop offset="1" stopColor="#d6a43a" stopOpacity=".025"/></linearGradient></defs>
    {[0,1,2,3].map(i => <g key={i}><line x1="54" x2="552" y1={28+i*44} y2={28+i*44} stroke="#e8e5df" strokeDasharray="4 4"/><text x="45" y={32+i*44} textAnchor="end" className="axis">{Math.round(max*(3-i)/3/100)/10}k</text></g>)}
    <path d={line + ' L552 160 L54 160 Z'} fill="url(#area)"/><path d={line} fill="none" stroke="#bd8820" strokeWidth="3" strokeLinejoin="round"/>
    {pts.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="4" fill="#fff" stroke="#bd8820" strokeWidth="2.5"/>)}
    {days.map((d,i) => <text key={i} x={54+i*83} y="185" textAnchor="middle" className="axis">{d.toLocaleDateString('es-BO',{weekday:'short'}).replace('.','')}</text>)}
  </svg></div>;
}
function Metric({ icon, label, value, note, tone }) {
  return <div className="metric"><div className={'metric-icon ' + tone}><Icon name={icon} size={22}/></div><div className="metric-label">{label}</div><strong>{value}</strong><small>{note}</small></div>;
}
function SalesTable({ sales }) {
  return <div className="table-scroll"><table><thead><tr><th>Venta</th><th>Fecha</th><th>Pago</th><th className="right">Total</th></tr></thead>
    <tbody>{sales.length ? sales.map(s => <tr key={s.id}><td><b>#{s.id}</b></td><td>{shortDate(s.date)} · {time(s.date)}</td><td><span className="pill">{s.payment}</span></td><td className="right"><b>{money(s.total)}</b></td></tr>) : <tr><td colSpan="4">Todavía no hay ventas.</td></tr>}</tbody></table></div>;
}
export default function Home() {
  const [data, setData] = useState(null), [mode, setMode] = useState(''), [page, setPage] = useState('dashboard');
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [modal, setModal] = useState('');
  const [search, setSearch] = useState(''), [cart, setCart] = useState({}), [payment, setPayment] = useState('Efectivo');
  const [busy, setBusy] = useState(false), [menu, setMenu] = useState(false);
  useEffect(() => {
    fetch('/api/store').then(r => r.json()).then(result => {
      if (result.error) throw Error(result.error);
      if (result.mode === 'neon') { setMode('neon'); setData(result.data); }
      else {
        setMode('demo');
        try { const saved = localStorage.getItem(storageKey); setData(saved ? JSON.parse(saved) : createDemo()); }
        catch { setData(createDemo()); }
      }
    }).catch(e => setError(e.message || 'No se pudo cargar el sistema.'));
  }, []);
  useEffect(() => { if (notice) { const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); } }, [notice]);
  const go = p => { setPage(p); setSearch(''); setMenu(false); setError(''); };
  async function act(action, message) {
    setBusy(true); setError('');
    try {
      if (mode === 'neon') {
        const r = await fetch('/api/store', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(action) });
        const result = await r.json(); if (!r.ok || result.error) throw Error(result.error || 'No se pudo guardar.');
        setData(result.data);
      } else {
        const next = applyAction(data, action); localStorage.setItem(storageKey, JSON.stringify(next)); setData(next);
      }
      setModal(''); setNotice(message); return true;
    } catch (e) { setError(e.message); return false; } finally { setBusy(false); }
  }
  const today = data?.sales.filter(s => sameDay(s.date, new Date())) || [];
  const todayTotal = today.reduce((n,s) => n+s.total,0);
  const profit = today.reduce((n,s) => n+s.items.reduce((v,i) => v+(i.price-i.cost)*i.qty,0),0);
  const low = data?.products.filter(p => p.stock <= p.min) || [];
  const recent = [...(data?.sales || [])].sort((a,b) => new Date(b.date)-new Date(a.date));
  const filtered = (data?.products || []).filter(p => (p.name+' '+p.category).toLowerCase().includes(search.toLowerCase()));
  const cartItems = Object.entries(cart).map(([id,qty]) => ({ product: data?.products.find(p => p.id === Number(id)), qty })).filter(i => i.product && i.qty > 0);
  const total = cartItems.reduce((n,i) => n+i.qty*i.product.price,0);
  function add(p, delta) { setCart(c => ({...c, [p.id]: Math.max(0, Math.min(p.stock, (c[p.id] || 0)+delta))})); }
  async function checkout() {
    if (await act({type:'sale', payment, items:cartItems.map(i => ({productId:i.product.id,qty:i.qty}))}, 'Venta registrada correctamente.')) setCart({});
  }
  function exportSales() {
    const rows = [['Venta','Fecha','Pago','Total'], ...recent.map(s => [s.id,s.date,s.payment,s.total])];
    const blob = new Blob(['\ufeff'+rows.map(r => r.join(';')).join('\n')], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href=url; a.download='moto-bolo-ventas.csv'; a.click(); URL.revokeObjectURL(url);
  }
  return <>
    <div className="shell">
      <aside className={'sidebar '+(menu?'show':'')}><Brand/><div className="nav-label">ESPACIO DE TRABAJO</div>
        <nav>{nav.map(([id,label,icon]) => <button key={id} className={page===id?'active':''} onClick={() => go(id)}><Icon name={icon}/><span>{label}</span>{page===id && <i/>}</button>)}</nav>
        <div className="side-bottom"><a className="admin-store-link" href="/" target="_blank" rel="noreferrer">Ver tienda pública ↗</a><div className="side-status"><span className="dot"/> {mode==='neon'?'Conectado a Neon':'Modo demostración'}</div><div className="profile"><div className="avatar">MB</div><div><b>Moto Bolo</b><small>Administración</small></div></div></div>
      </aside>
      {menu && <button className="scrim" aria-label="Cerrar menú" onClick={() => setMenu(false)}/>}
      <main><header className="topbar"><button className="mobile-menu" onClick={() => setMenu(true)} aria-label="Abrir menú"><Icon name="menu"/></button><div className="crumb">Moto Bolo <span>/</span> <b>{nav.find(n=>n[0]===page)?.[1]}</b></div><div className="top-date"><Icon name="calendar" size={17}/>{data ? new Date().toLocaleDateString('es-BO',{day:'numeric',month:'long',year:'numeric'}) : ''}</div><a className="admin-view-store" href="/" target="_blank" rel="noreferrer"><Icon name="stock" size={17}/><span>Ver tienda</span><span aria-hidden="true">↗</span></a><div className="top-avatar">MB</div></header>
      <div className="content">
        {error && <div className="error">{error}<button onClick={() => setError('')} aria-label="Cerrar"><Icon name="close" size={16}/></button></div>}
        {notice && <div className="notice"><Icon name="check" size={17}/>{notice}</div>}
        {!data && !error && <p>Cargando Moto Bolo…</p>}
        {data && page==='dashboard' && <>
          <section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> PANEL DE CONTROL</div><h1>Tu negocio, en un vistazo.</h1><p>Controla las ventas y el inventario de Moto Bolo desde aquí.</p></div><Artwork/></section>
          <div className="section-heading"><div><div className="kicker">RESUMEN DIARIO</div><h2>Actividad de hoy</h2></div><button className="primary" onClick={() => go('sales')}><Icon name="plus" size={18}/> Nueva venta</button></div>
          <div className="metrics">
            <Metric icon="dollar" label="Ventas del día" value={money(todayTotal)} note="Total vendido hoy" tone="amber"/>
            <Metric icon="receipt" label="Transacciones" value={today.length} note="Ventas registradas hoy" tone="blue"/>
            <Metric icon="chart" label="Ganancia bruta" value={money(profit)} note="Según costo de venta" tone="mint"/>
            <Metric icon="alert" label="Stock bajo" value={low.length} note="Productos por reponer" tone="rose"/>
          </div>
          <div className="panels"><section className="card chart-card"><div className="card-head"><div><div className="kicker">RENDIMIENTO</div><h3>Ventas de la semana</h3></div><span className="period"><Icon name="calendar" size={15}/> 7 días</span></div><Chart sales={data.sales}/></section>
          <section className="card low-card"><div className="card-head"><div><div className="kicker">INVENTARIO</div><h3>Stock bajo</h3></div><span className="count">{low.length}</span></div>
            <div className="low-list">{low.length ? low.slice(0,4).map(p => <div className="low-row" key={p.id}><ProductVisual product={p} small/><div className="low-name"><b>{p.name}</b><small>{p.category} · {p.size}</small></div><span className="stock-pill">{p.stock} uds.</span></div>) : <p>Todos los productos tienen stock suficiente.</p>}</div>
            <button className="text-link" onClick={() => go('stock')}>Ver inventario <Icon name="arrow" size={16}/></button>
          </section></div>
          <section className="card recent"><div className="card-head"><div><div className="kicker">MOVIMIENTOS</div><h3>Ventas recientes</h3></div><button className="text-link" onClick={() => go('reports')}>Ver reportes <Icon name="arrow" size={16}/></button></div><SalesTable sales={recent.slice(0,5)}/></section>
        </>}
        {data && ['products','stock','sales'].includes(page) && <>
          <div className="page-head"><div><div className="kicker">MOTO BOLO</div><h1>{nav.find(n=>n[0]===page)[1]}</h1><p>{page==='sales'?'Agrega productos al carrito y registra la venta.':page==='products'?'Administra el catálogo de tu negocio.':'Consulta existencias y registra entradas o salidas.'}</p></div>
            {page==='products' && <button className="primary" onClick={() => setModal('product')}><Icon name="plus" size={18}/> Nuevo producto</button>}</div>
          <div className={page==='sales'?'pos-layout':''}><section className="card catalog"><div className="search"><Icon name="search" size={19}/><input placeholder="Buscar producto o categoría…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
            {page==='sales' ? <div className="product-grid">{filtered.map(p => <button key={p.id} className="product-tile" disabled={!p.stock} onClick={() => add(p,1)}><ProductVisual product={p}/><b>{p.name}</b><small>{p.size} · {p.stock} uds.</small><strong>{money(p.price)}</strong></button>)}</div> :
            <div className="table-scroll"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th>{page==='stock'&&<th/>}</tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-cell"><ProductVisual product={p} small/><b>{p.name}</b></div></td><td>{p.category}</td><td>{money(p.price)}</td><td><span className={p.stock<=p.min?'stock-pill':'pill'}>{p.stock} uds.</span></td>{page==='stock'&&<td><button className="subtle" onClick={()=>setModal('stock:'+p.id)}>Ajustar</button></td>}</tr>)}</tbody></table>{!filtered.length&&<p>Sin resultados.</p>}</div>}
          </section>
          {page==='sales' && <section className="card cart"><h3>Carrito de venta</h3>{!data.cash.open&&<p className="error">Abre la caja para vender.</p>}
            {cartItems.length ? cartItems.map(({product:p,qty})=><div className="cart-row" key={p.id}><div><b>{p.name}</b><small>{money(p.price*qty)}</small></div><div className="stepper"><button onClick={()=>add(p,-1)}>−</button>{qty}<button onClick={()=>add(p,1)}>+</button></div></div>) : <p>Selecciona un producto para comenzar.</p>}
            <div className="cart-total"><span>Total</span><strong>{money(total)}</strong></div><label>Método de pago<select value={payment} onChange={e=>setPayment(e.target.value)}>{['Efectivo','QR','Transferencia','Tarjeta'].map(x=><option key={x}>{x}</option>)}</select></label>
            <button className="primary full" disabled={!cartItems.length||busy||!data.cash.open} onClick={checkout}><Icon name="check" size={18}/> Confirmar venta</button></section>}
          </div>
        </>}
        {data && page==='cash' && <><div className="page-head"><div><div className="kicker">OPERACIONES</div><h1>Caja</h1><p>Controla la apertura y el cierre de caja.</p></div></div>
          <section className="card cash-card"><span className="metric-icon amber"><Icon name="cash"/></span><h3>Caja {data.cash.open?'abierta':'cerrada'}</h3><p>{data.cash.open?'Monto inicial: '+money(data.cash.initial):'Abre una caja para registrar ventas.'}</p>
          <button className="primary" onClick={()=>setModal('cash')}>{data.cash.open?'Cerrar caja':'Abrir caja'}</button></section>
          <section className="card recent"><h3>Ventas de hoy</h3><SalesTable sales={recent.filter(s=>sameDay(s.date,new Date()))}/></section></>}
        {data && page==='reports' && <><div className="page-head"><div><div className="kicker">ANÁLISIS</div><h1>Reportes</h1><p>Consulta y exporta el historial de ventas.</p></div><button className="primary" onClick={exportSales}><Icon name="download" size={18}/> Exportar CSV</button></div>
          <section className="card chart-card"><h3>Ventas de la semana</h3><Chart sales={data.sales}/></section><section className="card recent"><h3>Historial de ventas</h3><SalesTable sales={recent}/></section></>}
      </div></main>
    </div>
    {modal && data && <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal('')}}><div className="dialog"><div className="dialog-head"><h3>{modal==='product'?'Nuevo producto':modal==='cash'?(data.cash.open?'Cerrar caja':'Abrir caja'):'Ajustar inventario'}</h3><button className="subtle" onClick={()=>setModal('')} aria-label="Cerrar"><Icon name="close"/></button></div>
      {error&&<div className="error">{error}</div>}
      {modal==='product' && <ProductForm busy={busy} onSave={p=>act({type:'product',product:p},'Producto creado.')}/>}
      {modal.startsWith('stock:') && <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'stock',productId:Number(modal.split(':')[1]),qty:Number(f.get('qty')),reason:f.get('reason')},'Inventario actualizado.')}}>
        <p>{data.products.find(p=>p.id===Number(modal.split(':')[1]))?.name}</p><label>Cantidad (+ entrada, − salida)<input name="qty" type="number" required step="1"/></label><label>Motivo<input name="reason" required placeholder="Compra, rotura…"/></label><button className="primary full" disabled={busy}>Guardar ajuste</button></form>}
      {modal==='cash' && <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'cash',initial:Number(f.get('initial')||0)},data.cash.open?'Caja cerrada.':'Caja abierta.')}}>
        {data.cash.open?<p>¿Confirmas el cierre de la caja actual?</p>:<label>Monto inicial (Bs)<input name="initial" type="number" min="0" step=".01" required defaultValue="0"/></label>}
        <button className="primary full" disabled={busy}>Confirmar</button></form>}
    </div></div>}
  </>;
}
function ProductForm({ onSave, busy }) {
  const [image,setImage]=useState(''), [uploadError,setUploadError]=useState(''), [uploading,setUploading]=useState(false);
  async function upload(file) {
    if (!file) return;
    const cloud=process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, preset=process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if(!cloud||!preset){setUploadError('Configura Cloudinary en .env.local para subir imágenes.');return;}
    setUploading(true);setUploadError('');
    try {const f=new FormData();f.append('file',file);f.append('upload_preset',preset);const r=await fetch('https://api.cloudinary.com/v1_1/'+encodeURIComponent(cloud)+'/image/upload',{method:'POST',body:f});const j=await r.json();if(!r.ok||!j.secure_url)throw Error();setImage(j.secure_url);}
    catch{setUploadError('No se pudo subir la imagen.');}finally{setUploading(false);}
  }
  return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);onSave({name:f.get('name'),category:f.get('category'),size:f.get('size'),cost:Number(f.get('cost')),price:Number(f.get('price')),stock:Number(f.get('stock')),min:Number(f.get('min')),image});}}>
    <label>Nombre<input name="name" required/></label><div className="form-grid"><label>Categoría<input name="category" required/></label><label>Presentación<input name="size" defaultValue="750 ml" required/></label>
    <label>Costo (Bs)<input name="cost" type="number" min="0" step=".01" required/></label><label>Precio (Bs)<input name="price" type="number" min=".01" step=".01" required/></label>
    <label>Stock inicial<input name="stock" type="number" min="0" defaultValue="0" required/></label><label>Stock mínimo<input name="min" type="number" min="0" defaultValue="5" required/></label></div>
    <label>Foto en Cloudinary (opcional)<input type="file" accept="image/*" onChange={e=>upload(e.target.files[0])}/></label>{uploadError&&<p className="error">{uploadError}</p>}
    <button className="primary full" disabled={busy||uploading}>{uploading?'Subiendo…':'Guardar producto'}</button></form>;
}
