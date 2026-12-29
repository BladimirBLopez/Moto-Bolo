'use client';
import { useEffect, useRef, useState } from 'react';
import ReserveFund from './ReserveFund';
import CatalogField from './CatalogField';
import { normalizeCatalogText } from '../lib/catalog';
import PanelForm, { FormDialog } from './PanelForm';
import { VoidButton, VoidHistory } from './Voids';
import { inBoxes } from '../lib/boxes';
import { groupByBrand } from '../lib/brands';
import { replacementFund, accumulate } from '../lib/reserve';
import { expectedCash } from '../lib/business';
import { purchaseBalance } from '../lib/commerce';
import { money } from '../lib/format';
import { businessDay, dayKey } from '../lib/date';
import { EmployeeSelect } from './EmployeesPanel';
import { CustomerSelect } from './CommercePanel';
import { RevenueChart, ProfitChart } from './ReportCharts';
import StockMovement from './StockMovement';
import AdminSelect from './AdminSelect';
import { Icon } from '../lib/icons';


const date=d=>new Date(d).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'});
const payments=['Efectivo','QR','Transferencia','Tarjeta'];
const field=(f,k)=>String(f.get(k)||'').trim();
const number=(f,k)=>Number(f.get(k));
const dateFromKey=key=>new Date(`${key}T12:00:00-04:00`);
const addDays=(date,days)=>{const next=new Date(date);next.setDate(next.getDate()+days);return next;};
const shortDay=d=>new Intl.DateTimeFormat('es-BO',{timeZone:'America/La_Paz',weekday:'short',day:'2-digit',month:'2-digit'}).format(d).replace('.','');
function reportWindow(period, anchor) {
  const selected=dateFromKey(anchor);
  if(period==='day')return {start:selected,end:selected,label:'Día seleccionado'};
  if(period!=='month') {
    const days=Number(period),start=addDays(selected,-days+1);
    return {start,end:selected,label:`Últimos ${days} días`};
  }
  const start=new Date(selected.getFullYear(),selected.getMonth(),1);
  const end=new Date(selected.getFullYear(),selected.getMonth()+1,0);
  return {start,end,label:selected.toLocaleDateString('es-BO',{month:'long',year:'numeric'})};
}
const inWindow=(date,window)=>{const key=dateFromKey(dayKey(date));return key>=window.start&&key<=window.end;};
function MetricCard({label,value,note,tone}) {
  return <div className={'report-metric '+tone}><small>{label}</small><strong>{value}</strong><span>{note}</span></div>;
}
function Payment({name='payment'}) {
  return <AdminSelect name={name}>{payments.map(p=><option key={p}>{p}</option>)}</AdminSelect>;
}
function Lines({products,supplierProducts=[],supplierId=0,onCountChange}) {
  const supplierCost=productId=>supplierProducts.find(x=>x.supplierId===supplierId&&x.productId===productId)?.cost;
  const [lines,setLines]=useState([]),[query,setQuery]=useState(''),[scanStatus,setScanStatus]=useState('');
  const [scannerOpen,setScannerOpen]=useState(false),[invoiceFile,setInvoiceFile]=useState(null);
  const invoiceInput=useRef(null);
  const replaceLines=next=>{setLines(next);onCountChange?.(next.length);};
  const addProduct=product=>{
    if(!product)return;
    const existing=lines.find(line=>line.productId===product.id);
    if(existing)replaceLines(lines.map(line=>line.productId===product.id?{...line,qty:Number(line.qty||0)+1}:line));
    else replaceLines([...lines,{productId:product.id,qty:1,cost:supplierCost(product.id)??product.cost??0}]);
    setQuery('');setScanStatus('');
  };
  const update=(index,patch)=>setLines(ls=>ls.map((line,i)=>i===index?{...line,...patch}:line));
  const remove=index=>replaceLines(lines.filter((_,i)=>i!==index));
  const chooseByInput=()=>{
    const value=query.trim().toLowerCase();
    if(!value)return;
    const exact=products.find(p=>String(p.barcode||'').trim().toLowerCase()===value);
    const match=exact||products.find(p=>`${p.name} ${p.brand||''} ${p.category||''} ${p.size||''}`.toLowerCase().includes(value));
    if(match)addProduct(match);else setScanStatus('No encontramos ese código o producto.');
  };
  useEffect(()=>{setLines(current=>current.map(line=>{const product=products.find(p=>p.id===line.productId);return {...line,cost:supplierCost(line.productId)??product?.cost??0};}));},[supplierId]);
  const matches=query.trim()?products.filter(p=>`${p.name} ${p.brand||''} ${p.category||''} ${p.size||''} ${p.barcode||''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0,6):[];
  const total=lines.reduce((sum,line)=>sum+Number(line.qty||0)*Number(line.cost||0),0);
  return <div className="business-lines">
    {lines.length>0&&<div className="business-lines-head"><div><small>{lines.length} productos agregados</small></div><strong>{money(total)}</strong></div>}
    <input type="hidden" name="lines" value={JSON.stringify(lines)}/>
    <div className="purchase-line-search"><div className="purchase-search-field"><Icon name="search" size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);setScanStatus('');}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();chooseByInput();}}} placeholder="Buscar producto o escanear código de barras..." aria-label="Buscar producto o escanear código" autoComplete="off"/></div><button type="button" className="subtle purchase-add-product" onClick={chooseByInput}><Icon name="plus" size={16}/>Agregar</button></div>
    <div className="purchase-capture-actions"><button type="button" className="subtle" onClick={()=>setScannerOpen(true)}><Icon name="qr" size={16}/>Escanear código</button><button type="button" className="subtle" onClick={()=>invoiceInput.current?.click()}><Icon name="image" size={16}/>Importar factura</button><input ref={invoiceInput} className="purchase-hidden-file" type="file" accept="image/*,.pdf" capture="environment" onChange={e=>{const file=e.target.files?.[0];if(file){setInvoiceFile(file);setScanStatus('Factura adjunta: '+file.name);}}}/></div>
    {scanStatus&&<small className="purchase-scan-status">{scanStatus}</small>}
    {matches.length>0&&<div className="purchase-search-results">{matches.map(product=><button type="button" key={product.id} onClick={()=>addProduct(product)}><span><b>{product.name}</b><small>{product.brand||product.category||'Producto'}{product.size?` · ${product.size}`:''}{product.barcode?` · ${product.barcode}`:''}</small></span><strong>{money(supplierCost(product.id)??product.cost??0)}</strong></button>)}</div>}
    {lines.length?<div className="table-scroll purchase-lines-table"><table><thead><tr><th>Producto</th><th>Código</th><th className="right">Cantidad</th><th className="right">Costo unitario</th><th className="right">Subtotal</th><th/></tr></thead><tbody>{lines.map((line,i)=>{const product=products.find(p=>p.id===line.productId);return <tr key={line.productId}><td><b>{product?.name||'Producto'}</b><small>{product?.brand||product?.category||''}{product?.size?` · ${product.size}`:''}</small></td><td>{product?.barcode||'Sin código'}</td><td className="right"><input className="purchase-qty-input" type="number" min="1" step="1" required value={line.qty} onChange={e=>update(i,{qty:e.target.value})} onBlur={()=>{if(String(line.qty).trim()===''||Number(line.qty)<1)update(i,{qty:1});}}/></td><td className="right"><input className="purchase-cost-input" type="number" min="0" step=".01" required value={line.cost} onChange={e=>update(i,{cost:e.target.value})}/></td><td className="right"><b>{money(Number(line.qty||0)*Number(line.cost||0))}</b></td><td className="right"><button type="button" className="subtle" onClick={()=>remove(i)}>Quitar</button></td></tr>;})}</tbody></table></div>:<div className="purchase-lines-empty">Busca o escanea un producto para comenzar la compra.</div>}
    {invoiceFile&&<small className="purchase-invoice-file">Factura adjunta: {invoiceFile.name}. Verifica los datos antes de guardar.</small>}
    {scannerOpen&&<BarcodeScanner products={products} onDetected={product=>{addProduct(product);setScannerOpen(false);}} onClose={()=>setScannerOpen(false)}/>}
  </div>;
}
function BarcodeScanner({products,onDetected,onClose}) {
  const video=useRef(null),stream=useRef(null),[message,setMessage]=useState('');
  useEffect(()=>{let active=true,frame;async function start(){if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){setMessage('La cámara no está disponible. Escribe el código en el buscador.');return;}if(!('BarcodeDetector' in window)){setMessage('Este navegador no admite lectura directa. Escribe el código en el buscador.');return;}try{stream.current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!active)return;video.current.srcObject=stream.current;await video.current.play();const detector=new window.BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','qr_code']});const scan=async()=>{if(!active)return;try{const codes=await detector.detect(video.current);const code=codes[0]?.rawValue?.trim().toLowerCase();if(code){const product=products.find(p=>String(p.barcode||'').trim().toLowerCase()===code);if(product){onDetected(product);return;}setMessage('Código '+code+' no está registrado.');}}catch{}frame=requestAnimationFrame(scan);};scan();}catch{setMessage('No se pudo acceder a la cámara. Revisa los permisos del navegador.');}}start();return()=>{active=false;if(frame)cancelAnimationFrame(frame);stream.current?.getTracks().forEach(track=>track.stop());};},[products,onDetected]);
  return <div className="overlay barcode-scanner-overlay"><div className="dialog barcode-scanner-dialog" role="dialog" aria-modal="true" aria-label="Escanear código"><div className="dialog-head"><h3><Icon name="qr" size={20}/>Escanear código</h3><button type="button" className="subtle icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="close" size={18}/></button></div><div className="barcode-scanner-frame"><video ref={video} muted playsInline/><span/></div><p>{message||'Apunta la cámara al código de barras del producto.'}</p><button type="button" className="subtle full" onClick={onClose}>Usar búsqueda manual</button></div></div>;
}
function ExpenseCategory({used}) {
  const [value,setValue]=useState('');
  const options=[...new Set(['Alquiler','Servicios','Sueldos','Transporte','Impuestos',...used])];
  return <CatalogField label="Categoría" name="category" value={value} onChange={setValue} options={options} normalize={normalizeCatalogText}/>;
}
function Empty({children}){return <p className="business-empty">{children}</p>;}
function List({title,children}){return <section className="card business-list"><h3>{title}</h3>{children}</section>;}
function purchaseSuggestions(data) {
  const b=data.business;
  return (b.supplierProducts||[]).map(link=>{
    const product=data.products.find(p=>p.id===link.productId);
    const supplier=b.suppliers.find(s=>s.id===link.supplierId);
    if(!product||!supplier||Number(product.stock)>Number(product.min))return null;
    const qty=Math.max(1,Number(product.target||product.min*2)-Number(product.stock));
    return {product,supplier,qty,cost:Number(link.cost||product.cost||0)};
  }).filter(Boolean);
}
function PurchaseKpis({data}) {
  const b=data.business, payments=data.commerce?.payments||[];
  const pending=(b.supplierOrders||[]).filter(o=>!['Recibido','Cancelado'].includes(o.status));
  const monthStart=new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);
  const monthPurchases=b.purchases.filter(p=>new Date(p.date)>=monthStart);
  const received=monthPurchases.reduce((n,p)=>n+Number(p.total||0),0);
  const payable=b.purchases.reduce((n,p)=>n+purchaseBalance(p,payments),0);
  const alerts=purchaseSuggestions(data).length;
  return <section className="purchase-summary purchase-kpis" aria-label="Resumen de compras">
    <div className="purchase-summary-card warning"><small>Órdenes abiertas</small><strong>{pending.length}</strong><span>{pending.length?'requieren seguimiento':'todo al día'}</span></div>
    <div className="purchase-summary-card success"><small>Comprado este mes</small><strong>{money(received)}</strong><span>{monthPurchases.length} recepciones registradas</span></div>
    <div className="purchase-summary-card danger"><small>Por pagar</small><strong>{money(payable)}</strong><span>saldo real a proveedores</span></div>
    <div className="purchase-summary-card info"><small>Alertas de reposición</small><strong>{alerts}</strong><span>{alerts?'productos bajo mínimo':'inventario saludable'}</span></div>
  </section>;
}
function PurchaseOrderTable({data,act,busy,mode='all'}) {
  const [expanded,setExpanded]=useState(null);
  const orders=(data.business.supplierOrders||[]).filter(o=>mode==='open'?!['Recibido','Cancelado'].includes(o.status):true);
  if(!orders.length)return <Empty>{mode==='open'?'No hay órdenes pendientes.':'Todavía no hay órdenes de compra.'}</Empty>;
  return <div className="table-scroll purchase-table"><table><thead><tr><th>Orden</th><th>Proveedor</th><th>Creada</th><th>Artículos</th><th>Estado</th><th className="right">Total estimado</th><th/></tr></thead><tbody>
    {orders.map(o=>{const supplier=data.business.suppliers.find(s=>s.id===o.supplierId);return <>
      <tr key={o.id}><td><b>OC-{o.id}</b><small>{o.purchaseId?'Compra recibida':'Seguimiento activo'}</small></td><td>{supplier?.name||'Proveedor'}</td><td>{date(o.date)}</td><td>{o.items.length} productos</td><td><span className={'purchase-status '+o.status.toLowerCase().replaceAll(' ','-')}>{o.status}</span></td><td className="right"><b>{money(o.totalEstimate)}</b></td><td className="right"><button className="subtle" onClick={()=>setExpanded(expanded===o.id?null:o.id)}>{expanded===o.id?'Ocultar':'Ver orden'}</button></td></tr>
      {expanded===o.id&&<tr key={`${o.id}-detail`}><td colSpan="7"><SupplierOrderRow order={o} supplier={supplier} act={act} busy={busy}/></td></tr>}
    </>;})}
  </tbody></table></div>;
}
function PurchaseActivity({data,act,busy}) {
  const orders=(data.business.supplierOrders||[]).filter(o=>!['Recibido','Cancelado'].includes(o.status)).slice(0,5);
  return <section className="card purchase-panel-card"><div className="card-head"><div><div className="kicker">SEGUIMIENTO</div><h3>Órdenes que requieren atención</h3></div><span className="count">{orders.length}</span></div>
    {orders.length?<PurchaseOrderTable data={{...data,business:{...data.business,supplierOrders:orders}}} act={act} busy={busy} mode="open"/>:<Empty>No hay órdenes esperando confirmación o recepción.</Empty>}
  </section>;
}
function PurchaseSuggestions({data,act,busy}) {
  const suggestions=purchaseSuggestions(data).slice(0,6);
  return <section className="card purchase-panel-card"><div className="card-head"><div><div className="kicker">AUTOMATIZACIÓN</div><h3>Reposición sugerida</h3></div><span className="count">{suggestions.length}</span></div>
    <p className="report-note">Calculado con stock mínimo, stock objetivo y costo del proveedor. Puedes generar la orden sin volver a capturar los productos.</p>
    {suggestions.length?suggestions.map(x=><div className="purchase-suggestion" key={`${x.supplier.id}-${x.product.id}`}><div><b>{x.product.name}</b><small>{x.supplier.name} · quedan {x.product.stock} · mínimo {x.product.min}</small></div><strong>{x.qty} uds.</strong><button className="subtle" disabled={busy} onClick={()=>act({type:'supplierOrderCreate',supplierId:x.supplier.id,items:[{productId:x.product.id,qty:x.qty,cost:x.cost}]},'Orden de reposición creada.')}>Crear orden</button></div>):<Empty>No hay productos que necesiten reposición.</Empty>}
  </section>;
}
function SupplierDialog({act,busy,onClose,initial=null}) {
  const editing=Boolean(initial);
  return <FormDialog title={editing?'Editar proveedor':'Nuevo proveedor'} submitLabel={editing?'Guardar cambios':'Guardar proveedor'} busy={busy} onClose={onClose} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await act({type:editing?'supplierSave':'supplier',supplierId:initial?.id,name:field(f,'name'),phone:field(f,'phone'),address:field(f,'address'),whatsapp:field(f,'whatsapp')},editing?'Proveedor actualizado.':'Proveedor registrado.'))onClose();}}>
    <div className="supplier-quick-copy"><div className="kicker">{editing?'FICHA DEL PROVEEDOR':'DATOS BÁSICOS'}</div><p>{editing?'Actualiza los datos de contacto que se usarán en compras y pedidos.':'Registra el proveedor para continuar con esta compra.'}</p></div>
    <section className="supplier-form-section"><h4>Identificación</h4><label>Nombre comercial o razón social<input name="name" maxLength="150" defaultValue={initial?.name||''} placeholder="Ej. Distribuidora Andina" required/></label></section>
    <section className="supplier-form-section"><h4>Contacto</h4><div className="form-grid"><label>Teléfono<input name="phone" type="tel" maxLength="40" defaultValue={initial?.phone||''} placeholder="Ej. 2 3456789"/></label><label>WhatsApp<input name="whatsapp" type="tel" maxLength="40" defaultValue={initial?.whatsapp||''} placeholder="591 7 1234567"/></label></div><label>Dirección (opcional)<input name="address" maxLength="250" defaultValue={initial?.address||''} placeholder="Zona, calle y número"/></label></section>
  </FormDialog>;
}
function SuppliersWorkspace({data,act,busy}) {
  const [composer,setComposer]=useState(false),[query,setQuery]=useState(''),b=data.business;
  const links=b.supplierProducts||[];
  const visible=b.suppliers.filter(s=>(String(s.name)+' '+(s.phone||'')+' '+(s.address||'')).toLowerCase().includes(query.trim().toLowerCase()));
  const linkedProducts=new Set(links.map(x=>x.productId)).size;
  const withoutSupplier=Math.max(0,data.products.length-linkedProducts);
  return <div className="suppliers-workspace">
    <div className="supplier-directory-head"><div><div className="kicker">DIRECTORIO DE ABASTECIMIENTO</div><h2>Proveedores</h2><p>Gestiona contactos, catálogo, precios y condiciones de compra.</p></div><button className="primary" onClick={()=>setComposer(true)}><Icon name="plus" size={17}/> Nuevo proveedor</button></div>
    {composer&&<SupplierDialog act={act} busy={busy} onClose={()=>setComposer(false)}/>}
    <div className="supplier-directory-metrics"><div><small>Proveedores activos</small><strong>{b.suppliers.length}</strong><span>contactos registrados</span></div><div><small>Productos vinculados</small><strong>{linkedProducts}</strong><span>relaciones comerciales</span></div><div><small>Sin proveedor asignado</small><strong>{withoutSupplier}</strong><span>{withoutSupplier?'requieren revisión':'catálogo cubierto'}</span></div></div>
    <section className="card supplier-directory-card"><div className="supplier-directory-toolbar"><div><div className="kicker">CATÁLOGO POR PROVEEDOR</div><h3>Directorio de proveedores</h3></div><label className="supplier-search"><Icon name="search" size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar proveedor..." aria-label="Buscar proveedor"/></label></div><div className="supplier-directory-list">{visible.length?visible.map(s=><SupplierCard key={s.id} supplier={s} products={data.products} supplierProducts={links} act={act} busy={busy}/>):<Empty>No encontramos proveedores con esa búsqueda.</Empty>}</div></section>
  </div>;
}
function PurchasesWorkspace({data,act,busy}) {
  const b=data.business;
  const [tab,setTab]=useState('overview');
  const [composer,setComposer]=useState('');
  const [purchaseSupplierId,setPurchaseSupplierId]=useState(b.suppliers[0]?.id||0);
  const [purchaseLineCount,setPurchaseLineCount]=useState(0);
  const [quickSupplier,setQuickSupplier]=useState(false);
  const tabs=[['overview','Resumen'],['orders','Órdenes de compra'],['receipts','Recepciones'],['purchases','Historial']];
  const openOrders=(b.supplierOrders||[]).filter(o=>!['Recibido','Cancelado'].includes(o.status));
  return <div className="purchase-workspace">
    <PurchaseKpis data={data}/>
    <div className="purchase-toolbar"><div className="purchase-tabs" role="tablist">{tabs.map(([id,label])=><button key={id} role="tab" aria-selected={tab===id} className={tab===id?'selected':''} onClick={()=>setTab(id)}>{label}{id==='orders'&&openOrders.length>0?<span>{openOrders.length}</span>:null}</button>)}</div><div className="purchase-actions"><button className="primary" disabled={!b.suppliers.length||!data.products.length} onClick={()=>{setPurchaseSupplierId(b.suppliers[0]?.id||0);setPurchaseLineCount(0);setComposer(composer==='purchase'?'':'purchase');}}>+ Nueva compra</button></div></div>
    {quickSupplier&&<SupplierDialog act={act} busy={busy} onClose={()=>setQuickSupplier(false)}/>}
    {composer==='purchase'&&<FormDialog title="Nueva compra" submitLabel="Guardar compra" blocked={!purchaseLineCount} busy={busy} onClose={()=>setComposer('')} onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(await act({type:'purchase',supplierId:Number(purchaseSupplierId),reference:field(f,'reference'),payment:field(f,'payment'),items:JSON.parse(f.get('lines'))},'Compra registrada, costos y existencias actualizados.'))setComposer('');}}><label>Proveedor<div className="purchase-supplier-field"><AdminSelect name="supplier" value={purchaseSupplierId} onChange={e=>setPurchaseSupplierId(Number(e.target.value))} required>{b.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</AdminSelect><button type="button" className="subtle purchase-create-supplier icon-button" onClick={()=>setQuickSupplier(true)} aria-label="Nuevo proveedor" title="Nuevo proveedor"><Icon name="plus" size={17}/></button></div></label><div className="form-grid"><label>Referencia de factura<input name="reference"/></label><label>Pago<AdminSelect name="payment"><option>Por pagar</option>{payments.map(p=><option key={p}>{p}</option>)}</AdminSelect></label></div><Lines products={data.products} supplierProducts={b.supplierProducts||[]} supplierId={purchaseSupplierId} onCountChange={setPurchaseLineCount}/></FormDialog>}
    {tab==='overview'&&<div className="purchase-dashboard-grid"><PurchaseActivity data={data} act={act} busy={busy}/><PurchaseSuggestions data={data} act={act} busy={busy}/></div>}
    {tab==='orders'&&<section className="card purchase-panel-card"><div className="card-head"><div><div className="kicker">PROCUREMENT</div><h3>Órdenes de compra</h3></div><span className="count">{b.supplierOrders?.length||0}</span></div><PurchaseOrderTable data={data} act={act} busy={busy}/></section>}
    {tab==='receipts'&&<section className="card purchase-panel-card"><div className="card-head"><div><div className="kicker">INVENTARIO</div><h3>Recepciones pendientes</h3></div></div><PurchaseOrderTable data={{...data,business:{...b,supplierOrders:openOrders.filter(o=>['Confirmado','En tránsito'].includes(o.status))}}} act={act} busy={busy} mode="open"/></section>}
    {tab==='purchases'&&<List title="Historial de compras"><div className="table-scroll purchase-table"><table><thead><tr><th>Compra</th><th>Proveedor</th><th>Fecha</th><th>Referencia</th><th>Estado de pago</th><th className="right">Total</th><th/></tr></thead><tbody>{b.purchases.length?b.purchases.map(p=><tr key={p.id}><td><b>Compra #{p.id}</b></td><td>{b.suppliers.find(s=>s.id===p.supplierId)?.name||'Proveedor'}</td><td>{date(p.date)}</td><td>{p.reference||'Sin referencia'}</td><td><span className={'purchase-status '+(purchaseBalance(p,data.commerce?.payments||[])>0?'pending':'paid')}>{purchaseBalance(p,data.commerce?.payments||[])>0?'Por pagar':'Pagada'}</span></td><td className="right"><b>{money(p.total)}</b></td><td className="right"><details className="purchase-row-actions"><summary>Más</summary><label className="investment-check"><input type="checkbox" checked={!!p.investment} disabled={busy} onChange={e=>act({type:'purchaseInvestment',purchaseId:p.id,investment:e.target.checked},'Fondo de reposición actualizado.')}/> Inversión nueva</label>{b.voids&&<VoidButton kind="purchase" id={p.id} act={act} busy={busy}/>}</details></td></tr>):<tr><td colSpan="7"><Empty>Aún no hay compras.</Empty></td></tr>}</tbody></table></div><VoidHistory voids={b.voids} kind="purchase"/></List>}
  </div>;
}
function cashSessionSummary(data,session) {
  const b=data.business,start=new Date(session.openedAt).getTime(),end=session.closedAt?new Date(session.closedAt).getTime():Date.now();
  const inSession=value=>{const time=new Date(value).getTime();return time>=start&&time<=end;};
  const sales=data.sales.filter(s=>inSession(s.date));
  const returns=b.returns.filter(r=>r.sessionId===session.id||inSession(r.date));
  const gross=sales.reduce((n,s)=>n+Number(s.total||0),0);
  const soldCost=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+Number(i.cost||0)*Number(i.qty||0),0),0);
  const refunded=returns.reduce((n,r)=>n+Number(r.total||0),0);
  const refundCost=returns.reduce((n,r)=>{const sale=data.sales.find(s=>s.id===r.saleId);return n+r.items.reduce((v,i)=>v+Number(sale?.items.find(x=>x.productId===i.productId)?.cost||0)*i.qty,0);},0);
  const expenses=b.expenses.filter(e=>inSession(e.date));
  const expenseTotal=expenses.reduce((n,e)=>n+Number(e.amount||0),0);
  const netSales=gross-refunded,cost=soldCost-refundCost,profit=netSales-cost;
  const byPayment=payments.map(payment=>{const amount=sales.filter(s=>s.payment===payment).reduce((n,s)=>n+Number(s.total||0),0);const refund=returns.reduce((n,r)=>{const sale=data.sales.find(s=>s.id===r.saleId);return n+(sale?.payment===payment?Number(r.total||0):0);},0);const paid=expenses.filter(e=>e.payment===payment).reduce((n,e)=>n+Number(e.amount||0),0);const purchases=b.purchases.filter(p=>inSession(p.date)&&p.payment===payment).reduce((n,p)=>n+Number(p.total||0),0);const supplierPayments=(data.commerce?.payments||[]).filter(p=>inSession(p.date)&&p.payment===payment).reduce((n,p)=>n+Number(p.amount||0),0);const movements=payment==='Efectivo'?b.cashMovements.filter(m=>m.sessionId===session.id&&!/^Compra #|^Gasto #|^Pago compra #/.test(m.reason)).reduce((n,m)=>n+Number(m.amount||0),0):0;const paidPurchases=purchases+supplierPayments;return {payment,amount:amount-refund,expenses:paid,purchases:paidPurchases,movements,net:amount-refund-paid-paidPurchases+movements};});
  const expected=expectedCash(data,session),counted=session.counted==null?null:Number(session.counted);
  return {sales,gross,netSales,cost,profit,expenses:expenseTotal,netProfit:profit-expenseTotal,expected,counted,difference:counted==null?null:counted-expected,byPayment};
}
function CashSessionSummary({data,session}) {
  const summary=cashSessionSummary(data,session);
  return <section className="card cash-session-summary"><div className="card-head"><div><div className="kicker">{session.closedAt?'CIERRE DE CAJA':'SESIÓN ABIERTA'}</div><h3>{session.closedAt?'Resumen del cierre':'Resumen antes del cierre'}</h3><small>{date(session.openedAt)}{session.closedAt?' → '+date(session.closedAt):' · en curso'}</small></div>{session.closedAt&&<span className={'result-badge '+(summary.difference===0?'positive':'negative')}>{summary.difference===0?'Caja cuadrada':'Diferencia '+money(summary.difference)}</span>}</div>
    <div className="cash-session-metrics"><div><small>Ventas netas</small><b>{money(summary.netSales)}</b></div><div><small>Costo vendido</small><b>{money(summary.cost)}</b></div><div><small>Gastos</small><b>{money(summary.expenses)}</b></div><div><small>Utilidad estimada</small><b>{money(summary.netProfit)}</b></div><div><small>Efectivo esperado</small><b>{money(summary.expected)}</b></div>{summary.counted!=null&&<div><small>Efectivo contado</small><b>{money(summary.counted)}</b></div>}</div>
    <div className="table-scroll"><table><thead><tr><th>Medio de pago</th><th className="right">Cobros netos</th><th className="right">Gastos</th><th className="right">Compras / pagos proveedor</th><th className="right">Movimientos</th><th className="right">Flujo neto</th></tr></thead><tbody>{summary.byPayment.map(row=><tr key={row.payment}><td>{row.payment}</td><td className="right">{money(row.amount)}</td><td className="right">{money(row.expenses)}</td><td className="right">{money(row.purchases)}</td><td className="right">{money(row.movements)}</td><td className="right">{money(row.net)}</td></tr>)}</tbody></table></div><p className="report-note">Utilidad estimada = ventas netas − costo vendido − gastos. El flujo incluye compras pagadas y movimientos de caja. El saldo físico se compara únicamente con efectivo contado.</p>
  </section>;
}
function OrderRow({order:o,act,busy,cashOpen,commerce}) {
  const [payment,setPayment]=useState('Efectivo');
  const [customer,setCustomer]=useState('');
  const next={Pendiente:'Confirmado',Confirmado:'Preparando',Preparando:'Entregado'}[o.status];
  const change=status=>act({type:'orderStatus',orderId:o.id,status,payment, ...(status==='Entregado'&&customer?{customerId:Number(customer)}:{})},'Pedido actualizado.');
  return <div className="business-entry"><div className="business-entry-head"><b>Pedido #{o.id}</b><span className="pill">{o.status}</span></div>
    <small>{date(o.date)} · {money(o.total)}</small><p>{o.items.map(i=>i.qty+' × '+i.name).join(' · ')}</p>
    {next&&<div className="business-actions">{next==='Entregado'&&<><label>Pago<AdminSelect value={payment} onChange={e=>setPayment(e.target.value)}>{payments.map(p=><option key={p}>{p}</option>)}</AdminSelect></label><CustomerSelect commerce={commerce} value={customer} onChange={setCustomer}/></>}
      <button className="primary" disabled={busy||(next==='Entregado'&&!cashOpen)} onClick={()=>change(next)}>{next}</button>
      <button className="subtle" disabled={busy} onClick={()=>change('Cancelado')}>Cancelar</button></div>}
    {next==='Entregado'&&!cashOpen&&<small>Abre la caja antes de entregar este pedido.</small>}
  </div>;
}
function OrdersList({orders,act,busy,cashOpen,commerce}) {
  const [filter,setFilter]=useState('active');
  const active=o=>['Pendiente','Confirmado','Preparando'].includes(o.status);
  const visible=orders.filter(o=>filter==='all'||(filter==='active'?active(o):!active(o)));
  return <List title="Pedidos de la tienda">
    <div className="stock-filters">{[['active','Por atender'],['closed','Finalizados'],['all','Todos']].map(([id,label])=>
      <button key={id} className={filter===id?'selected':''} onClick={()=>setFilter(id)}>{label}</button>)}</div>
    {visible.length?visible.map(o=><OrderRow key={o.id} order={o} act={act} busy={busy} cashOpen={cashOpen} commerce={commerce}/>):<Empty>No hay pedidos en esta sección.</Empty>}
  </List>;
}
function LegacySupplierCard({supplier,products,supplierProducts,act,busy}) {
  const [productId,setProductId]=useState(products[0]?.id||0),[editOpen,setEditOpen]=useState(false);
  const relation=supplierProducts.find(x=>x.supplierId===supplier.id&&x.productId===productId);
  const product=products.find(x=>x.id===productId);
  const phone=String(supplier.whatsapp||supplier.phone||'').replace(/\D/g,'');
  const linked=supplierProducts.filter(x=>x.supplierId===supplier.id);
  const reorder=linked.map(x=>({link:x,product:products.find(p=>p.id===x.productId)}))
    .filter(x=>x.product&&x.product.stock<=x.product.min)
    .map(x=>({...x,qty:Math.max(0,(x.product.target||x.product.min*2)-x.product.stock)}));
  const orderTotal=reorder.reduce((sum,x)=>sum+x.qty*Number(x.link.cost||0),0);
  const message=`Hola ${supplier.name}, quisiera consultar disponibilidad y hacer este pedido:\n`+
    reorder.map(x=>`- ${x.product.name}: ${x.qty} unidades × Bs ${Number(x.link.cost).toFixed(2)} = Bs ${(x.qty*Number(x.link.cost)).toFixed(2)}`).join('\n')+
    `\nTotal referencial: Bs ${orderTotal.toFixed(2)}. Por favor confirma disponibilidad y precio vigente.`;
  return <details className="business-entry supplier-card" open><summary><span className="supplier-identity"><span className="supplier-avatar">{supplier.name.slice(0,1).toUpperCase()}</span><span><b>{supplier.name}</b><small>{supplier.phone||'Sin teléfono'}{supplier.address?' · '+supplier.address:''}</small></span></span><span className="supplier-card-meta"><b>{linked.length}</b><small>productos</small></span></summary>
    {editOpen&&<SupplierDialog act={act} busy={busy} initial={supplier} onClose={()=>setEditOpen(false)}/>}
    <div className="supplier-card-actions"><button type="button" className="subtle" onClick={()=>setEditOpen(true)}>Editar proveedor</button></div>
    <div className="supplier-products">{linked.length?linked.map(x=>{const p=products.find(y=>y.id===x.productId);return p&&<div key={x.productId}><span><b>{p.name}</b><small>{p.category} · {p.size}{x.supplierCode?' · Código '+x.supplierCode:''}</small></span><b>{money(x.cost)} · {x.purchaseUnit||'Unidad'}</b></div>; }):<Empty>Agrega los productos y costos que ofrece este proveedor.</Empty>}</div>
    <details className="supplier-edit"><summary>Editar catálogo de productos</summary>
      {products.length>0&&<form className="supplier-product-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'supplierProduct',supplierId:supplier.id,productId:Number(f.get('productId')),cost:Number(f.get('cost')),supplierCode:field(f,'supplierCode'),purchaseUnit:field(f,'purchaseUnit'),minOrderQty:Number(f.get('minOrderQty')||1),leadDays:Number(f.get('leadDays')||0)},'Catálogo del proveedor actualizado.');}}>
        <label>Producto<AdminSelect name="productId" value={productId} onChange={e=>setProductId(Number(e.target.value))}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</AdminSelect></label>
        <div className="form-grid"><label>Costo unitario (Bs)<input name="cost" type="number" min="0" step=".01" defaultValue={relation?.cost??product?.cost??0} key={supplier.id+':'+productId+':'+(relation?.cost??'')} required/></label><label>Código del proveedor<input name="supplierCode" maxLength="100" defaultValue={relation?.supplierCode||''} placeholder="Código o SKU"/></label></div>
        <div className="form-grid"><label>Unidad de compra<input name="purchaseUnit" maxLength="60" defaultValue={relation?.purchaseUnit||'Unidad'} placeholder="Caja, paquete, unidad"/></label><label>Mínimo de pedido<input name="minOrderQty" type="number" min="1" step="1" defaultValue={relation?.minOrderQty??1}/></label></div>
        <label>Días estimados de entrega<input name="leadDays" type="number" min="0" step="1" defaultValue={relation?.leadDays??0}/></label>
        <button className="primary" disabled={busy}>Guardar relación</button>
      </form>}
    </details>
    {phone&&<a className="subtle supplier-order-link" href={`https://wa.me/${phone}${reorder.length?`?text=${encodeURIComponent(message)}`:''}`} target="_blank" rel="noreferrer">{reorder.length?`Preparar pedido · ${reorder.length} productos por reponer`:'Abrir WhatsApp del proveedor'}</a>}
    {reorder.length>0&&<button type="button" className="primary supplier-order-link" disabled={busy} onClick={()=>act({type:'supplierOrderCreate',supplierId:supplier.id,items:reorder.map(x=>({productId:x.product.id,qty:x.qty,cost:Number(x.link.cost||0)}))},'Orden de compra guardada como pendiente.')}>Registrar orden de compra</button>}
    {!phone&&<small>Agrega WhatsApp para preparar pedidos desde aquí.</small>}
  </details>;
}
function SupplierOrderRow({order,act,busy,supplier}) {
  const [quantities,setQuantities]=useState(()=>Object.fromEntries(order.items.map(i=>[i.productId,i.qty])));
  const [payment,setPayment]=useState('Por pagar');
  const next={Pendiente:'Enviado',Enviado:'Confirmado',Confirmado:'En tránsito'}[order.status];
  const hasReceivedUnits=Object.values(quantities).some(q=>Number(q)>0);
  return <div className="business-entry"><div className="business-entry-head"><b>Orden OC-{order.id} · {supplier?.name||'Proveedor'}</b><span className="pill">{order.status}</span></div>
    <small>{date(order.date)} · Estimado {money(order.totalEstimate)}</small>
    <p>{order.items.map(i=>`${i.qty} × ${i.name} · ${money(i.cost)}`).join('  |  ')}</p>
    {next&&<div className="business-actions"><button className="primary" disabled={busy} onClick={()=>act({type:'supplierOrderStatus',supplierOrderId:order.id,status:next},'Estado de la orden actualizado.')}>{next}</button><button className="subtle" disabled={busy} onClick={()=>act({type:'supplierOrderStatus',supplierOrderId:order.id,status:'Cancelado'},'Orden cancelada.')}>Cancelar</button></div>}
    {['Confirmado','En tránsito'].includes(order.status)&&<form className="supplier-product-form" onSubmit={e=>{e.preventDefault();act({type:'supplierOrderReceive',supplierOrderId:order.id,payment,items:order.items.map(i=>({productId:i.productId,qty:Number(quantities[i.productId]??0),cost:Number(i.cost)})).filter(i=>i.qty>0)},'Recepción registrada; inventario y costo actualizados.');}}>
      <b>Registrar recepción real</b>{order.items.map(i=><label key={i.productId}>{i.name} · pedidas {i.qty}<input type="number" min="0" step="1" value={quantities[i.productId]??''} onChange={e=>setQuantities(q=>({...q,[i.productId]:e.target.value}))} onBlur={()=>{if(String(quantities[i.productId]??'').trim()==='')setQuantities(q=>({...q,[i.productId]:0}));}}/></label>)}
      <label>Pago de esta recepción<AdminSelect value={payment} onChange={e=>setPayment(e.target.value)}><option>Por pagar</option>{payments.map(p=><option key={p}>{p}</option>)}</AdminSelect></label>
      <button className="primary" disabled={busy||!hasReceivedUnits}>Confirmar recepción y actualizar stock</button>
    </form>}
  </div>;
}
export default function BusinessPanel({page,data,act,busy,employeeId,setEmployeeId,reportSection,setReportSection}) {
  const b=data.business;
  const [saleId,setSaleId]=useState('');
  const [reportPeriod,setReportPeriod]=useState('day');
  const [reportAnchor,setReportAnchor]=useState(businessDay());
  const [reportCategory,setReportCategory]=useState('all');
  const [localReportSection,setLocalReportSection]=useState('overview');
  const activeReportSection=reportSection??localReportSection;
  const changeReportSection=setReportSection||setLocalReportSection;
  if(!b)return <section className="card"><p>Para habilitar estos módulos ejecuta db/002_business.sql en Neon.</p></section>;
  if(page==='purchases')return <PurchasesWorkspace data={data} act={act} busy={busy}/>;
  if(page==='suppliers')return <SuppliersWorkspace data={data} act={act} busy={busy}/>;
  if(page==='orders')return <div className="business-stack">{data.staff?.employees.some(e=>e.active&&data.staff.shifts.some(s=>s.employeeId===e.id&&!s.endedAt))&&<section className="card"><EmployeeSelect staff={data.staff} value={employeeId} onChange={setEmployeeId}/></section>}<OrdersList orders={b.orders} act={act} busy={busy} cashOpen={data.cash.open} commerce={data.commerce}/></div>;
  if(page==='expenses')return <div className="business-stack">
    <PanelForm title="Registrar gasto" busy={busy} onSubmit={f=>act({type:'expense',description:field(f,'description'),category:field(f,'category'),amount:number(f,'amount'),payment:field(f,'payment')},'Gasto registrado.')}>
      <label>Descripción<input name="description" required/></label><ExpenseCategory used={b.expenses.map(e=>e.category)}/>
      <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Pago<Payment/></label></PanelForm>
    <List title="Gastos">{b.expenses.length?b.expenses.map(e=><div className="business-entry" key={e.id}><b>{e.description} · {money(e.amount)}</b><small>{e.category} · {e.payment} · {date(e.date)}</small>{b.voids&&<VoidButton kind="expense" id={e.id} act={act} busy={busy}/>}</div>):<Empty>Aún no hay gastos.</Empty>}<VoidHistory voids={b.voids} kind="expense"/></List>
  </div>;
  if(page==='cash') {
    const current=b.sessions.find(c=>!c.closedAt);
    return <div className="business-stack">
      {current&&<CashSessionSummary data={data} session={current}/> }
      <PanelForm title="Movimiento de efectivo" busy={busy} disabled={!current} onSubmit={f=>act({type:'cashMovement',amount:number(f,'amount')*(field(f,'direction')==='Salida'?-1:1),reason:field(f,'reason')},'Movimiento registrado.')}>
         <label>Tipo<AdminSelect name="direction"><option>Entrada</option><option>Salida</option></AdminSelect></label>
        <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Motivo<input name="reason" required/></label></PanelForm>
      {b.sessions.filter(c=>c.closedAt).slice(0,5).map(c=><CashSessionSummary key={c.id} data={data} session={c}/>)}
      {!b.sessions.some(c=>c.closedAt)&&!current&&<section className="card"><Empty>No hay sesiones de caja para resumir.</Empty></section>}
      <List title="Movimientos de efectivo">{b.cashMovements.length?b.cashMovements.map(m=><div className="business-entry" key={m.id}><b>{m.reason} · {money(m.amount)}</b><small>{date(m.date)}</small></div>):<Empty>Aún no hay movimientos.</Empty>}</List>
      <PanelForm title="Aporte o retiro de capital" busy={busy} onSubmit={f=>act({type:'capitalEntry',entryType:field(f,'entryType'),amount:number(f,'amount'),payment:field(f,'payment'),note:field(f,'note')},'Movimiento de capital registrado.') }>
         <label>Movimiento<AdminSelect name="entryType"><option>Aporte</option><option>Retiro</option></AdminSelect></label><label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" required/></label><label>Medio de pago<Payment/></label><label>Nota<input name="note" maxLength="250" required placeholder="Capital para reposición, retiro del dueño…"/></label>
      </PanelForm>
      <section className="card"><div className="card-head"><div><div className="kicker">CAPITAL REGISTRADO</div><h3>Aportes y retiros del dueño</h3></div><b>{money(b.capital?.netCapital||0)}</b></div><p className="report-note">Registro de aportes/retiros, no equivale por sí solo al patrimonio contable. Los movimientos en efectivo se reflejan también en caja.</p>{(b.capital?.entries||[]).length?b.capital.entries.map(e=><div className="business-entry" key={e.id}><b>{e.type} · {money(e.amount)}</b><small>{e.payment} · {e.note} · {date(e.date)}</small></div>):<Empty>Aún no se registran aportes ni retiros.</Empty>}</section>
    </div>;
  }
  if(page==='returns') {
    const sale=data.sales.find(s=>s.id===Number(saleId));
    return <div className="business-stack"><section className="card business-form" data-form-scope><h3>Registrar devolución</h3>
       <label>Venta<AdminSelect value={saleId} disabled={!!sale} onChange={e=>setSaleId(e.target.value)}><option value="">Seleccionar venta</option>{[...data.sales].reverse().map(s=><option key={s.id} value={s.id}>#{s.id} · {money(s.total)}</option>)}</AdminSelect></label>
      {sale&&<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const items=sale.items.map(i=>({productId:i.productId,qty:number(f,'qty'+i.productId)})).filter(i=>i.qty>0);
        if(await act({type:'return',saleId:sale.id,reason:field(f,'reason'),items},'Devolución registrada.'))setSaleId('');}}>
        {sale.items.map(i=>{const used=b.returns.filter(r=>r.saleId===sale.id).flatMap(r=>r.items).filter(x=>x.productId===i.productId).reduce((n,x)=>n+x.qty,0);
          return <label key={i.productId}>{i.name} · disponibles {i.qty-used}<input name={'qty'+i.productId} type="number" min="0" max={i.qty-used} step="1" defaultValue="0"/></label>;})}
        <label>Motivo<input name="reason" required/></label><label className="business-check"><input name="restock" type="checkbox" required/> Los productos pueden volver al inventario.</label>
        <div className="business-actions"><button className="primary" disabled={busy||!data.cash.open}>Registrar devolución</button>
        <button type="button" className="subtle" data-discard disabled={busy} onClick={()=>setSaleId('')}>Cancelar</button></div>
      </form>}</section>
      <List title="Devoluciones">{b.returns.length?b.returns.map(r=><div className="business-entry" key={r.id}><b>Venta #{r.saleId} · {money(r.total)}</b><small>{r.reason} · {date(r.date)}</small></div>):<Empty>Aún no hay devoluciones.</Empty>}</List></div>;
  }
  if(page==='reports') {
    const reportData=data;
    const reportBusiness=b;
    const period=reportPeriod, anchor=reportAnchor;
    const periodWindow=reportWindow(period,anchor);
    const sales=reportData.sales.filter(s=>inWindow(s.date,periodWindow));
    const returns=reportBusiness.returns.filter(r=>inWindow(r.date,periodWindow));
    const expenses=reportBusiness.expenses.filter(e=>inWindow(e.date,periodWindow));
    const grossSales=sales.reduce((n,s)=>n+s.total,0);
    const returnDetails=returns.flatMap(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return r.items.map(i=>{const line=sale?.items.find(x=>x.productId===i.productId);return {qty:i.qty,price:line?.price||0,cost:line?.cost||0};});});
    const returnTotal=returnDetails.reduce((n,i)=>n+i.price*i.qty,0);
    const returnCost=returnDetails.reduce((n,i)=>n+i.cost*i.qty,0);
    const cogs=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.cost*i.qty,0),0)-returnCost;
    const netSales=grossSales-returnTotal;
    const grossProfit=netSales-cogs;
    const expenseTotal=expenses.reduce((n,e)=>n+e.amount,0);
    const netProfit=grossProfit-expenseTotal;
    const unitsSold=sales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.qty,0),0)-returns.reduce((n,r)=>n+r.items.reduce((v,i)=>v+i.qty,0),0);
    const stockValue=reportData.products.reduce((n,p)=>n+p.stock*p.cost,0);
    const days=period==='month'?Array.from({length:periodWindow.end.getDate()},(_,i)=>new Date(periodWindow.start.getFullYear(),periodWindow.start.getMonth(),i+1)):Array.from({length:period==='day'?1:Number(period)},(_,i)=>addDays(periodWindow.start,i));
    const daily=days.map(d=>{const key=dayKey(d),daySales=sales.filter(s=>dayKey(s.date)===key),dayReturns=returns.filter(r=>dayKey(r.date)===key),dayExpenses=expenses.filter(e=>dayKey(e.date)===key);
      const returned=dayReturns.flatMap(r=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return r.items.map(i=>{const line=sale?.items.find(x=>x.productId===i.productId);return {price:line?.price||0,cost:line?.cost||0,qty:i.qty};});});
      const revenue=daySales.reduce((n,s)=>n+s.total,0)-returned.reduce((n,i)=>n+i.price*i.qty,0);
      const cost=daySales.reduce((n,s)=>n+s.items.reduce((v,i)=>v+i.cost*i.qty,0),0)-returned.reduce((n,i)=>n+i.cost*i.qty,0);
      const profit=revenue-cost,expense=dayExpenses.reduce((n,e)=>n+e.amount,0);
      return {key,label:shortDay(d),sales:revenue,cost,profit,expenses:expense,net:profit-expense};
    });
    const summaryDays=accumulate(daily,businessDay());
    const fund=replacementFund({sales:reportData.sales,returns:reportBusiness.returns,purchases:reportBusiness.purchases,payments:reportData.commerce?.payments},anchor);
    const categories=[...new Set(reportData.products.map(p=>p.category).filter(Boolean))].sort((a,z)=>a.localeCompare(z,'es'));
    const byPayment=payments.map(payment=>{const gross=sales.filter(s=>s.payment===payment).reduce((n,s)=>n+s.total,0);
      const refund=returns.reduce((n,r)=>{const sale=reportData.sales.find(s=>s.id===r.saleId);return n+(sale?.payment===payment?r.total:0);},0);
      const operatingExpenses=expenses.filter(e=>e.payment===payment).reduce((n,e)=>n+e.amount,0);
      const paidPurchases=reportBusiness.purchases.filter(p=>inWindow(p.date,periodWindow)&&p.payment===payment).reduce((n,p)=>n+p.total,0);
      const supplierPayments=(reportData.commerce?.payments||[]).filter(p=>inWindow(p.date,periodWindow)&&p.payment===payment).reduce((n,p)=>n+p.amount,0);
      return {payment,income:gross-refund,expenses:operatingExpenses,purchases:paidPurchases+supplierPayments,net:gross-refund-operatingExpenses-paidPurchases-supplierPayments};
    });
    const cashNet=byPayment.reduce((n,p)=>n+p.net,0)+reportBusiness.cashMovements.filter(m=>inWindow(m.date,periodWindow)&&!/^Compra #|^Gasto #|^Pago compra #/.test(m.reason)).reduce((n,m)=>n+m.amount,0);
    const expenseGroups=[...expenses.reduce((map,e)=>map.set(e.category,(map.get(e.category)||0)+e.amount),new Map())].sort((a,z)=>z[1]-a[1]);
    const liveCash=reportBusiness.sessions.find(c=>!c.closedAt);
    const inventory=reportData.products.filter(p=>reportCategory==='all'||p.category===reportCategory).sort((a,z)=>a.category.localeCompare(z.category,'es')||(a.brand||'').localeCompare(z.brand||'','es')||a.name.localeCompare(z.name,'es'));
    return <div className="report-stack report-print-area">
      <section className="card report-controls no-print"><div><b>Período del reporte</b><small>{periodWindow.label} · fecha final {anchor}</small></div><div className="stock-filters report-periods">{[['day','Día'],['7','7 días'],['10','10 días'],['15','15 días'],['month','Mes']].map(([id,label])=><button key={id} className={period===id?'selected':''} onClick={()=>setReportPeriod(id)}>{label}</button>)}</div><label>Fecha final<input type="date" value={anchor} onChange={e=>setReportAnchor(e.target.value||businessDay())}/></label><button className="primary" onClick={()=>window.print()}>Imprimir / guardar PDF</button></section>
      <nav className="report-section-nav no-print" aria-label="Secciones del reporte">{[['overview','Resumen'],['inventory','Inventario'],['cash','Caja y flujo']].map(([id,label])=><button type="button" key={id} className={activeReportSection===id?'active':''} aria-current={activeReportSection===id?'page':undefined} onClick={()=>changeReportSection(id)}>{label}</button>)}</nav>
      {activeReportSection==='overview'&&<>
      <div className="report-metrics"><MetricCard label="Ventas netas" value={money(netSales)} note={`${sales.length} ventas registradas`} tone="mint"/><MetricCard label="Utilidad neta estimada" value={money(netProfit)} note="Después de gastos del período" tone={netProfit>=0?'amber':'rose'}/><MetricCard label="Inventario a costo" value={money(stockValue)} note={`${reportData.products.length} productos`} tone="violet"/></div>
      {daily.length>1&&<div className="report-grid"><section className="card"><div className="card-head"><div><div className="kicker">TENDENCIA DIARIA</div><h3>Ventas netas por día</h3></div></div><RevenueChart data={daily}/></section><section className="card"><div className="card-head"><div><div className="kicker">RESULTADO DIARIO</div><h3>Utilidad neta estimada</h3></div></div><ProfitChart data={daily}/></section></div>}
      <ReserveFund fund={fund} periodCost={cogs}/>
      <div className="report-pair">
      <section className="card"><div className="card-head"><div><div className="kicker">ESTADO DE RESULTADOS</div><h3>{periodWindow.label}</h3></div><span className={'result-badge '+(netProfit>=0?'positive':'negative')}>{netProfit>=0?'Utilidad estimada':'Pérdida estimada'}</span></div><div className="income-statement"><div><span>Ventas brutas</span><b>{money(grossSales)}</b></div><div><span>(−) Devoluciones</span><b>{money(returnTotal)}</b></div><div className="subtotal"><span>Ventas netas</span><b>{money(netSales)}</b></div><div><span>(−) Costo de productos vendidos</span><b>{money(cogs)}</b></div><div className="subtotal"><span>Utilidad bruta</span><b>{money(grossProfit)}</b></div><div><span>(−) Gastos registrados</span><b>{money(expenseTotal)}</b></div><div className="total"><span>Utilidad neta estimada</span><b>{money(netProfit)}</b></div></div><p className="report-note">El dinero de caja se controla por separado. Este reporte estima utilidad con el costo guardado en cada venta y no reemplaza una contabilidad fiscal.</p></section>
      <section className="card"><div className="card-head"><div><div className="kicker">GASTOS DEL PERÍODO</div><h3>En qué se gastó</h3></div><b>{money(expenseTotal)}</b></div>{expenseGroups.length?<div className="expense-breakdown">{expenseGroups.map(([category,amount])=><div key={category}><span>{category}</span><b>{money(amount)}</b><i style={{width:`${expenseTotal?Math.max(2,amount/expenseTotal*100):0}%`}}/></div>)}</div>:<Empty>No hay gastos registrados en este período.</Empty>}</section>
      </div>
      {daily.length>1&&<section className="card"><div className="card-head"><div><h3>Ventas y utilidad por día</h3></div></div><div className="table-scroll movement-table"><table><thead><tr><th>Fecha</th>{[['sales','Venta neta'],['cost','Costo vendido'],['profit','Utilidad bruta'],['expenses','Gastos'],['net','Utilidad neta'],['runningSales','Ventas acumuladas'],['runningNet','Utilidad acumulada']].map(([k,l])=><th key={k} className="right">{l}</th>)}</tr></thead><tbody>{[...summaryDays.rows,{key:'total',label:'Total',...summaryDays.total},{key:'avg',label:'Promedio por día',...summaryDays.average}].map(d=><tr key={d.key} className={d.key==='total'||d.key==='avg'?'movement-total':undefined}><td><b>{d.label}</b></td>{[['sales','Venta neta'],['cost','Costo vendido'],['profit','Utilidad bruta'],['expenses','Gastos'],['net','Utilidad neta'],['runningSales','Ventas acumuladas'],['runningNet','Utilidad acumulada']].map(([k,l])=>d[k]===undefined?<td key={k}/>:<td key={k} data-label={l} className="right">{money(d[k])}</td>)}</tr>)}</tbody></table></div></section>}
      </>}
      {activeReportSection==='inventory'&&<>
       <StockMovement products={inventory} movements={reportData.movements||[]} period={periodWindow} inPeriod={d=>inWindow(d,periodWindow)} snapshots={reportBusiness.inventorySnapshots||[]} onSnapshot={()=>act({type:'inventorySnapshot',label:`${periodWindow.label} · ${anchor}`},'Corte de inventario guardado.')}/>
       <section className="card long-card"><div className="card-head"><div><h3>Lista de inventario por marca</h3><p className="report-note">Stock actual, precios y utilidad posible.</p></div><label className="report-category no-print">Categoría<AdminSelect value={reportCategory} onChange={e=>setReportCategory(e.target.value)}><option value="all">Todas</option>{categories.map(c=><option key={c}>{c}</option>)}</AdminSelect></label></div>
        <div className="table-scroll brand-list"><table><thead><tr><th>Producto</th><th className="right">Stock</th><th className="right">Compra</th><th className="right">Venta</th><th className="right">Utilidad / ud.</th><th className="right">Inversión</th><th className="right">Utilidad posible</th></tr></thead>
          {groupByBrand(inventory).map(g=><tbody key={g.brand}><tr className="brand-row"><th colSpan="7">{g.brand}</th></tr>
            {g.items.map(p=><tr key={p.id}><td>{p.name} {p.size}</td><td className="right">{inBoxes(p.stock,p.box)}</td><td className="right">{money(p.cost)}</td><td className="right">{money(p.price)}</td><td className="right">{money(p.price-p.cost)}</td><td className="right">{money(p.cost*p.stock)}</td><td className="right">{money((p.price-p.cost)*p.stock)}</td></tr>)}
            <tr className="movement-total"><td colSpan="5">Subtotal {g.brand}</td><td className="right">{money(g.cost)}</td><td className="right">{money(g.profit)}</td></tr></tbody>)}
          <tbody><tr className="movement-total"><td colSpan="5"><b>Total del inventario</b></td><td className="right"><b>{money(inventory.reduce((n,p)=>n+p.cost*p.stock,0))}</b></td><td className="right"><b>{money(inventory.reduce((n,p)=>n+(p.price-p.cost)*p.stock,0))}</b></td></tr></tbody></table></div></section>
      </>}
      {activeReportSection==='cash'&&<>
      {liveCash&&<section className="card cash-reserve-card"><div><div className="kicker">CAJA FÍSICA</div><h3>Control de efectivo</h3><p>Saldo esperado de la sesión actual; QR y transferencias se revisan por separado.</p></div><strong>{money(expectedCash(data,liveCash))}</strong></section>}
      <section className="card"><div className="card-head"><div><div className="kicker">FLUJO ESTIMADO DEL PERÍODO</div><h3>Entradas y salidas por medio de pago</h3></div><b>{money(cashNet)}</b></div><p className="report-note">Flujo neto registrado: ventas cobradas menos gastos y compras pagadas. No es lo mismo que utilidad ni que el saldo físico de caja.</p><div className="table-scroll"><table><thead><tr><th>Medio</th><th className="right">Cobros netos</th><th className="right">Gastos</th><th className="right">Compras / pagos proveedor</th><th className="right">Flujo neto</th></tr></thead><tbody>{byPayment.map(r=><tr key={r.payment}><td>{r.payment}</td><td className="right">{money(r.income)}</td><td className="right">{money(r.expenses)}</td><td className="right">{money(r.purchases)}</td><td className="right"><b>{money(r.net)}</b></td></tr>)}</tbody></table></div></section>
      </>}
    </div>;
  }
  return null;
}

