import { Icon } from '../../lib/icons';
import { money } from '../../lib/format';
import ProductVisual from '../ProductVisual';

export default function CatalogModule({ data, mode, products, duplicateGroups, search, onSearch, onNewProduct, onEditProduct, onEditContent, onEditBarcode }) {
  return <>
    <div className="page-head"><div><h1>Productos</h1><p>Administra el catálogo de tu negocio.</p></div>
      <button className="primary" onClick={onNewProduct}><Icon name="plus" size={18}/> Nuevo producto</button></div>
    {!!duplicateGroups.length&&<details className="card duplicate-review"><summary>Posibles duplicados · {duplicateGroups.length}</summary>
      <p>Coinciden en nombre y presentación. Revisa los registros antes de modificarlos.</p>
      {duplicateGroups.map(group=><div className="business-entry" key={group[0].id}>{group.map(p=><div key={p.id}>#{p.id} · {p.name} · {p.size||'Sin presentación'}</div>)}</div>)}
    </details>}
    <section className="card catalog"><div className="search"><Icon name="search" size={19}/><input aria-label="Buscar producto" placeholder="Buscar producto o categoría…" value={search} onChange={e=>onSearch(e.target.value)}/></div>
      <div className="table-scroll product-table"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th/></tr></thead><tbody>{products.map(p=><tr key={p.id}>
        <td><div className="product-cell"><ProductVisual product={p} small/><b>{p.name}</b></div></td><td>{p.category}</td><td>{money(p.price)}</td>
        <td><span className={p.stock<=p.min?'stock-pill':'pill'}>{p.stock} uds.</span></td>
        <td><div className="business-actions">{((data.business&&data.catalogContent)||mode==='demo')?<button className="subtle" onClick={()=>onEditProduct(p.id)}>Editar</button>:<>{data.catalogContent&&<button className="subtle" onClick={()=>onEditContent(p.id)}>Ficha web</button>}{data.business&&<button className="subtle" onClick={()=>onEditBarcode(p.id)}>Código</button>}</>}</div></td>
      </tr>)}</tbody></table>{!products.length&&<p>Sin resultados.</p>}</div>
    </section>
  </>;
}
