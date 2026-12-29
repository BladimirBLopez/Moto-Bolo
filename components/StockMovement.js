import { stockMovement } from '../lib/movements';
import { inBoxes } from '../lib/boxes';

const columns = [['initial','Había'],['bought','Entró'],['sold','Vendido'],['returned','Devuelto'],['adjusted','Ajustes'],['final','Queda']];

export default function StockMovement({ products, movements, period, inPeriod, snapshots = [], onSnapshot }) {
  const rows = stockMovement(products, movements, period.start, inPeriod);
  const boxes = new Map(products.map(p => [p.id, p.box]));
  const total = key => rows.reduce((n, r) => n + r[key], 0);
  const show = (r, key) => boxes.get(r.id) && r[key] ? inBoxes(r[key], boxes.get(r.id)) : r[key];
  const initial = total('initial');
  const bought = total('bought');
  const sold = total('sold');
  const returned = total('returned');
  const adjusted = total('adjusted');
  const final = total('final');
  const calculated = initial + bought - sold + returned + adjusted;
  const reconciled = calculated === final;
  return <section className="card long-card">
    <div className="card-head"><div><div className="kicker">CONTROL DIARIO DE INVENTARIO</div><h3>{period.label}: producto vendido y lo que queda</h3>
      <p className="report-note">Este es el control del inventario en cualquier momento: compara lo que había, lo que entró, lo vendido y lo que queda. Los totales son en unidades.</p></div><span className={'result-badge '+(reconciled?'positive':'negative')}>{reconciled?'Inventario cuadra':'Revisar diferencia'}</span></div>
    <div className="inventory-control-summary" aria-label="Resumen del control de inventario">
      <div><small>Había</small><b>{initial}</b></div>
      <div><small>Entró</small><b>+{bought}</b></div>
      <div className="sold"><small>Vendido</small><b>−{sold}</b></div>
      <div className="remaining"><small>Queda</small><b>{final}</b></div>
    </div>
    <div className="inventory-control-actions no-print"><p className="report-reconciliation">{initial} + {bought} − {sold} + {returned} {adjusted < 0 ? `− ${Math.abs(adjusted)}` : `+ ${adjusted}`} = <b>{calculated}</b> · Queda registrado: <b>{final}</b></p>{onSnapshot&&<button type="button" className="primary" onClick={onSnapshot}>Guardar corte actual</button>}</div>
    <div className="table-scroll movement-table"><table>
      <thead><tr><th>Producto</th>{columns.map(([key, label]) => <th key={key} className="right">{label}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}><td><b>{r.name}</b><small>{[r.brand, r.size].filter(Boolean).join(' · ')}</small></td>
        {columns.map(([key, label]) => <td key={key} data-label={label} className="right">{key === 'final' ? <b>{show(r, key)}</b> : show(r, key)}</td>)}</tr>)}
        <tr className="movement-total"><td><b>Total</b></td>{columns.map(([key, label]) => <td key={key} data-label={label} className="right"><b>{total(key)}</b></td>)}</tr></tbody>
    </table></div>
    {snapshots.length>0&&<details className="inventory-snapshot-history no-print"><summary>Historial de cortes ({snapshots.length})</summary>{snapshots.slice(0,5).map(snapshot=><div className="business-entry" key={snapshot.id}><b>{snapshot.label||'Corte de inventario'}</b><small>{new Date(snapshot.date).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'})} · {snapshot.items?.length||0} productos registrados</small></div>)}</details>}
  </section>;
}