// Professional relationship view: one product master, many supplier conditions.
function SupplierCard({supplier,products,supplierProducts,act,busy}) {
  const [productId,setProductId]=useState(products[0]?.id||0),[editOpen,setEditOpen]=useState(false),[catalogOpen,setCatalogOpen]=useState(false);
  const relation=supplierProducts.find(x=>x.supplierId===supplier.id&&x.productId===productId);
  const product=products.find(x=>x.id===productId);
  const phone=String(supplier.whatsapp||supplier.phone||'').replace(/\D/g,'');
  const linked=supplierProducts.filter(x=>x.supplierId===supplier.id);
  const reorder=linked.map(x=>({link:x,product:products.find(p=>p.id===x.productId)})).filter(x=>x.product&&x.product.stock<=x.product.min).map(x=>({...x,qty:Math.max(0,(x.product.target||x.product.min*2)-x.product.stock)}));
  const orderTotal=reorder.reduce((sum,x)=>sum+x.qty*Number(x.link.cost||0),0);
  const message=`Hola ${supplier.name}, quisiera consultar disponibilidad y hacer este pedido:\n`+reorder.map(x=>`- ${x.product.name}: ${x.qty} unidades x Bs ${Number(x.link.cost).toFixed(2)} = Bs ${(x.qty*Number(x.link.cost)).toFixed(2)}`).join('\n')+`\nTotal referencial: Bs ${orderTotal.toFixed(2)}. Por favor confirma disponibilidad y precio vigente.`;
  return <details className="business-entry supplier-card" open={catalogOpen} onToggle={e=>setCatalogOpen(e.currentTarget.open)}>
    <summary><span className="supplier-identity"><span className="supplier-avatar">{supplier.name.slice(0,1).toUpperCase()}</span><span><b>{supplier.name}</b><small>{supplier.phone||'Sin telefono'}{supplier.address?' · '+supplier.address:''}</small></span></span><span className="supplier-card-meta"><b>{linked.length}</b><small>productos vinculados</small></span><span className="supplier-card-toggle">{catalogOpen?'Ocultar catalogo':'Gestionar catalogo'} <span aria-hidden="true">›</span></span></summary>
    {editOpen&&<SupplierDialog act={act} busy={busy} initial={supplier} onClose={()=>setEditOpen(false)}/>}<div className="supplier-card-body">
      <div className="supplier-card-actions"><span><small className="kicker">CATALOGO DE COMPRA</small><b>Productos que este proveedor puede abastecer</b></span><button type="button" className="subtle" onClick={()=>setEditOpen(true)}>Editar proveedor</button></div>
      <div className="supplier-products">{linked.length?<div className="supplier-catalog-table"><table><thead><tr><th>Producto</th><th>Codigo proveedor</th><th className="right">Ultimo costo</th><th>Unidad</th><th>Condiciones</th></tr></thead><tbody>{linked.map(x=>{const p=products.find(y=>y.id===x.productId);return p&&<tr key={x.productId}><td><b>{p.name}</b><small>{p.category}{p.size?' · '+p.size:''}</small></td><td>{x.supplierCode||'—'}</td><td className="right"><b>{money(x.cost)}</b></td><td>{x.purchaseUnit||'Unidad'}</td><td>{x.minOrderQty>1?`Min. ${x.minOrderQty}`:'Sin minimo'}{x.leadDays>0?` · ${x.leadDays} dias`:''}</td></tr>;})}</tbody></table></div>:<Empty>Este proveedor aun no tiene productos vinculados.</Empty>}</div>
      <details className="supplier-edit"><summary><span>+ Vincular o actualizar producto</span><small>Asocia un producto del catalogo global con sus condiciones de compra</small></summary>
        {products.length>0&&<form className="supplier-product-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'supplierProduct',supplierId:supplier.id,productId:Number(f.get('productId')),cost:Number(f.get('cost')),supplierCode:field(f,'supplierCode'),purchaseUnit:field(f,'purchaseUnit'),minOrderQty:Number(f.get('minOrderQty')||1),leadDays:Number(f.get('leadDays')||0)},'Catalogo del proveedor actualizado.');}}>
          <label>Producto<AdminSelect name="productId" value={productId} onChange={e=>setProductId(Number(e.target.value))}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</AdminSelect></label>
          <div className="form-grid"><label>Costo unitario (Bs)<input name="cost" type="number" min="0" step=".01" defaultValue={relation?.cost??product?.cost??0} key={supplier.id+':'+productId+':'+(relation?.cost??'')} required/></label><label>Codigo del proveedor<input name="supplierCode" maxLength="100" defaultValue={relation?.supplierCode||''} placeholder="Codigo o SKU"/></label></div>
          <div className="form-grid"><label>Unidad de compra<input name="purchaseUnit" maxLength="60" defaultValue={relation?.purchaseUnit||'Unidad'} placeholder="Caja, paquete, unidad"/></label><label>Minimo de pedido<input name="minOrderQty" type="number" min="1" step="1" defaultValue={relation?.minOrderQty??1}/></label></div>
          <div className="form-grid"><label>Dias estimados de entrega<input name="leadDays" type="number" min="0" step="1" defaultValue={relation?.leadDays??0}/></label><div className="supplier-relation-hint">El producto sigue siendo unico en Productos. Aqui solo se guardan los datos comerciales de este proveedor.</div></div>
          <button className="primary" disabled={busy}>Guardar relacion</button>
        </form>}
      </details>
      <div className="supplier-card-footer">{phone&&<a className="subtle supplier-order-link" href={`https://wa.me/${phone}${reorder.length?`?text=${encodeURIComponent(message)}`:''}`} target="_blank" rel="noreferrer">{reorder.length?`Preparar pedido · ${reorder.length} productos por reponer`:'Abrir WhatsApp del proveedor'}</a>}{reorder.length>0&&<button type="button" className="primary supplier-order-link" disabled={busy} onClick={()=>act({type:'supplierOrderCreate',supplierId:supplier.id,items:reorder.map(x=>({productId:x.product.id,qty:x.qty,cost:Number(x.link.cost||0)}))},'Orden de compra guardada como pendiente.')}>Registrar orden de compra</button>}{!phone&&<small>Agrega WhatsApp para preparar pedidos desde aqui.</small>}</div>
    </div>
  </details>;
}
