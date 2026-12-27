'use client';
import { useState } from 'react';
import { businessDate, purchaseBalance } from '../lib/commerce';
const money=n=>'Bs '+Number(n||0).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>new Date(d).toLocaleDateString('es-BO');
export function CustomerSelect({commerce,value,onChange}) {
  if(!commerce?.customers.length)return null;
  return <label>Cliente (opcional)<select value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">Venta sin cliente</option>{commerce.customers.map(c=><option key={c.id} value={c.id}>{c.name} · {c.phone}</option>)}
  </select></label>;
}
export default function CommercePanel({page,data,act,busy}) {
  const [open,setOpen]=useState(false), [purchaseId,setPurchaseId]=useState(''), [amount,setAmount]=useState(''), [paymentVersion,setPaymentVersion]=useState(0);
  const c=data.commerce;
  if(!c)return <section className="card"><p>Ejecuta db/004_commerce.sql en Neon para habilitar estos módulos.</p></section>;
  if(page==='customers')return <div className="business-stack">
    <section className="card business-form" data-form-scope><button className="subtle" data-discard={open?'':undefined} onClick={()=>setOpen(!open)}>{open?'Cerrar formulario':'+ Nuevo cliente'}</button>
      {open&&<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);
        if(await act({type:'customer',name:f.get('name'),phone:f.get('phone')},'Cliente registrado.'))setOpen(false);}}>
        <label>Nombre<input name="name" required maxLength="100"/></label><label>Teléfono<input name="phone" type="tel" required minLength="6" maxLength="25"/></label>
        <button className="primary" disabled={busy}>Guardar cliente</button></form>}</section>
    <section className="card business-list"><h3>Clientes e historial</h3>
      {!c.customers.length&&<p className="business-empty">Todavía no hay clientes registrados.</p>}
      {c.customers.map(x=>{const sales=data.sales.filter(s=>s.customerId===x.id);
        return <details className="business-entry" key={x.id}><summary><b>{x.name}</b><small>{x.phone} · {sales.length} ventas</small></summary>
          {sales.length?sales.map(s=><p key={s.id}>Venta #{s.id} · {date(s.date)} · {money(s.total)}</p>):<p>Sin compras asociadas.</p>}</details>;})}
    </section></div>;
  if(page==='payables') {
    const purchases=data.business.purchases.filter(p=>p.payment==='Por pagar');
    const selected=purchases.find(p=>p.id===Number(purchaseId));
    const balance=selected?purchaseBalance(selected,c.payments):0;
    return <div className="business-stack"><section className="card business-form"><h3>Registrar pago</h3>
      <form key={paymentVersion} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);
        if(await act({type:'supplierPayment',purchaseId:Number(purchaseId),amount:Number(amount),payment:f.get('payment')},'Pago registrado.')){setPurchaseId('');setAmount('');setPaymentVersion(v=>v+1);}}}>
        <label>Compra pendiente<select name="purchase" value={purchaseId} required onChange={e=>{setPurchaseId(e.target.value);const p=purchases.find(x=>x.id===Number(e.target.value));setAmount(p?String(purchaseBalance(p,c.payments)):'');}}>
          <option value="">Seleccionar compra</option>{purchases.filter(p=>purchaseBalance(p,c.payments)>0).map(p=><option key={p.id} value={p.id}>#{p.id} · {money(purchaseBalance(p,c.payments))}</option>)}</select></label>
        <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" max={balance||undefined} value={amount} onChange={e=>setAmount(e.target.value)} required/></label>
        <label>Medio de pago<select name="payment">{['Efectivo','QR','Transferencia','Tarjeta'].map(x=><option key={x}>{x}</option>)}</select></label>
        <button className="primary" disabled={busy||!selected||balance<=0}>Registrar pago</button></form></section>
      <section className="card business-list"><h3>Saldos por compra</h3>{purchases.length?purchases.map(p=><div className="business-entry" key={p.id}>
        <b>#{p.id} · {data.business.suppliers.find(s=>s.id===p.supplierId)?.name}</b><small>Saldo {money(purchaseBalance(p,c.payments))} de {money(p.total)}</small></div>):<p className="business-empty">Sin compras a crédito.</p>}</section>
      <section className="card business-list"><h3>Pagos realizados</h3>{c.payments.length?c.payments.map(p=><div className="business-entry" key={p.id}><b>Compra #{p.purchaseId} · {money(p.amount)}</b><small>{date(p.date)} · {p.payment}</small></div>):<p className="business-empty">Sin pagos registrados.</p>}</section></div>;
  }
  if(page==='promotions')return <div className="business-stack">
    <section className="card business-form" data-form-scope><button className="subtle" data-discard={open?'':undefined} onClick={()=>setOpen(!open)}>{open?'Cerrar formulario':'+ Nueva promoción'}</button>
      {open&&<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);
        if(await act({type:'promotion',productId:Number(f.get('product')),percent:Number(f.get('percent')),startsOn:f.get('start'),endsOn:f.get('end')},'Promoción creada.'))setOpen(false);}}>
        <label>Producto<select name="product" required>{data.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Descuento (%)<input name="percent" type="number" min="1" max="99" step="1" required/></label>
        <div className="form-grid"><label>Desde<input name="start" type="date" defaultValue={businessDate()} required/></label>
        <label>Hasta<input name="end" type="date" defaultValue={businessDate()} required/></label></div>
        <button className="primary" disabled={busy||!data.products.length}>Guardar promoción</button></form>}</section>
    <section className="card business-list"><h3>Promociones</h3>{c.promotions.length?c.promotions.map(p=><div className="business-entry" key={p.id}>
      <b>{data.products.find(x=>x.id===p.productId)?.name} · −{p.percent}%</b><small>{p.startsOn} a {p.endsOn} · {p.active?'Habilitada':'Deshabilitada'}</small>
      <button className="subtle" disabled={busy} onClick={()=>act({type:'promotionActive',promotionId:p.id,active:!p.active},'Promoción actualizada.')}>{p.active?'Deshabilitar':'Habilitar'}</button>
    </div>):<p className="business-empty">Sin promociones registradas.</p>}</section></div>;
  return null;
}
