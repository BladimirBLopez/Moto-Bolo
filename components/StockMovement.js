import { stockMovement } from '../lib/movements';
import { inBoxes } from '../lib/boxes';

const columns = [['initial','Inicial'],['bought','Comprado'],['sold','Vendido'],['returned','Devuelto'],['adjusted','Ajustes'],['final','Final']];

export default function StockMovement({ products, movements, period, inPeriod }) {
  const rows = stockMovement(products, movements, period.start, inPeriod);
  const boxes = new Map(products.map(p => [p.id, p.box]));
  const total = key => rows.reduce((n, r) => n + r[key], 0);
  const show = (r, key) => boxes.get(r.id) && r[key] ? inBoxes(r[key], boxes.get(r.id)) : r[key];
  return <section className="card long-card">
    <div className="card-head"><div><div className="kicker">MOVIMIENTO DE INVENTARIO</div><h3>{period.label}: qué había y qué queda</h3>
      <p className="report-note">En cajas cuando el producto las tiene; los totales, en unidades. Inicial + comprado − vendido + devuelto ± ajustes = final. El stock con el que se creó un producto cuenta como inicial.</p></div></div>
    <div className="table-scroll movement-table"><table>
      <thead><tr><th>Producto</th>{columns.map(([key, label]) => <th key={key} className="right">{label}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.id}><td><b>{r.name}</b><small>{[r.brand, r.size].filter(Boolean).join(' · ')}</small></td>
        {columns.map(([key, label]) => <td key={key} data-label={label} className="right">{key === 'final' ? <b>{show(r, key)}</b> : show(r, key)}</td>)}</tr>)}
        <tr className="movement-total"><td><b>Total</b></td>{columns.map(([key, label]) => <td key={key} data-label={label} className="right"><b>{total(key)}</b></td>)}</tr></tbody>
    </table></div>
  </section>;
}
