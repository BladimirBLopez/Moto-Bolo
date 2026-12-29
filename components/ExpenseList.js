import { useState } from 'react';
import { money } from '../lib/format';
import { businessDay, dayKey } from '../lib/date';
import { VoidButton, VoidHistory } from './Voids';

export default function ExpenseList({ business: b, act, busy }) {
  const [period, setPeriod] = useState('month');
  const today = businessDay();
  const list = b.expenses.filter(e => period === 'all' || dayKey(e.date).startsWith(period === 'today' ? today : today.slice(0, 7)));
  return <section className="card">
    <div className="expense-head"><div><small>Total</small><strong>{money(list.reduce((n, e) => n + Number(e.amount), 0))}</strong></div>
      <div className="cashier-tabs">{[['today', 'Hoy'], ['month', 'Este mes'], ['all', 'Todo']].map(([k, t]) => <button type="button" key={k} aria-pressed={period === k} className={period === k ? 'primary' : 'subtle'} onClick={() => setPeriod(k)}>{t}</button>)}</div></div>
    {!list.length && <p>No hay gastos en este período.</p>}
    {list.map(e => <div className="cashier-row" key={e.id}>
      <div><b>{e.description}</b><small>{e.category} · {e.payment} · {new Date(e.date).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz' })}</small></div>
      <b>{money(e.amount)}</b>{b.voids && <VoidButton kind="expense" id={e.id} act={act} busy={busy}/>}
    </div>)}
    <VoidHistory voids={b.voids} kind="expense"/>
  </section>;
}
