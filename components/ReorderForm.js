export default function ReorderForm({ product: p, busy, act }) {
  const save = e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget), n = key => Number(f.get(key) || 0);
    act({ type: 'inventorySettings', productId: p.id, min: n('min'), target: n('target'), box: n('box') }, 'Reposición actualizada.');
  };
  return <form className="reorder-settings" onSubmit={save}>
    <h4>Reposición</h4>
    <div>
      <label>Avisar al llegar a<input name="min" type="number" min="0" required defaultValue={p.min}/></label>
      <label>Reponer hasta<input name="target" type="number" min="0" required defaultValue={p.target || p.min * 2}/></label>
      <label>Unidades por caja<input name="box" type="number" min="2" max="1000" placeholder="Sin cajas" defaultValue={p.box || ''}/></label>
    </div>
    <button className="subtle" disabled={busy}>Guardar reposición</button>
  </form>;
}
