import { money } from '../lib/format';

const when = v => new Date(v).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/La_Paz' });
const status = d => !d ? 'Cuadra' : `${d > 0 ? 'Sobran' : 'Faltan'} ${money(Math.abs(d))}`;

// Quién abrió la caja: el turno que empezó junto con esa sesión.
const ownerOf = (data, s) => {
  const shift = data.staff?.shifts.find(x => Math.abs(new Date(x.startedAt) - new Date(s.openedAt)) < 60000);
  return data.staff?.employees.find(e => e.id === shift?.employeeId)?.name || 'Administrador';
};
const label = (data, m) => {
  const id = /^Gasto #(\d+)/.exec(m.reason)?.[1];
  return data.business.expenses.find(e => String(e.id) === id)?.description || m.reason;
};

function Breakdown({ data, session, summary }) {
  const cash = summary.byPayment.find(p => p.payment === 'Efectivo');
  const rows = [['Fondo inicial', Number(session.initial)], ['Ventas en efectivo (menos devoluciones)', cash.amount],
    ['Gastos', -cash.expenses], ['Compras y pagos a proveedores', -cash.purchases], ['Entradas y retiros', cash.movements]];
  const moves = data.business.cashMovements.filter(m => m.sessionId === session.id);
  return <>
    <dl className="cash-lines">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{money(v || 0)}</dd></div>)}
      <div className="total"><dt>Efectivo esperado</dt><dd>{money(summary.expected)}</dd></div></dl>
    <dl className="cash-lines">{summary.byPayment.filter(p => p.payment !== 'Efectivo').map(p => <div key={p.payment}><dt>Cobrado por {p.payment}</dt><dd>{money(p.amount)}</dd></div>)}</dl>
    {!!moves.length && <details><summary>Movimientos ({moves.length})</summary>
      <dl className="cash-lines">{moves.map(m => <div key={m.id}><dt>{label(data, m)} · {when(m.date)}</dt><dd>{money(m.amount)}</dd></div>)}</dl></details>}
  </>;
}

export default function CashRegister({ data, summarize, onToggle, children }) {
  const current = data.business.sessions.find(s => !s.closedAt);
  const summary = current && summarize(data, current);
  const closed = data.business.sessions.filter(s => s.closedAt).slice(0, 10);
  return <>
    <section className="card cash-now">
      <div><h3>{current ? 'Caja abierta' : 'Caja cerrada'}</h3>
        {current ? <><p>{ownerOf(data, current)} · desde {when(current.openedAt)}</p><small>Efectivo esperado</small><strong>{money(summary.expected)}</strong></>
          : <p>Abre una caja para registrar ventas.</p>}</div>
      <div className="cash-actions"><button type="button" className="primary" onClick={onToggle}>{current ? 'Cerrar caja' : 'Abrir caja'}</button>{current && children}</div>
    </section>
    {current && <section className="card"><h3>Este turno</h3><Breakdown data={data} session={current} summary={summary}/></section>}
    <section className="card"><h3>Cierres anteriores</h3>
      {!closed.length && <p>Todavía no hay cierres.</p>}
      {closed.map(s => {
        const x = summarize(data, s), diff = Math.round((x.difference || 0) * 100) / 100;
        return <details className="cash-history" key={s.id}>
          <summary><span>{when(s.closedAt)} · {ownerOf(data, s)}</span><b className={diff ? 'off' : ''}>{status(diff)}</b></summary>
          <p>Contado: {money(x.counted)}</p><Breakdown data={data} session={s} summary={x}/>
        </details>;
      })}
    </section>
  </>;
}
