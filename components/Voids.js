import { money } from '../lib/format';

export function VoidButton({ kind, id, act, busy }) {
  const submit = e => {
    e.preventDefault();
    act({ type: 'void', kind, id, reason: new FormData(e.currentTarget).get('reason') }, 'Registro anulado.');
  };
  return <details className="void-box">
    <summary>Anular</summary>
    <form onSubmit={submit}>
      <input name="reason" aria-label="Motivo de la anulación" placeholder="Motivo" minLength="3" maxLength="200" required/>
      <button className="subtle" disabled={busy}>Confirmar anulación</button>
    </form>
  </details>;
}

export function VoidHistory({ voids = [], kind }) {
  const list = voids.filter(v => v.kind === kind);
  if (!list.length) return null;
  return <details className="void-history">
    <summary>Anulados ({list.length})</summary>
    {list.map(v => <div className="business-entry" key={v.id}>
      <b><s>{v.detail} · {money(v.amount)}</s></b>
      <small>{new Date(v.date).toLocaleString('es-BO', { timeZone: 'America/La_Paz' })} · {v.reason}</small>
    </div>)}
  </details>;
}
