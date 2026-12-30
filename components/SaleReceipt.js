'use client';
import { useEffect } from 'react';
import { money } from '../lib/format';

export default function SaleReceipt({sale,customer,onClose}) {
  useEffect(()=>{
    if(!sale)return;
    const timer=setTimeout(()=>window.print(),150);
    return ()=>clearTimeout(timer);
  },[sale]);
  if(!sale)return null;
  return <div className="receipt-print">
    <header><b>DIOXILIFE BOLIVIA</b><div>Comprobante de venta</div><div>Venta #{sale.id}</div>
      <div>{new Date(sale.date).toLocaleString('es-BO')}</div>{customer&&<div>Cliente {customer.name}</div>}</header>
    <hr/>{sale.items.map((i,k)=><div className="receipt-line" key={k}><span>{i.qty} × {i.name}</span><span>{money(i.price*i.qty)}</span></div>)}
    <hr/><div className="receipt-line"><b>Total</b><b>{money(sale.total)}</b></div>
    <p>Pago {sale.payment}</p><p>Gracias por tu compra.</p><small>Comprobante comercial no fiscal</small>
    <button className="receipt-close" onClick={onClose}>Cerrar</button>
  </div>;
}
