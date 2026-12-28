'use client';
import { useState } from 'react';
import { expectedCash } from '../lib/business';
import { money } from '../lib/format';
import { businessDay, dayKey } from '../lib/date';
import { EmployeeSelect } from './EmployeesPanel';
import { CustomerSelect } from './CommercePanel';
import { RevenueChart, ProfitChart } from './ReportCharts';


const date=d=>new Date(d).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'});
const payments=['Efectivo','QR','Transferencia','Tarjeta'];
const field=(f,k)=>String(f.get(k)||'').trim();
const number=(f,k)=>Number(f.get(k));
const dateFromKey=key=>new Date(`${key}T12:00:00-04:00`);
const addDays=(date,days)=>{const next=new Date(date);next.setDate(next.getDate()+days);return next;};
const shortDay=d=>new Intl.DateTimeFormat('es-BO',{timeZone:'America/La_Paz',weekday:'short',day:'2-digit',month:'2-digit'}).format(d).replace('.','');
function reportWindow(period, anchor) {
  const selected=dateFromKey(anchor);
  if(period==='day')return {start:selected,end:selected,label:'Día seleccionado'};
  if(period!=='month') {
    const days=Number(period),start=addDays(selected,-days+1);
    return {start,end:selected,label:`Últimos ${days} días`};
  }
  const start=new Date(selected.getFullYear(),selected.getMonth(),1);
  const end=new Date(selected.getFullYear(),selected.getMonth()+1,0);
  return {start,end,label:selected.toLocaleDateString('es-BO',{month:'long',year:'numeric'})};
}
function makeReportPreview() {
  const products=[
    {id:99001,name:'Vino Tinto Reserva',brand:'Casa Andina',category:'Vinos',size:'750 ml',cost:48,price:75,stock:8,min:5,target:12},
    {id:99002,name:'Singani Etiqueta Negra',brand:'Casa Real',category:'Singanis',size:'750 ml',cost:62,price:95,stock:4,min:5,target:10},
    {id:99003,name:'Singani Tradicional',brand:'Los Parrales',category:'Singanis',size:'750 ml',cost:39,price:62,stock:14,min:6,target:15},
    {id:99004,name:'Whisky 12 años',brand:'Valle Alto',category:'Whisky',size:'750 ml',cost:155,price:215,stock:3,min:4,target:8},
    {id:99005,name:'Coca-Cola',brand:'Coca-Cola',category:'Gaseosas',size:'2 L',cost:12,price:18,stock:5,min:5,target:15},
  ];
  const sales=[];
  for(let offset=29;offset>=0;offset--){
    const date=new Date();date.setDate(date.getDate()-offset);date.setHours(10+(offset%10),((offset*13)%6)*10,0,0);
    for(let i=0;i<1+(offset%3);i++){
      const p=products[(offset+i*2)%products.length],qty=1+((offset+i)%2);
      sales.push({id:98000+offset*3+i,date:date.toISOString(),payment:['Efectivo','QR','Transferencia'][(offset+i)%3],total:qty*p.price,items:[{productId:p.id,name:p.name,qty,price:p.price,cost:p.cost}]});
    }
  }
  const expenses=Array.from({length:8},(_,i)=>{const date=new Date();date.setDate(date.getDate()-i*4);date.setHours(18,0,0,0);return {id:97000+i,date:date.toISOString(),description:['Alquiler','Transporte','Servicios','Limpieza'][i%4],category:['Alquiler','Transporte','Servicios','Operación'][i%4],amount:[420,65,110,45][i%4],payment:['Efectivo','Transferencia'][i%2]};});
  return {products,sales,commerce:{payments:[]},business:{returns:[],expenses,purchases:[],cashMovements:[],sessions:[],inventorySnapshots:[],suppliers:[],supplierProducts:[]}};
}
const inWindow=(date,window)=>{const key=dateFromKey(dayKey(date));return key>=window.start&&key<=window.end;};
function MetricCard({label,value,note,tone}) {
  return <div className={'report-metric '+tone}><small>{label}</small><strong>{value}</strong><span>{note}</span></div>;
}
function Payment({name='payment'}) {
  return <select name={name}>{payments.map(p=><option key={p}>{p}</option>)}</select>;
}
function Lines({products,supplierProducts=[],supplierId=0}) {
  const supplierCost=productId=>supplierProducts.find(x=>x.supplierId===supplierId&&x.productId===productId)?.cost;
  const [lines,setLines]=useState([{productId:products[0]?.id||0,qty:1,cost:supplierCost(products[0]?.id)||products[0]?.cost||0}]);
  function update(index,patch){setLines(ls=>ls.map((l,i)=>i===index?{...l,...patch}:l));}
  function add(){const p=products.find(p=>!lines.some(l=>l.productId===p.id));if(p)setLines([...lines,{productId:p.id,qty:1,cost:supplierCost(p.id)||p.cost}]);}
  return <div className="business-lines">
    <input type="hidden" name="lines" value={JSON.stringify(lines)}/>
    {lines.map((l,i)=><div className="business-line" key={i}>
      <label>Producto<select value={l.productId} onChange={e=>{const p=products.find(p=>p.id===Number(e.target.value));update(i,{productId:p.id,cost:supplierCost(p.id)||p.cost});}}>
        {products.filter(p=>p.id===l.productId||!lines.some(x=>x.productId===p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <label>Cantidad<input type="number" min="1" step="1" required value={l.qty} onChange={e=>update(i,{qty:Number(e.target.value)})}/></label>
      <label>Costo unitario<input type="number" min="0" step=".01" required value={l.cost} onChange={e=>update(i,{cost:Number(e.target.value)})}/></label>
      <button type="button" className="subtle" disabled={lines.length===1} onClick={()=>setLines(lines.filter((_,j)=>j!==i))}>Quitar</button>
    </div>)}
    <button type="button" className="subtle" disabled={lines.length>=products.length} onClick={add}>Añadir producto</button>
  </div>;
}
function PanelForm({title,children,onSubmit,busy,disabled=false}) {
  const [open,setOpen]=useState(false);
  async function submit(e){e.preventDefault();const form=e.currentTarget;const ok=await onSubmit(new FormData(form));if(ok){form.reset();setOpen(false);}}
  return <section className="card business-form" data-form-scope>
    <button className="subtle" type="button" data-discard={open?'':undefined} onClick={()=>setOpen(!open)} disabled={disabled}>{open?'Cerrar formulario':'+ '+title}</button>
    {open&&<form onSubmit={submit}>{children}<button className="primary" disabled={busy}>Guardar</button></form>}
  </section>;
}
function Empty({children}){return <p className="business-empty">{children}</p>;}
function List({title,children}){return <section className="card business-list"><h3>{title}</h3>{children}</section>;}
function cashSessionSummary(data,session) {
  const b=data.business,start=new Date(session.openedAt).getTime(),end=session.closedAt?new Date(session.closedAt).getTime():Date.now();
  const inSession=value=>{const time=new Date(value).getTime();return time>=start&&time<=end;};
  const sales=data.sales.filter(s=>inSession(s.date));
  const returns=b.returns.filter(r=>r.sessionId===session.id||inSession(r.date));
  const gross=sales.reduce((n,s)=>n+Number(s.total||0),0);
  const soldCost=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+Number(i.cost||0)*Number(i.qty||0),0),0);
  const refunded=returns.reduce((n,r)=>n+Number(r.total||0),0);
  const refundCost=returns.reduce((n,r)=>{const sale=data.sales.find(s=>s.id===r.saleId);return n+r.items.reduce((v,i)=>v+Number(sale?.items.find(x=>x.productId===i.productId)?.cost||0)*i.qty,0);},0);
  const expenses=b.expenses.filter(e=>inSession(e.date));
  const expenseTotal=expenses.reduce((n,e)=>n+Number(e.amount||0),0);
  const netSales=gross-refunded,cost=soldCost-refundCost,profit=netSales-cost;
  const byPayment=payments.map(payment=>{const amount=sales.filter(s=>s.payment===payment).reduce((n,s)=>n+Number(s.total||0),0);const refund=returns.reduce((n,r)=>{const sale=data.sales.find(s=>s.id===r.saleId);return n+(sale?.payment===payment?Number(r.total||0):0);},0);const paid=expenses.filter(e=>e.payment===payment).reduce((n,e)=>n+Number(e.amount||0),0);const purchases=b.purchases.filter(p=>inSession(p.date)&&p.payment===payment).reduce((n,p)=>n+Number(p.total||0),0);const supplierPayments=(data.commerce?.payments||[]).filter(p=>inSession(p.date)&&p.payment===payment).reduce((n,p)=>n+Number(p.amount||0),0);const movements=payment==='Efectivo'?b.cashMovements.filter(m=>m.sessionId===session.id).reduce((n,m)=>n+Number(m.amount||0),0):0;const paidPurchases=purchases+supplierPayments;return {payment,amount:amount-refund,expenses:paid,purchases:paidPurchases,movements,net:amount-refund-paid-paidPurchases+movements};});
  const expected=expectedCash(data,session),counted=session.counted==null?null:Number(session.counted);
  return {sales,gross,netSales,cost,profit,expenses:expenseTotal,netProfit:profit-expenseTotal,expected,counted,difference:counted==null?null:counted-expected,byPayment};
}
function CashSessionSummary({data,session}) {
  const summary=cashSessionSummary(data,session);
  return <section className="card cash-session-summary"><div className="card-head"><div><div className="kicker">{session.closedAt?'CIERRE DE CAJA':'SESIÓN ABIERTA'}</div><h3>{session.closedAt?'Resumen del cierre':'Resumen antes del cierre'}</h3><small>{date(session.openedAt)}{session.closedAt?' → '+date(session.closedAt):' · en curso'}</small></div>{session.closedAt&&<span className={'result-badge '+(summary.difference===0?'positive':'negative')}>{summary.difference===0?'Caja cuadrada':'Diferencia '+money(summary.difference)}</span>}</div>
    <div className="cash-session-metrics"><div><small>Ventas netas</small><b>{money(summary.netSales)}</b></div><div><small>Costo vendido</small><b>{money(summary.cost)}</b></div><div><small>Gastos</small><b>{money(summary.expenses)}</b></div><div><small>Utilidad estimada</small><b>{money(summary.netProfit)}</b></div><div><small>Efectivo esperado</small><b>{money(summary.expected)}</b></div>{summary.counted!=null&&<div><small>Efectivo contado</small><b>{money(summary.counted)}</b></div>}</div>
    <div className="table-scroll"><table><thead><tr><th>Medio de pago</th><th className="right">Cobros netos</th><th className="right">Gastos</th><th className="right">Compras / pagos proveedor</th><th className="right">Movimientos</th><th className="right">Flujo neto</th></tr></thead><tbody>{summary.byPayment.map(row=><tr key={row.payment}><td>{row.payment}</td><td className="right">{money(row.amount)}</td><td className="right">{money(row.expenses)}</td><td className="right">{money(row.purchases)}</td><td className="right">{money(row.movements)}</td><td className="right">{money(row.net)}</td></tr>)}</tbody></table></div><p className="report-note">Utilidad estimada = ventas netas − costo vendido − gastos. El flujo incluye compras pagadas y movimientos de caja. El saldo físico se compara únicamente con efectivo contado.</p>
  </section>;
}
function OrderRow({order:o,act,busy,cashOpen,commerce}) {
  const [payment,setPayment]=useState('Efectivo');
  const [customer,setCustomer]=useState('');
  const next={Pendiente:'Confirmado',Confirmado:'Preparando',Preparando:'Entregado'}[o.status];
  const change=status=>act({type:'orderStatus',orderId:o.id,status,payment, ...(status==='Entregado'&&customer?{customerId:Number(customer)}:{})},'Pedido actualizado.');
  return <div className="business-entry"><div className="business-entry-head"><b>Pedido #{o.id}</b><span className="pill">{o.status}</span></div>
    <small>{date(o.date)} · {money(o.total)}</small><p>{o.items.map(i=>i.qty+' × '+i.name).join(' · ')}</p>
    {next&&<div className="business-actions">{next==='Entregado'&&<><label>Pago<select value={payment} onChange={e=>setPayment(e.target.value)}>{payments.map(p=><option key={p}>{p}</option>)}</select></label><CustomerSelect commerce={commerce} value={customer} onChange={setCustomer}/></>}
      <button className="primary" disabled={busy||(next==='Entregado'&&!cashOpen)} onClick={()=>change(next)}>{next}</button>
      <button className="subtle" disabled={busy} onClick={()=>change('Cancelado')}>Cancelar</button></div>}
    {next==='Entregado'&&!cashOpen&&<small>Abre la caja antes de entregar este pedido.</small>}
  </div>;
}
function OrdersList({orders,act,busy,cashOpen,commerce}) {
  const [filter,setFilter]=useState('active');
  const active=o=>['Pendiente','Confirmado','Preparando'].includes(o.status);
  const visible=orders.filter(o=>filter==='all'||(filter==='active'?active(o):!active(o)));
  return <List title="Pedidos de la tienda">
    <div className="stock-filters">{[['active','Por atender'],['closed','Finalizados'],['all','Todos']].map(([id,label])=>
      <button key={id} className={filter===id?'selected':''} onClick={()=>setFilter(id)}>{label}</button>)}</div>
    {visible.length?visible.map(o=><OrderRow key={o.id} order={o} act={act} busy={busy} cashOpen={cashOpen} commerce={commerce}/>):<Empty>No hay pedidos en esta sección.</Empty>}
  </List>;
}
function SupplierCard({supplier,products,supplierProducts,act,busy}) {
  const [productId,setProductId]=useState(products[0]?.id||0);
  const relation=supplierProducts.find(x=>x.supplierId===supplier.id&&x.productId===productId);
  const product=products.find(x=>x.id===productId);
  const phone=String(supplier.whatsapp||supplier.phone||'').replace(/\D/g,'');
  const linked=supplierProducts.filter(x=>x.supplierId===supplier.id);
  const reorder=linked.map(x=>({link:x,product:products.find(p=>p.id===x.productId)}))
    .filter(x=>x.product&&x.product.stock<=x.product.min)
    .map(x=>({...x,qty:Math.max(0,(x.product.target||x.product.min*2)-x.product.stock)}));
  const orderTotal=reorder.reduce((sum,x)=>sum+x.qty*Number(x.link.cost||0),0);
  const message=`Hola ${supplier.name}, quisiera consultar disponibilidad y hacer este pedido:\n`+
    reorder.map(x=>`- ${x.product.name}: ${x.qty} unidades × Bs ${Number(x.link.cost).toFixed(2)} = Bs ${(x.qty*Number(x.link.cost)).toFixed(2)}`).join('\n')+
    `\nTotal referencial: Bs ${orderTotal.toFixed(2)}. Por favor confirma disponibilidad y precio vigente.`;
  return <details className="business-entry supplier-card"><summary><b>{supplier.name}</b><small>{supplier.phone||'Sin teléfono'}{supplier.address?` · ${supplier.address}`:''}</small></summary>
    <div className="supplier-products">{linked.length?linked.map(x=>{const p=products.find(y=>y.id===x.productId);return p&&<div key={x.productId}><span>{p.category} · {p.brand||p.name} · {p.size}</span><b>{money(x.cost)} compra</b></div>; }):<Empty>Agrega los productos y costos que ofrece este proveedor.</Empty>}</div>
    <details className="supplier-edit"><summary>Editar contacto y catálogo</summary>
      <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'supplierSave',supplierId:supplier.id,name:field(f,'name'),phone:field(f,'phone'),address:field(f,'address'),whatsapp:field(f,'whatsapp')},'Proveedor actualizado.');}}>
        <label>Nombre<input name="name" defaultValue={supplier.name} required/></label>
        <div className="form-grid"><label>Teléfono<input name="phone" type="tel" defaultValue={supplier.phone||''}/></label><label>WhatsApp (con código de país)<input name="whatsapp" type="tel" defaultValue={supplier.whatsapp||''} placeholder="591..."/></label></div>
        <label>Dirección<input name="address" defaultValue={supplier.address||''}/></label><button className="subtle" disabled={busy}>Guardar contacto</button>
      </form>
      {products.length>0&&<form className="supplier-product-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'supplierProduct',supplierId:supplier.id,productId:Number(f.get('productId')),cost:Number(f.get('cost'))},'Precio del proveedor guardado.');}}>
        <label>Producto<select name="productId" value={productId} onChange={e=>setProductId(Number(e.target.value))}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Costo ofrecido (Bs)<input name="cost" type="number" min="0" step=".01" defaultValue={relation?.cost??product?.cost??0} key={`${supplier.id}:${productId}:${relation?.cost??''}`} required/></label>
        <button className="primary" disabled={busy}>Guardar precio</button>
      </form>}
    </details>
    {phone&&<a className="subtle supplier-order-link" href={`https://wa.me/${phone}${reorder.length?`?text=${encodeURIComponent(message)}`:''}`} target="_blank" rel="noreferrer">{reorder.length?`Preparar pedido · ${reorder.length} productos por reponer`:'Abrir WhatsApp del proveedor'}</a>}
    {reorder.length>0&&<button type="button" className="primary supplier-order-link" disabled={busy} onClick={()=>act({type:'supplierOrderCreate',supplierId:supplier.id,items:reorder.map(x=>({productId:x.product.id,qty:x.qty,cost:Number(x.link.cost||0)}))},'Orden de compra guardada como pendiente.')}>Registrar orden de compra</button>}
    {!phone&&<small>Agrega WhatsApp para preparar pedidos desde aquí.</small>}
  </details>;
}
function SupplierOrderRow({order,act,busy,supplier}) {
  const [quantities,setQuantities]=useState(()=>Object.fromEntries(order.items.map(i=>[i.productId,i.qty])));
  const [payment,setPayment]=useState('Por pagar');
  const next={Pendiente:'Enviado',Enviado:'Confirmado',Confirmado:'En tránsito'}[order.status];
  const hasReceivedUnits=Object.values(quantities).some(q=>Number(q)>0);
  return <div className="business-entry"><div className="business-entry-head"><b>Orden OC-{order.id} · {supplier?.name||'Proveedor'}</b><span className="pill">{order.status}</span></div>
    <small>{date(order.date)} · Estimado {money(order.totalEstimate)}</small>
    <p>{order.items.map(i=>`${i.qty} × ${i.name} · ${money(i.cost)}`).join('  |  ')}</p>
    {next&&<div className="business-actions"><button className="primary" disabled={busy} onClick={()=>act({type:'supplierOrderStatus',supplierOrderId:order.id,status:next},'Estado de la orden actualizado.')}>{next}</button><button className="subtle" disabled={busy} onClick={()=>act({type:'supplierOrderStatus',supplierOrderId:order.id,status:'Cancelado'},'Orden cancelada.')}>Cancelar</button></div>}
    {['Confirmado','En tránsito'].includes(order.status)&&<form className="supplier-product-form" onSubmit={e=>{e.preventDefault();act({type:'supplierOrderReceive',supplierOrderId:order.id,payment,items:order.items.map(i=>({productId:i.productId,qty:Number(quantities[i.productId]??0),cost:Number(i.cost)})).filter(i=>i.qty>0)},'Recepción registrada; inventario y costo actualizados.');}}>
      <b>Registrar recepción real</b>{order.items.map(i=><label key={i.productId}>{i.name} · pedidas {i.qty}<input type="number" min="0" step="1" value={quantities[i.productId]??0} onChange={e=>setQuantities(q=>({...q,[i.productId]:Number(e.target.value)}))}/></label>)}
      <label>Pago de esta recepción<select value={payment} onChange={e=>setPayment(e.target.value)}><option>Por pagar</option>{payments.map(p=><option key={p}>{p}</option>)}</select></label>
      <button className="primary" disabled={busy||!hasReceivedUnits}>Confirmar recepción y actualizar stock</button>
    </form>}
  </div>;
}
export default function BusinessPanel({page,data,act,busy,employeeId,setEmployeeId,reportTestMode=false,setReportTestMode=()=>{},reportSection,setReportSection}) {
  const b=data.business;
  const [saleId,setSaleId]=useState('');
  const [reportPeriod,setReportPeriod]=useState('day');
  const [reportAnchor,setReportAnchor]=useState(businessDay());
  const [reportCategory,setReportCategory]=useState('all');
  const [reportSnapshotId,setReportSnapshotId]=useState('');
  const [localReportSection,setLocalReportSection]=useState('overview');
  const activeReportSection=reportSection??localReportSection;
  const changeReportSection=setReportSection||setLocalReportSection;
  const [selectedSupplier,setSelectedSupplier]=useState(b?.suppliers?.[0]?.id||0);
  if(!b)return <section className="card"><p>Para habilitar estos módulos ejecuta db/002_business.sql en Neon.</p></section>;
  if(page==='purchases')return <div className="business-stack">
    <PanelForm title="Nuevo proveedor" busy={busy} onSubmit={f=>act({type:'supplier',name:field(f,'name'),phone:field(f,'phone'),address:field(f,'address'),whatsapp:field(f,'whatsapp')},'Proveedor registrado.')}>
      <label>Nombre<input name="name" maxLength="150" required/></label><div className="form-grid"><label>Teléfono<input name="phone" type="tel" maxLength="40"/></label><label>WhatsApp<input name="whatsapp" type="tel" maxLength="40" placeholder="591..."/></label></div><label>Dirección<input name="address" maxLength="250"/></label></PanelForm>
    <PanelForm title="Registrar compra / recepción" busy={busy} disabled={!b.suppliers.length||!data.products.length} onSubmit={f=>act({type:'purchase',supplierId:number(f,'supplier'),reference:field(f,'reference'),payment:field(f,'payment'),items:JSON.parse(f.get('lines'))},'Compra registrada, costos y existencias actualizados.')}>
      <label>Proveedor<select name="supplier" value={b.suppliers.some(s=>s.id===selectedSupplier)?selectedSupplier:b.suppliers[0]?.id||''} onChange={e=>setSelectedSupplier(Number(e.target.value))} required>{b.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Referencia de factura (opcional)<input name="reference"/></label><label>Pago<select name="payment"><option>Por pagar</option>{payments.map(p=><option key={p}>{p}</option>)}</select></label><Lines key={selectedSupplier} products={data.products} supplierProducts={b.supplierProducts||[]} supplierId={selectedSupplier}/></PanelForm>
    <List title="Proveedores y productos">{b.suppliers.length?b.suppliers.map(s=><SupplierCard key={s.id} supplier={s} products={data.products} supplierProducts={b.supplierProducts||[]} act={act} busy={busy}/>):<Empty>Registra un proveedor para comenzar.</Empty>}</List>
    <List title="Órdenes a proveedores">{(b.supplierOrders||[]).length?[...b.supplierOrders].map(o=><SupplierOrderRow key={o.id} order={o} supplier={b.suppliers.find(s=>s.id===o.supplierId)} act={act} busy={busy}/>):<Empty>Las órdenes creadas desde productos por reponer aparecerán aquí.</Empty>}</List>
    <List title="Compras registradas">{b.purchases.length?b.purchases.map(p=><div className="business-entry" key={p.id}><b>Compra #{p.id} · {b.suppliers.find(s=>s.id===p.supplierId)?.name}</b><small>{date(p.date)} · {p.reference||'Sin referencia'} · {p.payment||'Por pagar'} · {money(p.total)}</small></div>):<Empty>Aún no hay compras.</Empty>}</List>
  </div>;
  if(page==='orders')return <div className="business-stack">{data.staff?.employees.some(e=>e.active&&data.staff.shifts.some(s=>s.employeeId===e.id&&!s.endedAt))&&<section className="card"><EmployeeSelect staff={data.staff} value={employeeId} onChange={setEmployeeId}/></section>}<OrdersList orders={b.orders} act={act} busy={busy} cashOpen={data.cash.open} commerce={data.commerce}/></div>;
  if(page==='expenses')return <div className="business-stack">
    <PanelForm title="Registrar gasto" busy={busy} onSubmit={f=>act({type:'expense',description:field(f,'description'),category:field(f,'category'),amount:number(f,'amount'),payment:field(f,'payment')},'Gasto registrado.')}>
      <label>Descripción<input name="description" required/></label><label>Categoría<input name="category" required placeholder="Transporte, alquiler…"/></label>
      <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Pago<Payment/></label></PanelForm>
    <List title="Gastos">{b.expenses.length?b.expenses.map(e=><div className="business-entry" key={e.id}><b>{e.description} · {money(e.amount)}</b><small>{e.category} · {e.payment} · {date(e.date)}</small></div>):<Empty>Aún no hay gastos.</Empty>}</List>
  </div>;
  if(page==='cash') {
    const current=b.sessions.find(c=>!c.closedAt);
    return <div className="business-stack">
      <PanelForm title="Movimiento de efectivo" busy={busy} disabled={!current} onSubmit={f=>act({type:'cashMovement',amount:number(f,'amount')*(field(f,'direction')==='Salida'?-1:1),reason:field(f,'reason')},'Movimiento registrado.')}>
        <label>Tipo<select name="direction"><option>Entrada</option><option>Salida</option></select></label>
        <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Motivo<input name="reason" required/></label></PanelForm>
      {current&&<CashSessionSummary data={data} session={current}/> }
      {b.sessions.filter(c=>c.closedAt).slice(0,5).map(c=><CashSessionSummary key={c.id} data={data} session={c}/>)}
      {!b.sessions.some(c=>c.closedAt)&&!current&&<section className="card"><Empty>No hay sesiones de caja para resumir.</Empty></section>}
      <List title="Movimientos de efectivo">{b.cashMovements.length?b.cashMovements.map(m=><div className="business-entry" key={m.id}><b>{m.reason} · {money(m.amount)}</b><small>{date(m.date)}</small></div>):<Empty>Aún no hay movimientos.</Empty>}</List>
      <PanelForm title="Aporte o retiro de capital" busy={busy} onSubmit={f=>act({type:'capitalEntry',entryType:field(f,'entryType'),amount:number(f,'amount'),payment:field(f,'payment'),note:field(f,'note')},'Movimiento de capital registrado.') }>
        <label>Movimiento<select name="entryType"><option>Aporte</option><option>Retiro</option></select></label><label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Medio de pago<Payment/></label><label>Nota<input name="note" maxLength="250" required placeholder="Capital para reposición, retiro del dueño…"/></label>
      </PanelForm>
      <section className="card"><div className="card-head"><div><div className="kicker">CAPITAL REGISTRADO</div><h3>Aportes y retiros del dueño</h3></div><b>{money(b.capital?.netCapital||0)}</b></div><p className="report-note">Registro de aportes/retiros, no equivale por sí solo al patrimonio contable. Los movimientos en efectivo se reflejan también en caja.</p>{(b.capital?.entries||[]).length?b.capital.entries.map(e=><div className="business-entry" key={e.id}><b>{e.type} · {money(e.amount)}</b><small>{e.payment} · {e.note} · {date(e.date)}</small></div>):<Empty>Aún no se registran aportes ni retiros.</Empty>}</section>
    </div>;
  }
  if(page==='returns') {
    const sale=data.sales.find(s=>s.id===Number(saleId));
    return <div className="business-stack"><section className="card business-form" data-form-scope><h3>Registrar devolución</h3>
      <label>Venta<select value={saleId} disabled={!!sale} onChange={e=>setSaleId(e.target.value)}><option value="">Seleccionar venta</option>{[...data.sales].reverse().map(s=><option key={s.id} value={s.id}>#{s.id} · {money(s.total)}</option>)}</select></label>
      {sale&&<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const items=sale.items.map(i=>({productId:i.productId,qty:number(f,'qty'+i.productId)})).filter(i=>i.qty>0);
        if(await act({type:'return',saleId:sale.id,reason:field(f,'reason'),items},'Devolución registrada.'))setSaleId('');}}>
        {sale.items.map(i=>{const used=b.returns.filter(r=>r.saleId===sale.id).flatMap(r=>r.items).filter(x=>x.productId===i.productId).reduce((n,x)=>n+x.qty,0);
          return <label key={i.productId}>{i.name} · disponibles {i.qty-used}<input name={'qty'+i.productId} type="number" min="0" max={i.qty-used} step="1" defaultValue="0"/></label>;})}
        <label>Motivo<input name="reason" required/></label><label className="business-check"><input name="restock" type="checkbox" required/> Los productos pueden volver al inventario.</label>
        <div className="business-actions"><button className="primary" disabled={busy||!data.cash.open}>Registrar devolución</button>
        <button type="button" className="subtle" data-discard disabled={busy} onClick={()=>setSaleId('')}>Cancelar</button></div>
      </form>}</section>
      <List title="Devoluciones">{b.returns.length?b.returns.map(r=><div className="business-entry" key={r.id}><b>Venta #{r.saleId} · {money(r.total)}</b><small>{r.reason} · {date(r.date)}</small></div>):<Empty>Aún no hay devoluciones.</Empty>}</List></div>;
  }
  if(page==='reports') {
    const preview=reportTestMode?makeReportPreview():null;
    const reportData=preview||data;
    const reportBusiness=preview?.business||b;
    const period=reportPeriod, anchor=reportAnchor;
    const periodWindow=reportWindow(period,anchor);
    const sales=reportData.sales.filter(s=>inWindow(s.date,periodWindow));
    const returns=reportBusiness.returns.filter(r=>inWindow(r.date,periodWindow));
    const expenses=reportBusiness.expenses.filter(e=>inWindow(e.date,periodWindow));
    const grossSales=sales.reduce((n,s)=>n+s.total,0);
    const returnDetails=returns.flatMap(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return r.items.map(i=>{const line=sale?.items.find(x=>x.productId===i.productId);return {qty:i.qty,price:line?.price||0,cost:line?.cost||0};});});
    const returnTotal=returnDetails.reduce((n,i)=>n+i.price*i.qty,0);
    const returnCost=returnDetails.reduce((n,i)=>n+i.cost*i.qty,0);
    const cogs=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.cost*i.qty,0),0)-returnCost;
    const netSales=grossSales-returnTotal;
    const grossProfit=netSales-cogs;
    const expenseTotal=expenses.reduce((n,e)=>n+e.amount,0);
    const netProfit=grossProfit-expenseTotal;
    const unitsSold=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.qty,0),0)-returns.reduce((n,r)=>n+r.items.reduce((v,i)=>v+i.qty,0),0);
    const stockValue=reportData.products.reduce((n,p)=>n+p.stock*p.cost,0);
    const days=period==='month'?Array.from({length:periodWindow.end.getDate()},(_,i)=>new Date(periodWindow.start.getFullYear(),periodWindow.start.getMonth(),i+1)):Array.from({length:period==='day'?1:Number(period)},(_,i)=>addDays(periodWindow.start,i));
    const daily=days.map(d=>{const key=dayKey(d),daySales=sales.filter(s=>dayKey(s.date)===key),dayReturns=returns.filter(r=>dayKey(r.date)===key),dayExpenses=expenses.filter(e=>dayKey(e.date)===key);
      const returned=dayReturns.flatMap(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return r.items.map(i=>{const line=sale?.items.find(x=>x.productId===i.productId);return {price:line?.price||0,cost:line?.cost||0,qty:i.qty};});});
      const revenue=daySales.reduce((n,s)=>n+s.total,0)-returned.reduce((n,i)=>n+i.price*i.qty,0);
      const cost=daySales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.cost*i.qty,0),0)-returned.reduce((n,i)=>n+i.cost*i.qty,0);
      const profit=revenue-cost,expense=dayExpenses.reduce((n,e)=>n+e.amount,0);
      return {key,label:shortDay(d),sales:revenue,cost,profit,expenses:expense,net:profit-expense};
    });
    const categories=[...new Set(reportData.products.map(p=>p.category).filter(Boolean))].sort((a,z)=>a.localeCompare(z,'es'));
    const categorySales=new Map();
    const addCategory=(category,revenue,cost,qty)=>{const key=category||'Sin categoría',row=categorySales.get(key)||{sales:0,cost:0,units:0};row.sales+=revenue;row.cost+=cost;row.units+=qty;categorySales.set(key,row);};
    sales.forEach(s=>s.items.forEach(i=>addCategory(reportData.products.find(p=>p.id===i.productId)?.category,i.price*i.qty,i.cost*i.qty,i.qty)));
    returns.forEach(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);r.items.forEach(i=>{const line=sale?.items.find(x=>x.productId===i.productId);if(line)addCategory(reportData.products.find(p=>p.id===i.productId)?.category,-line.price*i.qty,-line.cost*i.qty,-i.qty);});});
    const performance=new Map();
    sales.forEach(s=>s.items.forEach(i=>{const row=performance.get(i.productId)||{units:0,revenue:0,cost:0};row.units+=i.qty;row.revenue+=i.price*i.qty;row.cost+=i.cost*i.qty;performance.set(i.productId,row);}));
    returns.forEach(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);r.items.forEach(i=>{const line=sale?.items.find(x=>x.productId===i.productId);if(line){const row=performance.get(i.productId)||{units:0,revenue:0,cost:0};row.units-=i.qty;row.revenue-=line.price*i.qty;row.cost-=line.cost*i.qty;performance.set(i.productId,row);}});});
    const inventory=reportData.products.filter(p=>reportCategory==='all'||p.category===reportCategory).sort((a,z)=>a.category.localeCompare(z.category,'es')||(a.brand||'').localeCompare(z.brand||'','es')||a.name.localeCompare(z.name,'es'));
    const categoryRows=categories.map(category=>{const products=reportData.products.filter(p=>p.category===category),realized=categorySales.get(category)||{sales:0,cost:0,units:0};return {category,...realized,units:products.reduce((n,p)=>n+p.stock,0),value:products.reduce((n,p)=>n+p.stock*p.cost,0),margin:products.reduce((n,p)=>n+(p.price-p.cost)*p.stock,0)};});
    const byPayment=payments.map(payment=>{const gross=sales.filter(s=>s.payment===payment).reduce((n,s)=>n+s.total,0);
      const refund=returns.reduce((n,r)=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return n+(sale?.payment===payment?r.total:0);},0);
      const operatingExpenses=expenses.filter(e=>e.payment===payment).reduce((n,e)=>n+e.amount,0);
      const paidPurchases=reportBusiness.purchases.filter(p=>inWindow(p.date,periodWindow)&&p.payment===payment).reduce((n,p)=>n+p.total,0);
      const supplierPayments=(reportData.commerce?.payments||[]).filter(p=>inWindow(p.date,periodWindow)&&p.payment===payment).reduce((n,p)=>n+p.amount,0);
      return {payment,income:gross-refund,expenses:operatingExpenses,purchases:paidPurchases+supplierPayments,net:gross-refund-operatingExpenses-paidPurchases-supplierPayments};
    });
    const cashNet=byPayment.reduce((n,p)=>n+p.net,0)+reportBusiness.cashMovements.filter(m=>inWindow(m.date,periodWindow)&&!/^Compra #|^Gasto #|^Pago compra #/.test(m.reason)).reduce((n,m)=>n+m.amount,0);
    const expenseGroups=[...expenses.reduce((map,e)=>map.set(e.category,(map.get(e.category)||0)+e.amount),new Map())].sort((a,z)=>z[1]-a[1]);
    const snapshots=reportBusiness.inventorySnapshots||[],snapshot=snapshots.find(x=>x.id===Number(reportSnapshotId))||snapshots[0];
    const snapshotItems=new Map((snapshot?.items||[]).map(i=>[i.productId,i]));
    const liveCash=reportBusiness.sessions.find(c=>!c.closedAt);
    return <div className="report-stack report-print-area">
      <section className="card report-controls no-print"><div><b>Período del reporte</b><small>{periodWindow.label} · fecha final {anchor}</small></div><div className="stock-filters report-periods">{[['day','Día'],['7','7 días'],['10','10 días'],['15','15 días'],['month','Mes']].map(([id,label])=><button key={id} className={period===id?'selected':''} onClick={()=>setReportPeriod(id)}>{label}</button>)}</div><label>Fecha final<input type="date" value={anchor} onChange={e=>setReportAnchor(e.target.value||businessDay())}/></label><button className="subtle" disabled={busy||reportTestMode} onClick={()=>act({type:'inventorySnapshot',label:`Corte ${businessDay()}`},'Corte de inventario guardado.')}>Guardar corte de inventario</button><button className="primary" onClick={()=>window.print()}>Imprimir / guardar PDF</button><button className={reportTestMode?'selected':'subtle'} onClick={()=>setReportTestMode(!reportTestMode)}>{reportTestMode?'Salir de datos de prueba':'Ver datos de prueba'}</button></section>
      {reportTestMode&&<div className="report-demo-banner no-print">Vista de demostracion: cifras ficticias de vinos, singanis, whisky y gaseosas. Nada se guarda en Neon.</div>}
      <nav className="report-section-nav no-print" aria-label="Secciones del reporte">{[['overview','Resumen'],['inventory','Inventario'],['cash','Caja y flujo']].map(([id,label])=><button type="button" key={id} className={activeReportSection===id?'active':''} aria-current={activeReportSection===id?'page':undefined} onClick={()=>changeReportSection(id)}>{label}</button>)}</nav>
      {activeReportSection==='overview'&&<>
      <div className="report-metrics"><MetricCard label="Ventas netas" value={money(netSales)} note={`${sales.length} ventas registradas`} tone="mint"/><MetricCard label="Costo vendido a reservar" value={money(cogs)} note={`${unitsSold} unidades vendidas`} tone="blue"/><MetricCard label="Utilidad neta estimada" value={money(netProfit)} note="Después de gastos del período" tone={netProfit>=0?'amber':'rose'}/><MetricCard label="Inventario a costo" value={money(stockValue)} note={`${reportData.products.length} productos`} tone="violet"/></div>
      <div className="report-grid"><section className="card"><div className="card-head"><div><div className="kicker">TENDENCIA DIARIA</div><h3>Ventas netas por día</h3></div></div><RevenueChart data={daily}/></section><section className="card"><div className="card-head"><div><div className="kicker">RESULTADO DIARIO</div><h3>Utilidad neta estimada</h3></div></div><ProfitChart data={daily}/></section></div>
      <section className="card"><div className="card-head"><div><div className="kicker">ESTADO DE RESULTADOS</div><h3>{periodWindow.label}</h3></div><span className={'result-badge '+(netProfit>=0?'positive':'negative')}>{netProfit>=0?'Utilidad estimada':'Pérdida estimada'}</span></div><div className="income-statement"><div><span>Ventas brutas</span><b>{money(grossSales)}</b></div><div><span>(−) Devoluciones</span><b>{money(returnTotal)}</b></div><div className="subtotal"><span>Ventas netas</span><b>{money(netSales)}</b></div><div><span>(−) Costo de productos vendidos</span><b>{money(cogs)}</b></div><div className="subtotal"><span>Utilidad bruta</span><b>{money(grossProfit)}</b></div><div><span>(−) Gastos registrados</span><b>{money(expenseTotal)}</b></div><div className="total"><span>Utilidad neta estimada</span><b>{money(netProfit)}</b></div><div className="reserve-row"><span>Referencia para reposición (costo vendido; no es gasto adicional)</span><b>{money(cogs)}</b></div></div><p className="report-note">El dinero de caja se controla por separado. Este reporte estima utilidad con el costo guardado en cada venta y no reemplaza una contabilidad fiscal.</p></section>
      <section className="card"><div className="card-head"><div><div className="kicker">ACUMULADO</div><h3>Detalle por día</h3></div></div><div className="table-scroll"><table><thead><tr><th>Fecha</th><th className="right">Venta neta</th><th className="right">Costo vendido</th><th className="right">Utilidad bruta</th><th className="right">Gastos</th><th className="right">Utilidad neta</th></tr></thead><tbody>{daily.map(d=><tr key={d.key}><td>{d.label}</td><td className="right">{money(d.sales)}</td><td className="right">{money(d.cost)}</td><td className="right">{money(d.profit)}</td><td className="right">{money(d.expenses)}</td><td className="right"><b>{money(d.net)}</b></td></tr>)}</tbody></table></div></section>
      <section className="card"><div className="card-head"><div><div className="kicker">GASTOS DEL PERÍODO</div><h3>En qué se gastó</h3></div><b>{money(expenseTotal)}</b></div>{expenseGroups.length?<div className="expense-breakdown">{expenseGroups.map(([category,amount])=><div key={category}><span>{category}</span><b>{money(amount)}</b><i style={{width:`${expenseTotal?Math.max(2,amount/expenseTotal*100):0}%`}}/></div>)}</div>:<Empty>No hay gastos registrados en este período.</Empty>}</section>
      <section className="card"><div className="card-head"><div><div className="kicker">VENTAS E INVENTARIO POR CATEGORÍA</div><h3>Categorías y marcas</h3></div></div><div className="table-scroll"><table><thead><tr><th>Categoría</th><th className="right">Venta neta período</th><th className="right">Costo vendido</th><th className="right">Utilidad bruta</th><th className="right">Stock</th><th className="right">Inventario a costo</th><th className="right">Margen potencial*</th></tr></thead><tbody>{categoryRows.map(r=><tr key={r.category}><td>{r.category}</td><td className="right">{money(r.sales)}</td><td className="right">{money(r.cost)}</td><td className="right">{money(r.sales-r.cost)}</td><td className="right">{r.units}</td><td className="right">{money(r.value)}</td><td className="right">{money(r.margin)}</td></tr>)}</tbody></table></div><small className="report-note">*Margen potencial si se vende todo el stock al precio actual; no es utilidad realizada. La tabla siguiente desglosa cada marca/producto.</small></section>
      </>}
      {activeReportSection==='inventory'&&<>
      <section className="card inventory-report"><div className="card-head"><div><div className="kicker">INVENTARIO ACTUAL</div><h3>Stock, marca, costo y utilidad</h3></div><label className="report-category">Categoría<select value={reportCategory} onChange={e=>setReportCategory(e.target.value)}><option value="all">Todas</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div><div className="table-scroll"><table><thead><tr><th>Categoría / marca / producto</th><th className="right">Stock</th><th className="right">Alerta / meta</th><th className="right">Compra (Bs)</th><th className="right">Venta (Bs)</th><th className="right">Utilidad/unidad</th><th className="right">Vendidas período</th><th className="right">Utilidad bruta período</th><th>Reposición</th></tr></thead><tbody>{inventory.map(p=>{const sold=performance.get(p.id)||{units:0,revenue:0,cost:0};return <tr key={p.id}><td><b>{p.category}</b><small className="report-subline">{p.brand||'Sin marca'} · {p.name} · {p.size}</small></td><td className="right">{p.stock}</td><td className="right">{p.min} / {p.target||p.min*2}</td><td className="right">{money(p.cost)}</td><td className="right">{money(p.price)}</td><td className="right">{money(p.price-p.cost)} ({p.price?Math.round((p.price-p.cost)/p.price*100):0}%)</td><td className="right">{sold.units}</td><td className="right">{money(sold.revenue-sold.cost)}</td><td><form className="reorder-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'inventorySettings',productId:p.id,min:Number(f.get('min')),target:Number(f.get('target'))},'Alerta y meta de inventario actualizadas.');}}><input aria-label={`Alertar ${p.name} al llegar a`} name="min" type="number" min="0" defaultValue={p.min} required disabled={reportTestMode}/><input aria-label={`Reponer ${p.name} hasta`} name="target" type="number" min={p.min} defaultValue={p.target||p.min*2} required disabled={reportTestMode}/><button className="subtle" disabled={busy||reportTestMode}>Guardar</button></form>{p.stock<=p.min&&<small className="reorder-warning">Comprar {Math.max(0,(p.target||p.min*2)-p.stock)}</small>}</td></tr>;})}</tbody></table></div></section>
      <section className="card"><div className="card-head"><div><div className="kicker">CAMBIOS DE EXISTENCIA</div><h3>Comparar con un corte guardado</h3></div><label>Corte<select value={snapshot?.id||''} onChange={e=>setReportSnapshotId(e.target.value)}>{snapshots.map(s=><option key={s.id} value={s.id}>{s.label} · {new Date(s.date).toLocaleDateString('es-BO')}</option>)}</select></label></div>{snapshot?<div className="table-scroll"><table><thead><tr><th>Producto</th><th className="right">Antes (corte)</th><th className="right">Ahora</th><th className="right">Variación</th></tr></thead><tbody>{reportData.products.map(p=>{const before=snapshotItems.get(p.id)?.qty||0,delta=p.stock-before;return <tr key={p.id}><td>{p.category} · {p.brand||p.name} · {p.name}</td><td className="right">{before}</td><td className="right">{p.stock}</td><td className="right">{delta>0?'+':''}{delta}</td></tr>})}</tbody></table></div>:<Empty>Guarda un corte para comparar el inventario en futuras consultas.</Empty>}</section>
      </>}
      {activeReportSection==='cash'&&<>
      <section className="card"><div className="card-head"><div><div className="kicker">FLUJO ESTIMADO DEL PERÍODO</div><h3>Entradas y salidas por medio de pago</h3></div><b>{money(cashNet)}</b></div><p className="report-note">Flujo neto registrado: ventas cobradas menos gastos y compras pagadas. No es lo mismo que utilidad ni que el saldo físico de caja.</p><div className="table-scroll"><table><thead><tr><th>Medio</th><th className="right">Cobros netos</th><th className="right">Gastos</th><th className="right">Compras / pagos proveedor</th><th className="right">Flujo neto</th></tr></thead><tbody>{byPayment.map(r=><tr key={r.payment}><td>{r.payment}</td><td className="right">{money(r.income)}</td><td className="right">{money(r.expenses)}</td><td className="right">{money(r.purchases)}</td><td className="right"><b>{money(r.net)}</b></td></tr>)}</tbody></table></div></section>
      {liveCash&&<section className="card cash-reserve-card"><div><div className="kicker">CAJA FÍSICA</div><h3>Control de efectivo</h3><p>Saldo esperado de la sesión actual; QR y transferencias se revisan por separado.</p></div><strong>{money(expectedCash(data,liveCash))}</strong></section>}
      </>}
    </div>;
  }
  return null;
}
