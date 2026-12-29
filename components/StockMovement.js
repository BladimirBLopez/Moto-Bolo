import { stockMovement } from '../lib/movements';

const columns = [['initial','Inicial'],['bought','Comprado'],['sold','Vendido'],['returned','Devuelto'],['adjusted','Ajustes'],['final','Final']];

export default function StockMovement({ products, movements, period, inPeriod }) {
  const rows = stockMovement(products, movements, period.start, inPeriod);
  const total = key => rows.reduce((n, r) => n + r[key], 0);
  return <section className="card long-card">
    <div className="card-head"><div><div className="kicker">MOVIMIENTO DE INVENTARIO</div><h3>{period.label}: qué había y qué queda</h3>
      <p className="report-note">En unidades. Inicial + comprado − vendido + devuelto ± ajustes = final. El stock con el que se creó un producto cuenta como inicial.</p></div></div>
    <div className="table-scroll movement-table"><table>
      <thead><tr><th>Producto</th>{columns.map(([key, label]) => <th key={key} className="right">{label}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}><td><b>{r.name}</b><small>{[r.brand, r.size].filter(Boolean).join(' · ')}</small></td>
        {columns.map(([key, label]) => <td key={key} data-label={label} className="right">{key === 'final' ? <b>{r[key]}</b> : r[key]}</td>)}</tr>)}
        <tr className="movement-total"><td><b>Total</b></td>{columns.map(([key, label]) => <td key={key} data-label={label} className="right"><b>{total(key)}</b></td>)}</tr></tbody>
    </table></div>
  </section>;
}
