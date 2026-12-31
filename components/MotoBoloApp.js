'use client';
import { PAYMENTS } from '../lib/payments.js';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Moon, Sun } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { useUnsavedForms, UnsavedPrompt } from './useUnsavedForms';
import { Icon } from '../lib/icons';
import { money } from '../lib/format';
import { sameBusinessDay } from '../lib/date';
import ProductVisual from './ProductVisual';
import CatalogModule from './admin/CatalogModule';
import { duplicateProductGroups, catalogCategories, catalogPresentations, catalogProductFields, normalizeCatalogText, presentationKey } from '../lib/catalog';
import CatalogField from './CatalogField';
import AdminSelect from './AdminSelect';
import { adminGroups, moduleInfo, groupFor, adminModulePath } from '../lib/adminNavigation';
import { replenishment, expectedCash } from '../lib/business';
import CashFields from './CashFields';

import { createDemo } from '../lib/demo';
import { applyCommerceAction, withCommerce, effectivePrice } from '../lib/commerce';
import CommercePanel, { CustomerSelect } from './CommercePanel';
import BannersPanel from './BannersPanel';
import ReviewsModule from './admin/ReviewsModule';
import PublicContentModule from './admin/PublicContentModule';
import DioxilifeModuleWorkspace from './admin/DioxilifeModuleWorkspace';
import SaleReceipt from './SaleReceipt';
import EmployeesPanel, { EmployeeSelect } from './EmployeesPanel';
import BusinessPanel from './BusinessPanel';
import LogoutButton from './LogoutButton';
import InstallAppButton from './InstallAppButton';
import { formUx } from './formUx';

const navigationAreas=['Operación','Inventario','Finanzas','Dioxilife','Administración'];

const shortDate = d => new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short' });
const time = d => new Date(d).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
const storageKey = 'moto-bolo-demo-v1';

