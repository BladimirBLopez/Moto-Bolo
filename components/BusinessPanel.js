'use client';
import { useState } from 'react';
import { expectedCash } from '../lib/business';
import { EmployeeSelect } from './EmployeesPanel';
import { CustomerSelect } from './CommercePanel';

const money=n=>'Bs '+Number(n||0).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>new Date(d).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'});
const payments=['Efectivo','QR','Transferencia','Tarjeta'];
const field=(f,k)=>String(f.get(k)||'').trim();
const number=(f,k)=>Number(f.get(k));
function Payment({name='payment'}) {
  return <select name={name}>{payments.map(p=><option key={p}>{p}</option>)}</select>;
}
function Lines({products}) {
  const [lines,setLines]=useState([{productId:products[0]?.id||0,qty:1,cost:products[0]?.cost||0}]);
  function update(index,patch){setLines(ls=>ls.map((l,i)=>i===index?{...l,...patch}:l));}
  function add(){const p=products.find(p=>!lines.some(l=>l.productId===p.id));if(p)setLines([...lines,{productId:p.id,qty:1,cost:p.cost}]);}
  return <div className="business-lines">
    <input type="hidden" name="lines" value={JSON.stringify(lines)}/>
    {lines.map((l,i)=><div className="business-line" key={i}>
      <label>Producto<select value={l.productId} onChange={e=>{const p=products.find(p=>p.id===Number(e.target.value));update(i,{productId:p.id,cost:p.cost});}}>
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
export default function BusinessPanel({page,data,act,busy,employeeId,setEmployeeId}) {
  const b=data.business;
  const [saleId,setSaleId]=useState('');
  if(!b)return <section className="card"><p>Para habilitar estos módulos ejecuta db/002_business.sql en Neon.</p></section>;
  if(page==='purchases')return <div className="business-stack">
    <PanelForm title="Nuevo proveedor" busy={busy} onSubmit={f=>act({type:'supplier',name:field(f,'name'),phone:field(f,'phone')},'Proveedor registrado.')}>
      <label>Nombre<input name="name" required/></label><label>Teléfono (opcional)<input name="phone"/></label></PanelForm>
    <PanelForm title="Registrar compra" busy={busy} disabled={!b.suppliers.length||!data.products.length} onSubmit={f=>act({type:'purchase',supplierId:number(f,'supplier'),reference:field(f,'reference'),payment:field(f,'payment'),items:JSON.parse(f.get('lines'))},'Compra registrada e inventario actualizado.')}>
      <label>Proveedor<select name="supplier" required>{b.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Referencia de factura (opcional)<input name="reference"/></label><label>Pago<select name="payment"><option>Por pagar</option>{payments.map(p=><option key={p}>{p}</option>)}</select></label><Lines products={data.products}/></PanelForm>
    <List title="Proveedores">{b.suppliers.length?b.suppliers.map(s=><div className="business-entry" key={s.id}><b>{s.name}</b><small>{s.phone||'Sin teléfono'}</small></div>):<Empty>Registra un proveedor para comenzar.</Empty>}</List>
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
      {current&&<section className="card"><h3>Efectivo esperado</h3><p className="business-number">{money(expectedCash(data,current))}</p></section>}
      <List title="Cierres de caja">{b.sessions.filter(c=>c.closedAt).length?b.sessions.filter(c=>c.closedAt).map(c=><div className="business-entry" key={c.id}><b>Sesión #{c.id} · {date(c.closedAt)}</b><small>Esperado {money(c.expected)} · Contado {money(c.counted)} · Diferencia {money(c.counted-c.expected)}</small></div>):<Empty>Aún no hay cierres.</Empty>}</List>
      <List title="Movimientos de efectivo">{b.cashMovements.length?b.cashMovements.map(m=><div className="business-entry" key={m.id}><b>{m.reason} · {money(m.amount)}</b><small>{date(m.date)}</small></div>):<Empty>Aún no hay movimientos.</Empty>}</List>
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
    const revenue=data.sales.reduce((n,s)=>n+s.total,0)-b.returns.reduce((n,r)=>n+r.total,0);
    const gross=data.sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+(i.price-i.cost)*i.qty,0),0)
      -b.returns.reduce((n,r)=>{const s=data.sales.find(x=>x.id===r.saleId);return n+r.items.reduce((v,i)=>{const line=s?.items.find(x=>x.productId===i.productId);return v+(line?line.price-line.cost:0)*i.qty;},0);},0);
    const expenses=b.expenses.reduce((n,e)=>n+e.amount,0);
    return <section className="card"><h3>Resultado acumulado</h3><div className="business-entry"><b>Ventas netas · {money(revenue)}</b></div>
      <div className="business-entry"><b>Utilidad bruta neta de devoluciones · {money(gross)}</b></div>
      <div className="business-entry"><b>Gastos · {money(expenses)}</b></div><div className="business-entry"><b>Resultado estimado · {money(gross-expenses)}</b></div></section>;
  }
  return null;
}
