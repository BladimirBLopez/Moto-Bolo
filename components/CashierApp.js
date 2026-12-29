'use client';
import { useEffect, useState } from 'react';
import LogoutButton from './LogoutButton';
import PanelForm from './PanelForm';
import { money } from '../lib/format';
import AdminSelect from './AdminSelect';

export default function CashierApp({ name }) {
  const [data, setData] = useState(null), [cart, setCart] = useState({}), [query, setQuery] = useState('');
  const [payment, setPayment] = useState('Efectivo'), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState(null);

  async function call(options) {
    const r = await fetch('/api/cashier', { cache: 'no-store', ...options }), result = await r.json();
    if (!r.ok) throw Error(result.error);
    setData(result);
  }
  useEffect(() => { call().catch(e => setMessage(e.message)); }, []);

  async function act(action, done, id = crypto.randomUUID()) {
    setBusy(true); setMessage('');
    try {
      await call({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...action, requestId: id }) });
      setMessage(done); return true;
    } catch (e) { setMessage(e.message); return false; }
    finally { setBusy(false); }
  }

  const change = (id, qty) => { setRequestId(null); setCart(c => ({ ...c, [id]: Math.max(0, qty) })); };
  const items = (data?.products || []).filter(p => cart[p.id]);
  const total = items.reduce((n, p) => n + p.price * cart[p.id], 0);
  async function sell() {
    const id = requestId || crypto.randomUUID(); // reintentar no duplica la venta
    setRequestId(id);
    if (await act({ type: 'sale', payment, items: items.map(p => ({ productId: p.id, qty: cart[p.id] })) }, `Venta registrada: ${money(total)}`, id)) {
      setCart({}); setRequestId(null);
    }
  }

  return <div className="shell cashier">
    <header><div><h1>Caja</h1><small>{name}</small></div><LogoutButton/></header>
    <p className="cashier-message" role="status">{message}</p>
    {!data ? <p>Cargando…</p> : !data.open ? <section className="card">
      <h3>La caja está cerrada</h3>
      <PanelForm title="Abrir caja" busy={busy} onSubmit={f => act({ type: 'open', initial: Number(f.get('initial')) }, 'Caja abierta.')}>
        <label>Efectivo inicial (Bs)<input name="initial" type="number" min="0" step="0.01" required/></label>
      </PanelForm>
    </section> : data.owner ? <section className="card"><h3>Caja a nombre de {data.owner}</h3><p>Debe cerrarla antes de que puedas vender.</p></section>
    : <div className="cashier-grid">
      <section className="card">
        <input className="cashier-search" type="search" aria-label="Buscar producto" placeholder="Buscar producto" value={query} onChange={e => setQuery(e.target.value)}/>
        <div className="cashier-products">{data.products.filter(p => p.name.toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es'))).map(p =>
          <button type="button" key={p.id} disabled={busy || (cart[p.id] || 0) >= p.stock} onClick={() => change(p.id, (cart[p.id] || 0) + 1)}>
            <b>{p.name}</b><small>{p.size} · {p.stock} uds.</small><strong>{money(p.price)}</strong>
          </button>)}</div>
      </section>
      <aside className="card">
        <h3>Venta actual</h3>
        {items.length ? items.map(p => <div className="cashier-line" key={p.id}><span>{p.name}</span>
          <input type="number" inputMode="numeric" min="0" max={p.stock} aria-label={`Cantidad de ${p.name}`} value={cart[p.id]} onChange={e => change(p.id, Math.min(p.stock, Math.floor(Number(e.target.value))))}/>
          <b>{money(p.price * cart[p.id])}</b></div>) : <p>Toca un producto para agregarlo.</p>}
        <div className="cashier-line total"><span>Total</span><b>{money(total)}</b></div>
        <AdminSelect aria-label="Método de pago" value={payment} onChange={e => { setRequestId(null); setPayment(e.target.value); }}>{['Efectivo', 'QR', 'Transferencia', 'Tarjeta'].map(x => <option key={x}>{x}</option>)}</AdminSelect>
        <button type="button" className="primary" disabled={busy || !items.length} onClick={sell}>Confirmar venta</button>
        <PanelForm title="Cerrar caja" busy={busy} onSubmit={f => act({ type: 'close', counted: Number(f.get('counted')) }, 'Caja cerrada.')}>
          <label>Efectivo contado (Bs)<input name="counted" type="number" min="0" step="0.01" required/></label>
        </PanelForm>
      </aside>
    </div>}
  </div>;
}