function Brand() {
  return <div className="brand"><div className="brand-mark"><img src="/icon.png" alt="" width="44" height="44"/></div><div><strong>DIOXILIFE</strong><small>BOLIVIA · GESTIÓN</small></div></div>;
}
function Chart({ sales }) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const values = days.map(d => sales.filter(s => sameBusinessDay(s.date, d)).reduce((n, s) => n + s.total, 0));
  const max = Math.max(1000, Math.ceil(Math.max(...values) / 1000) * 1000);
  const pts = values.map((v, i) => [54 + i * 83, 160 - v / max * 132]);
  const line = pts.map(([x,y],i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
  return <div className="chart-wrap"><svg viewBox="0 0 570 194" role="img" aria-label="Ventas de los últimos siete días">
    <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#16a58a" stopOpacity=".28"/><stop offset="1" stopColor="#16a58a" stopOpacity=".025"/></linearGradient></defs>
    {[0,1,2,3].map(i => <g key={i}><line x1="54" x2="552" y1={28+i*44} y2={28+i*44} stroke="#e8e5df" strokeDasharray="4 4"/><text x="45" y={32+i*44} textAnchor="end" className="axis">{Math.round(max*(3-i)/3/100)/10}k</text></g>)}
    <path d={line + ' L552 160 L54 160 Z'} fill="url(#area)"/><path d={line} fill="none" stroke="#16a58a" strokeWidth="3" strokeLinejoin="round"/>
    {pts.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="4" fill="#16a58a" stroke="#fff" strokeWidth="2"/>)}
    {days.map((d,i) => <text key={i} x={54+i*83} y="185" textAnchor="middle" className="axis">{d.toLocaleDateString('es-BO',{weekday:'short'}).replace('.','')}</text>)}
  </svg></div>;
}
function Metric({ icon, label, value, note, tone }) {
  return <div className="metric"><div className={'metric-icon ' + tone}><Icon name={icon} size={22}/></div><div className="metric-label">{label}</div><strong>{value}</strong><small>{note}</small></div>;
}
function SalesTable({ sales,onReceipt }) {
  return <div className="table-scroll"><table><thead><tr><th>Venta</th><th>Fecha</th><th>Pago</th><th className="right">Total</th><th>Recibo</th></tr></thead>
    <tbody>{sales.length ? sales.map(s => <tr key={s.id}><td><b>#{s.id}</b></td><td>{shortDate(s.date)} · {time(s.date)}</td><td><span className="pill">{s.payment}</span></td><td className="right"><b>{money(s.total)}</b></td><td><button className="subtle" onClick={()=>onReceipt(s)}>Imprimir</button></td></tr>) : <tr><td colSpan="5">Todavía no hay ventas.</td></tr>}</tbody></table></div>;
}
function SalesHistory({ sales,onReceipt }) {
  const [limit,setLimit]=useState(20);
  return <><SalesTable sales={sales.slice(0,limit)} onReceipt={onReceipt}/>
    {sales.length>limit&&<button type="button" className="subtle history-more" onClick={()=>setLimit(limit+20)}>Ver más ({sales.length-limit} restantes)</button>}</>;
}
function PaymentQr({ total, qr }) {
  const [imageError, setImageError] = useState(false);
  return <div className="payment-qr" aria-label="Cobro mediante código QR">
    <div className="payment-qr-head"><div><b>Cobro por QR</b><small>Escanea para pagar</small></div><strong>{money(total)}</strong></div>
    {!imageError ? <img src={qr||'/payment-qr.png'} alt="Código QR para realizar el pago" onError={() => setImageError(true)} /> :
      <div className="payment-qr-empty"><Icon name="qr" size={28}/><b>Falta cargar el QR de cobro</b><small>Agrega la imagen en <code>public/payment-qr.png</code>.</small></div>}
    <p>Verifica el pago antes de confirmar la venta.</p>
  </div>;
}
export default function Home({ initialPage='dashboard' } = {}) {
  const router=useRouter();
  const {confirmLeave,saved,failed,prompt,answer}=useUnsavedForms();
  const [theme,setTheme]=useState('light');
  useEffect(()=>{
    try {if(localStorage.getItem('mb-admin-theme')==='dark')setTheme('dark');} catch {}
    return ()=>{delete document.documentElement.dataset.adminTheme;};
  },[]);
  useEffect(()=>{document.documentElement.dataset.adminTheme=theme;},[theme]);
  function toggleTheme(){
    const next=theme==='light'?'dark':'light';
    setTheme(next);
    try {localStorage.setItem('mb-admin-theme',next);} catch {}
  }
  const [data, setData] = useState(null), [mode, setMode] = useState(''), [page, setPage] = useState(initialPage);
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [modal, setModal] = useState('');
  const [search, setSearch] = useState(''), [cart, setCart] = useState({}), [payment, setPayment] = useState('Efectivo');
  const [onlyLow,setOnlyLow]=useState(false);
  const [busy, setBusy] = useState(false), [menu, setMenu] = useState(false);
  const pending = useRef(null), inFlight = useRef(false);
  const revision=useRef(0), lastPage=useRef({});
  const [employeeId,setEmployeeId]=useState('');
  const [reportSection,setReportSection]=useState('overview');
  const [customerId,setCustomerId]=useState(''), [receipt,setReceipt]=useState(null);
  useEffect(() => {
    fetch('/api/store').then(r => r.json()).then(result => {
      if (result.error) throw Error(result.error);
      if (result.mode === 'neon') { setMode('neon'); setData(result.data); }
      else {
        setMode('demo');
        try { const saved = localStorage.getItem(storageKey); setData(withCommerce(saved ? JSON.parse(saved) : createDemo())); }
        catch { setData(withCommerce(createDemo())); }
      }
    }).catch(e => setError(e.message || 'No se pudo cargar el sistema.'));
  }, []);
  useEffect(() => { if (notice) { toast.success(notice); setNotice(''); } }, [notice]);
  useEffect(()=>{
    if(!employeeId||!data?.staff)return;
    const active=data.staff.employees.some(e=>e.id===Number(employeeId)&&e.active&&data.staff.shifts.some(s=>s.employeeId===e.id&&!s.endedAt));
    if(!active)setEmployeeId('');
  },[data?.staff,employeeId]);
  const go = async p => {
    if(p===page){setMenu(false);return true;}
    if(inFlight.current||!await confirmLeave())return false;
    lastPage.current[groupFor(p)?.id]=p;
    const route=adminModulePath(p);
    if(route)router.push(route,{scroll:false});
    setPage(p);setSearch('');setOnlyLow(false);setMenu(false);setError('');
    window.scrollTo({top:0,behavior:'instant'});
    return true;
  };
  const currentGroup=groupFor(page);
  useEffect(()=>{
    if(mode!=='neon'||modal)return;
    let active=true,running=false;
    async function refresh(){
      if(document.hidden||inFlight.current||running)return;
      const version=revision.current;running=true;
      try{
        const r=await fetch('/api/store',{cache:'no-store'}), result=await r.json();
        if(active&&r.ok&&result.mode==='neon'&&!result.error&&!inFlight.current&&version===revision.current)setData(result.data);
      }catch{}finally{running=false;}
    }
    const timer=setInterval(refresh,30000);
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[mode,modal]);
  async function act(action, message) {
    if(inFlight.current)return false;
    revision.current++;
    if(employeeId&&(action.type==='sale'||(action.type==='orderStatus'&&action.status==='Entregado')))action={...action,employeeId:Number(employeeId)};
    if(customerId&&action.type==='sale')action={...action,customerId:Number(customerId)};
    inFlight.current=true;
    const key=JSON.stringify(action);
    if(pending.current?.key!==key)pending.current={key,id:crypto.randomUUID()};
    action={...action,requestId:pending.current.id};
    setBusy(true); setError('');
    try {
      if (mode === 'neon') {
        const r = await fetch('/api/store', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(action) });
        const result = await r.json(); if (!r.ok || result.error) throw Error(result.error || 'No se pudo guardar.');
        setData(result.data);
      } else {
        const next = applyCommerceAction(data, action); localStorage.setItem(storageKey, JSON.stringify(next)); setData(next);
      }
      if(action.type==='shiftEnd'&&Number(employeeId)===action.employeeId)setEmployeeId('');
      if(action.type==='sale')setCustomerId('');
      pending.current=null;
      const clean=saved();if(clean)setModal('');
      setNotice(clean?message:message+' Hay cambios nuevos sin guardar.');
      return clean;
    } catch (e) { failed();setError(e.message); return false; } finally { inFlight.current=false; setBusy(false); }
  }
  const today = data?.sales.filter(s => sameBusinessDay(s.date, new Date())) || [];
  const todayTotal = today.reduce((n,s) => n+s.total,0);
  const todayReturns=(data?.business?.returns||[]).filter(r=>sameBusinessDay(r.date,new Date()));
  const returnedToday=todayReturns.flatMap(r=>{const sale=data?.sales.find(s=>s.id===r.saleId);return r.items.map(item=>{const line=sale?.items.find(i=>i.productId===item.productId);return {price:line?.price||0,cost:line?.cost||0,qty:item.qty};});});
  const todayNetSales=todayTotal-returnedToday.reduce((n,item)=>n+item.price*item.qty,0);
  const todayCost=today.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.cost*i.qty,0),0)-returnedToday.reduce((n,item)=>n+item.cost*item.qty,0);
  const todayExpenses=(data?.business?.expenses||[]).filter(e=>sameBusinessDay(e.date,new Date())).reduce((n,e)=>n+Number(e.amount||0),0);
  const profit=todayNetSales-todayCost-todayExpenses;
  const low = data?.products.filter(p => p.stock <= p.min) || [];
  const pendingOrders=(data?.business?.orders||[]).filter(o=>['Pendiente','Confirmado','Preparando'].includes(o.status)).length;
  const suggested=page==='stock'&&data?new Map(replenishment(data.products,data.sales,data.business?.returns||[]).map(p=>[p.id,p.suggested])):new Map();
  const duplicateGroups=data&&page==='products'?duplicateProductGroups(data.products):[];
  const recent = [...(data?.sales || [])].sort((a,b) => new Date(b.date)-new Date(a.date));
  const filtered = (data?.products || []).filter(p => (page!=='stock'||!onlyLow||p.stock<=p.min)&&(p.name+' '+p.category+' '+(p.barcode||'')).toLowerCase().includes(search.toLowerCase()));
  const cartItems = Object.entries(cart).map(([id,qty]) => ({ product: data?.products.find(p => p.id === Number(id)), qty })).filter(i => i.product && i.qty > 0);
  const priceOf=p=>effectivePrice(p,data?.commerce?.promotions||[]);
  const total = cartItems.reduce((n,i) => n+i.qty*priceOf(i.product),0);
  function add(p, delta) { setCart(c => ({...c, [p.id]: Math.max(0, Math.min(p.stock, (c[p.id] || 0)+delta))})); }
  function scanProduct(e){
    if(page!=='sales'||e.key!=='Enter'||!search.trim())return;
    const matches=data.products.filter(p=>p.barcode&&String(p.barcode).trim()===search.trim());
    if(matches.length!==1)return;
    e.preventDefault();
    const p=matches[0];
    if((cart[p.id]||0)>=p.stock){toast.error('No hay más unidades disponibles.');return;}
    add(p,1);setSearch('');toast.success('Producto agregado', {id:'scan',description:p.name});
  }
  async function checkout() {
    if (await act({type:'sale', payment, items:cartItems.map(i => ({productId:i.product.id,qty:i.qty}))}, 'Venta registrada correctamente.')) setCart({});
  }
  function exportSales() {
    const rows = [['Venta','Fecha','Pago','Total'], ...recent.map(s => [s.id,s.date,s.payment,s.total])];
    const blob = new Blob(['\ufeff'+rows.map(r => r.join(';')).join('\n')], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href=url; a.download='dioxilife-ventas.csv'; a.click(); URL.revokeObjectURL(url);
  }
  const openSession=data?.business?.sessions?.find(c=>!c.closedAt);
  return <>
    <div className="shell">
      <aside className={'sidebar '+(menu?'show':'')}><Brand/>
        <nav aria-label="Navegación administrativa">{navigationAreas.map(area=><div className="nav-group" key={area}>
          <div className="nav-label">{area}</div>
          {adminGroups.filter(g=>g.area===area).map(g=><button key={g.id} aria-current={currentGroup?.id===g.id?'true':undefined} className={currentGroup?.id===g.id?'active':''} onClick={() => go(lastPage.current[g.id]||g.pages[0])}><Icon name={g.icon}/><span>{g.label}</span>{currentGroup?.id===g.id && <i/>}</button>)}
        </div>)}</nav>
        <div className="side-bottom"><LogoutButton/></div>
      </aside>
      {menu && <button className="scrim" aria-label="Cerrar menú" onClick={() => setMenu(false)}/>}
      <main><header className="topbar"><button className="mobile-menu" onClick={() => setMenu(true)} aria-label="Abrir menú"><Icon name="menu"/></button><div className="crumb"><i className="crumb-root" style={{fontStyle:'normal'}}>Dioxilife Bolivia</i> <span>/</span> <b>{moduleInfo(page)?.label}</b></div><div className="top-date"><Icon name="calendar" size={17}/>{data ? new Date().toLocaleDateString('es-BO',{day:'numeric',month:'long',year:'numeric'}) : ''}</div><a className="admin-view-store" href="/" target="_blank" rel="noreferrer"><Icon name="bag" size={17}/><span>Ver tienda</span><Icon name="external" size={14}/></a><InstallAppButton/><NotificationBell mode={mode} data={data} onNavigate={go}/><button className="theme-toggle" onClick={toggleTheme} aria-label={theme==='light'?'Activar tema oscuro':'Activar tema claro'} title={theme==='light'?'Tema oscuro':'Tema claro'}>{theme==='light'?<Moon size={19} strokeWidth={1.75}/>:<Sun size={19} strokeWidth={1.75}/>}</button></header>
      <div className="content">
        {currentGroup?.pages.length>1&&<nav className="module-tabs" aria-label={currentGroup.label}>
          <span>{currentGroup.label}</span>{currentGroup.pages.map(id=><button key={id} className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={()=>go(id)}>{moduleInfo(id).label}</button>)}
        </nav>}
        {error && <div className="error">{error}<button onClick={() => setError('')} aria-label="Cerrar"><Icon name="close" size={16}/></button></div>}
        {!data && !error && <p>Cargando Dioxilife Bolivia…</p>}
        {data && page==='dashboard' && <>
          <div className="section-heading"><div><h1>Resumen</h1><p>Actividad de hoy</p></div><button className="primary" onClick={() => go(data.cash.open?'sales':'cash')}><Icon name={data.cash.open?'plus':'cash'} size={18}/> {data.cash.open?'Nueva venta':'Abrir caja'}</button></div>
          {pendingOrders>0&&<div className="work-alert"><Icon name="receipt"/><div><b>{pendingOrders} pedidos por atender</b><small>Revisa los pedidos de la tienda web.</small></div><button className="subtle" onClick={()=>go('orders')}>Ver pedidos <Icon name="arrow" size={16}/></button></div>}
          <div className="metrics">
            <Metric icon="dollar" label="Ventas netas de hoy" value={money(todayNetSales)} note="Ventas menos devoluciones" tone="amber"/>
            <Metric icon="receipt" label="Transacciones" value={today.length} note="Ventas registradas hoy" tone="blue"/>
            <Metric icon="chart" label="Utilidad neta estimada" value={money(profit)} note="Después de costos y gastos" tone="mint"/>
            <Metric icon="alert" label="Stock bajo" value={low.length} note="Productos por reponer" tone="rose"/>
          </div>
          <div className="panels"><section className="card chart-card"><div className="card-head"><div><div className="kicker">RENDIMIENTO</div><h3>Ventas de la semana</h3></div><span className="period"><Icon name="calendar" size={15}/> 7 días</span></div><Chart sales={data.sales}/></section>
          <section className="card low-card"><div className="card-head"><div><div className="kicker">INVENTARIO</div><h3>Stock bajo</h3></div><span className="count">{low.length}</span></div>
            <div className="low-list">{low.length ? low.slice(0,4).map(p => <div className="low-row" key={p.id}><ProductVisual product={p} small/><div className="low-name"><b>{p.name}</b><small>{p.category} · {p.size}</small></div><span className="stock-pill">{p.stock} uds.</span></div>) : <p>Todos los productos tienen stock suficiente.</p>}</div>
            <button className="text-link" onClick={async() => {if(await go('stock'))setOnlyLow(true);}}>Ver stock bajo <Icon name="arrow" size={16}/></button>
          </section></div>
          <section className="card recent"><div className="card-head"><div><div className="kicker">MOVIMIENTOS</div><h3>Ventas recientes</h3></div><button className="text-link" onClick={() => go('reports')}>Ver reportes <Icon name="arrow" size={16}/></button></div><SalesTable sales={recent.slice(0,5)} onReceipt={setReceipt}/></section>
        </>}
        {data&&page==='products'&&<CatalogModule data={data} mode={mode} products={filtered} duplicateGroups={duplicateGroups} search={search} onSearch={setSearch}
          onNewProduct={()=>setModal('product')} onEditProduct={id=>setModal('edit:'+id)} onEditContent={id=>setModal('content:'+id)} onEditBarcode={id=>setModal('barcode:'+id)}/>}
        {data && ['stock','sales'].includes(page) && <>
          <div className="page-head"><div><h1>{moduleInfo(page).label}</h1><p>{page==='sales'?'Agrega productos al carrito y registra la venta.':page==='products'?'Administra el catálogo de tu negocio.':'Consulta existencias y registra entradas o salidas.'}</p></div>
            {page==='products' && <button className="primary" onClick={() => setModal('product')}><Icon name="plus" size={18}/> Nuevo producto</button>}</div>
          {!!duplicateGroups.length&&<details className="card duplicate-review"><summary>Posibles duplicados · {duplicateGroups.length}</summary>
            <p>Coinciden en nombre y presentación. Revisa los registros antes de modificarlos.</p>
            {duplicateGroups.map(group=><div className="business-entry" key={group[0].id}>{group.map(p=><div key={p.id}>#{p.id} · {p.name} · {p.size||'Sin presentación'}</div>)}</div>)}
          </details>}
          {page==='sales'&&cartItems.length>0&&<button className="mobile-cart-jump" onClick={()=>document.getElementById('sale-cart')?.scrollIntoView({behavior:'smooth'})}>
            <Icon name="sales"/> Ver carrito <b>{money(total)}</b> <Icon name="arrow" size={17}/></button>}
          <div className={page==='sales'?'pos-layout':''}><section className="card catalog"><div className="search"><Icon name="search" size={19}/><input aria-label="Buscar producto" placeholder={page==='sales'?'Buscar o escanear código…':'Buscar producto o categoría…'} value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={scanProduct}/></div>
            {page==='stock'&&<div className="stock-filters"><button className={!onlyLow?'selected':''} onClick={()=>setOnlyLow(false)}>Todos</button><button className={onlyLow?'selected':''} onClick={()=>setOnlyLow(true)}>Stock bajo · {low.length}</button></div>}
            {page==='sales' ? <div className="product-grid">{filtered.map(p => <button key={p.id} className="product-tile" disabled={!p.stock} onClick={() => add(p,1)}><ProductVisual product={p}/><b>{p.name}</b><small>{p.size} · {p.stock} uds.</small><strong>{money(priceOf(p))}</strong></button>)}</div> :
            <div className="table-scroll product-table"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th>{page==='stock'&&<th>Reponer</th>}{['stock','products'].includes(page)&&<th/>}</tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-cell"><ProductVisual product={p} small/><b>{p.name}</b></div></td><td>{p.category}</td><td>{money(p.price)}</td><td><span className={p.stock<=p.min?'stock-pill':'pill'}>{p.stock} uds.</span></td>{page==='stock'&&<td>{suggested.has(p.id)?suggested.get(p.id)+' uds.':'—'}</td>}{page==='stock'&&<td><button className="subtle" onClick={()=>setModal('stock:'+p.id)}>Ajustar</button></td>}{page==='products'&&<td><div className="business-actions">{((data.business&&data.catalogContent)||mode==='demo')?<button className="subtle" onClick={()=>setModal('edit:'+p.id)}>Editar</button>:<>{data.catalogContent&&<button className="subtle" onClick={()=>setModal('content:'+p.id)}>Ficha web</button>}{data.business&&<button className="subtle" onClick={()=>setModal('barcode:'+p.id)}>Código</button>}</>}</div></td>}</tr>)}</tbody></table>{!filtered.length&&<p>Sin resultados.</p>}</div>}
          </section>
          {page==='sales' && <section className="card cart" id="sale-cart"><h3>Carrito de venta</h3><EmployeeSelect staff={data.staff} value={employeeId} onChange={setEmployeeId}/><CustomerSelect commerce={data.commerce} value={customerId} onChange={setCustomerId}/>{!data.cash.open&&<p className="error">Abre la caja para vender.</p>}
            {cartItems.length ? cartItems.map(({product:p,qty})=><div className="cart-row" key={p.id}><div><b>{p.name}</b><small>{money(priceOf(p)*qty)}</small></div><div className="stepper"><button onClick={()=>add(p,-1)}>−</button>{qty}<button onClick={()=>add(p,1)}>+</button></div></div>) : <p>Selecciona un producto para comenzar.</p>}
            <div className="cart-total"><span>Total</span><strong>{money(total)}</strong></div><label>Método de pago<AdminSelect value={payment} onChange={e=>setPayment(e.target.value)}>{PAYMENTS.map(x=><option key={x}>{x}</option>)}</AdminSelect></label>
            {payment==='QR'&&<PaymentQr total={total} qr={data.paymentQr}/>}
            <button className="primary full" disabled={!cartItems.length||busy||!data.cash.open} onClick={checkout}><Icon name="check" size={18}/> Confirmar venta</button></section>}
          </div>
        </>}
        {data && page==='cash' && <><div className="page-head"><div><div className="kicker">OPERACIONES</div><h1>Caja</h1><p>Controla la apertura y el cierre de caja.</p></div></div>
          </>}
        {data && page==='reports' && <><div className="page-head"><div><div className="kicker">ANÁLISIS</div><h1>Reportes de gestión</h1><p>Ventas, utilidad, reposición e inventario por período.</p></div><button className="primary" onClick={exportSales}><Icon name="download" size={18}/> Exportar ventas CSV</button></div>
          {data.business&&<BusinessPanel page="reports" data={data} act={act} busy={busy} reportSection={reportSection} setReportSection={setReportSection}/>}
          {reportSection==='overview'&&<section className="card recent"><h3>Historial de ventas</h3><SalesHistory sales={recent} onReceipt={setReceipt}/></section>}</>}
        {data&&['customers','payables','promotions'].includes(page)&&<>
          <div className="page-head"><div><h1>{moduleInfo(page)?.label}</h1></div></div>
          <CommercePanel key={page} page={page} data={data} act={act} busy={busy}/></>}
        {data&&page==='banners'&&<>
          <div className="page-head"><div><div className="kicker">TIENDA PÚBLICA</div><h1>Banners y QR</h1></div></div>
          <BannersPanel data={data} act={act} busy={busy} demo={mode==='demo'}/></>}
        {data&&page==='reviews'&&<ReviewsModule/>}
        {data&&['applications','protocols','branches'].includes(page)&&<PublicContentModule key={page} type={page}/>}
          {data&&['multilevel','foodTests','followUp'].includes(page)&&<DioxilifeModuleWorkspace key={page} type={page}/>}
        {data&&page==='employees'&&<><div className="page-head"><div><div className="kicker">GESTIÓN COMERCIAL</div><h1>Empleados</h1></div></div><EmployeesPanel data={data} act={act} busy={busy}/></>}
        {data&&['purchases','suppliers','orders','expenses','returns'].includes(page)&&<>
          <div className="page-head"><div><h1>{page==='purchases'?'Gestión de compras':moduleInfo(page)?.label}</h1></div></div>
          <BusinessPanel key={page} page={page} data={data} act={act} busy={busy} employeeId={employeeId} setEmployeeId={setEmployeeId}/>
        </>}
        {data?.business&&page==='cash'&&<BusinessPanel page={page} data={data} act={act} busy={busy} employeeId={employeeId} setEmployeeId={setEmployeeId} onToggleCash={()=>setModal('cash')}/>}
      </div></main>
      <nav className="mobile-dock" aria-label="Accesos rápidos">
        {[['dashboard','Inicio','dashboard'],['sales','Vender','sales'],['orders','Pedidos','receipt']].map(([id,label,icon])=><button key={id} className={page===id?'active':''} onClick={()=>go(id)}><Icon name={icon}/><span>{label}</span></button>)}
        <button className={!['dashboard','sales','orders'].includes(page)?'active':''} onClick={()=>setMenu(true)}><Icon name="menu"/><span>Más</span></button>
      </nav>
    </div>
    {receipt&&<SaleReceipt sale={receipt} customer={data?.commerce?.customers.find(c=>c.id===receipt.customerId)} onClose={()=>setReceipt(null)}/>}
    {modal && data && <div className="overlay" onClick={async e=>{if(!busy&&e.target===e.currentTarget&&await confirmLeave(e.currentTarget))setModal('')}}><div className="dialog" data-form-scope><div className="dialog-head"><h3>{modal==='product'?'Nuevo producto':modal.startsWith('edit:')?'Editar producto':modal==='cash'?(data.cash.open?'Cerrar caja':'Abrir caja'):modal.startsWith('content:')?'Ficha de tienda':modal.startsWith('barcode:')?'Código de barras':'Ajustar inventario'}</h3><button className="subtle" data-discard disabled={busy} onClick={()=>setModal('')} aria-label="Cerrar"><Icon name="close"/></button></div>
      {error&&<div className="error">{error}</div>}
      {modal==='product' && <ProductForm products={data.products} busy={busy} barcodeEnabled={!!data.business} boxes={!!data.reporting} onClose={()=>setModal('')} onSave={(p,box)=>act({type:'product',product:p,box},'Producto creado.')}/>}
      {modal.startsWith('edit:')&&(()=>{const p=data.products.find(x=>x.id===Number(modal.split(':')[1]));return p&&<><ProductForm boxes={!!data.reporting} key={p.id} products={data.products} initial={p} busy={busy} barcodeEnabled onClose={()=>setModal('')} onSave={(v,box)=>act({type:'productEdit',box,productId:p.id,product:v},'Producto actualizado.')}/></>;})()}
      {modal.startsWith('content:')&&(()=>{const p=data.products.find(x=>x.id===Number(modal.split(':')[1]));return p&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'productContent',productId:p.id,brand:f.get('brand'),description:f.get('description')},'Ficha web actualizada.')}}>
        <p>{p.name}</p><label>Marca<input name="brand" maxLength="100" defaultValue={p.brand||''}/></label>
        <label>Descripción<textarea name="description" maxLength="2000" defaultValue={p.description||''} rows="5"/></label>
        <div className="form-actions"><button type="button" className="subtle" data-discard="" disabled={busy} onClick={()=>setModal('')}>Cancelar</button>
        <button className="primary" disabled={busy}>Guardar ficha</button></div></form>;})()}
      {modal.startsWith('barcode:') && <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'productDetails',productId:Number(modal.split(':')[1]),barcode:f.get('barcode')},'Código actualizado.')}}>
        <label>Código de barras<input name="barcode" defaultValue={data.products.find(p=>p.id===Number(modal.split(':')[1]))?.barcode||''}/></label><button className="primary" disabled={busy}>Guardar</button></form>}
      {modal.startsWith('stock:') && <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'stock',productId:Number(modal.split(':')[1]),qty:Number(f.get('qty')),reason:f.get('reason')},'Inventario actualizado.')}}>
        <p>{data.products.find(p=>p.id===Number(modal.split(':')[1]))?.name}</p><label>Cantidad (+ entrada, − salida)<input name="qty" type="number" required step="1"/></label><label>Motivo<input name="reason" required placeholder="Compra, rotura…"/></label><div className="form-actions"><button type="button" className="subtle" data-discard="" disabled={busy} onClick={()=>setModal('')}>Cancelar</button>
        <button className="primary" disabled={busy}>Guardar ajuste</button></div></form>}
      {modal==='cash' && <form className="business-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'cash',initial:Number(f.get('initial')||0),counted:data.cash.open&&data.business?Number(f.get('counted')):undefined},data.cash.open?'Caja cerrada.':'Caja abierta.')}}>
        <CashFields open={data.cash.open} expected={openSession?expectedCash(data,openSession):undefined}/>
        <div className="form-actions"><button type="button" className="subtle" data-discard="" disabled={busy} onClick={()=>setModal('')}>Cancelar</button>
        <button className="primary" disabled={busy}>Confirmar</button></div></form>}
    </div></div>}
    {prompt&&<UnsavedPrompt answer={answer}/>}
  </>;
}
function ProductForm({ onSave, onClose, busy, barcodeEnabled, products, initial=null, boxes=false }) {
  const [image,setImage]=useState(initial?.image||''), [uploadError,setUploadError]=useState(''), [uploading,setUploading]=useState(false);
  const [category,setCategory]=useState(initial?.category||''), [size,setSize]=useState(initial?.size||'750 ml');
  async function upload(file) {
    if (!file) return;
    setUploading(true);setUploadError('');
    try {
      const form=new FormData();form.append('file',file);
      const response=await fetch('/api/images',{method:'POST',body:form});
      const result=await response.json();
      if(!response.ok||!result.url)throw Error(result.error||'No se pudo subir la imagen.');
      setImage(result.url);
    } catch(e){setUploadError(e.message||'No se pudo subir la imagen.');}finally{setUploading(false);}
  }
  return <form className="product-form" {...formUx} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);onSave(catalogProductFields({name:f.get('name'),category,size,cost:Number(f.get('cost')),price:Number(f.get('price')),...(!initial?{stock:Number(f.get('stock'))}:{}),min:Number(f.get('min')),target:Number(f.get('target')),barcode:String(f.get('barcode')||''),brand:String(f.get('brand')||''),description:String(f.get('description')||''),image},products),f.has('box')?Number(f.get('box')||0):undefined);}}>
    <fieldset className="product-form-section"><legend>Datos del producto</legend>
    <label>Nombre<input name="name" maxLength="200" defaultValue={initial?.name||''} required/></label>
    <div className="form-grid"><CatalogField label="Categoría" name="category" value={category} onChange={setCategory} options={catalogCategories(products)} normalize={normalizeCatalogText}/>
    <CatalogField label="Presentación" name="size" value={size} onChange={setSize} options={catalogPresentations(products,true)} normalize={presentationKey}/></div>
    {barcodeEnabled&&<label>Código de barras (opcional)<input name="barcode" maxLength="100" defaultValue={initial?.barcode||''}/></label>}
    <label>Marca (opcional)<input name="brand" maxLength="100" defaultValue={initial?.brand||''}/></label>
    </fieldset>
    <fieldset className="product-form-section"><legend>Precio e inventario</legend>
    <div className="form-grid">
    <label>Costo (Bs)<input name="cost" type="number" min="0" step=".01" defaultValue={initial?.cost??''} required/></label>
    <label>Precio (Bs)<input name="price" type="number" min=".01" step=".01" defaultValue={initial?.price??''} required/></label>
    {!initial&&<label>Stock inicial<input name="stock" type="number" min="0" step="1" defaultValue="0" required/></label>}
    <label>Alertar al llegar a<input name="min" type="number" min="0" step="1" defaultValue={initial?.min??5} required/></label>
    <label>Reponer hasta<input name="target" type="number" min={initial?.min??5} step="1" defaultValue={initial?.target??Math.max((initial?.min??5)*2,10)} required/></label>
    {boxes&&<label>Unidades por caja (opcional)<input name="box" type="number" min="2" max="1000" step="1" defaultValue={initial?.box||''}/></label>}</div>
    </fieldset>
    <fieldset className="product-form-section"><legend>Contenido de la tienda</legend>
    <label>Descripción para la tienda (opcional)<textarea name="description" maxLength="2000" rows="3" defaultValue={initial?.description||''}/></label>
    <input type="hidden" name="image" value={image}/>
    {image&&<div className="business-actions"><img src={image} alt="Foto actual" width="56" height="56" style={{objectFit:'contain'}}/><button type="button" className="subtle" data-mark-dirty onClick={()=>setImage('')}>Quitar foto</button></div>}
    <label>Foto en Cloudinary (opcional)<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target.files[0])}/></label>
    </fieldset>
    {uploadError&&<p className="error">{uploadError}</p>}
    <div className="form-actions"><button type="button" className="subtle" data-discard="" disabled={busy} onClick={onClose}>Cancelar</button>
        <button className="primary" disabled={busy||uploading}>{uploading?'Subiendo…':initial?'Guardar cambios':'Guardar producto'}</button></div></form>;
}
