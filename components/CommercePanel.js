'use client';

import { useState } from 'react';
import { businessDay } from '../lib/date';
import { money } from '../lib/format';
import PanelForm from './PanelForm';
import AdminSelect from './AdminSelect';
import PayablesPanel from './PayablesPanel';

const date = value => new Date(value).toLocaleDateString('es-BO');

export function CustomerSelect({ commerce, value, onChange }) {
  if (!commerce?.customers.length) return null;
  return <label>Cliente (opcional)<AdminSelect value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Venta sin cliente</option>{commerce.customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}
  </AdminSelect></label>;
}

export default function CommercePanel({ page, data, act, busy }) {
  const commerce = data.commerce;
  if (!commerce) return <section className="card"><p>Ejecuta db/004_commerce.sql en Neon para habilitar estos módulos.</p></section>;

  if (page === 'customers') return <div className="business-stack">
    <PanelForm title="Nuevo cliente" busy={busy} onSubmit={form => act({ type: 'customer', name: form.get('name'), phone: form.get('phone') }, 'Cliente registrado.')}>
      <label>Nombre<input name="name" required maxLength="100"/></label><label>Teléfono<input name="phone" type="tel" required minLength="6" maxLength="25"/></label>
    </PanelForm>
    <section className="card business-list"><h3>Clientes e historial</h3>
      {!commerce.customers.length && <p className="business-empty">Todavía no hay clientes registrados.</p>}
      {commerce.customers.map(customer => { const sales = data.sales.filter(sale => sale.customerId === customer.id);
        return <details className="business-entry" key={customer.id}><summary><b>{customer.name}</b><small>{customer.phone} · {sales.length} ventas</small></summary>
          {sales.length ? sales.map(sale => <p key={sale.id}>Venta #{sale.id} · {date(sale.date)} · {money(sale.total)}</p>) : <p>Sin compras asociadas.</p>}
        </details>;
      })}
    </section>
  </div>;

  if (page === 'payables') return <PayablesPanel data={data} act={act} busy={busy}/>;

  if (page === 'promotions') return <div className="business-stack">
    <PanelForm title="Nueva promoción" disabled={!data.products.length} busy={busy} onSubmit={form => act({ type: 'promotion', productId: Number(form.get('product')), percent: Number(form.get('percent')), startsOn: form.get('start'), endsOn: form.get('end') }, 'Promoción creada.')}>
      <label>Producto<AdminSelect name="product" required>{data.products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</AdminSelect></label>
      <label>Descuento (%)<input name="percent" type="number" min="1" max="99" step="1" required/></label>
      <div className="form-grid"><label>Desde<input name="start" type="date" defaultValue={businessDay()} required/></label><label>Hasta<input name="end" type="date" defaultValue={businessDay()} required/></label></div>
    </PanelForm>
    <section className="card business-list"><h3>Promociones</h3>{commerce.promotions.length ? commerce.promotions.map(promotion => <div className="business-entry" key={promotion.id}>
      <b>{data.products.find(product => product.id === promotion.productId)?.name} · −{promotion.percent}%</b><small>{promotion.startsOn} a {promotion.endsOn} · {promotion.active ? 'Habilitada' : 'Deshabilitada'}</small>
      <button className="subtle" disabled={busy} onClick={() => act({ type: 'promotionActive', promotionId: promotion.id, active: !promotion.active }, 'Promoción actualizada.')}>{promotion.active ? 'Deshabilitar' : 'Habilitar'}</button>
    </div>) : <p className="business-empty">Sin promociones registradas.</p>}</section>
  </div>;

  return null;
}
