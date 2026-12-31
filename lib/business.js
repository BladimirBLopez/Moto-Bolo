import { PAYMENTS } from './payments.js';
import { applyAction } from './operations.js';

const money = n => Math.round(n * 100) / 100;
const nextId = rows => Math.max(0, ...rows.map(r=>r.id)) + 1;
export function withBusiness(state) {
  const s=structuredClone(state);
  s.business ||= {suppliers:[],supplierProducts:[],supplierOrders:[],capital:{entries:[],contributions:0,withdrawals:0,netCapital:0},inventorySnapshots:[],purchases:[],expenses:[],sessions:[],cashMovements:[],orders:[],returns:[],barcodes:{},requests:{}};
  const b=s.business;
  b.supplierProducts ||= [];
  b.supplierProducts.forEach(link=>{
    link.supplierCode??='';
    link.purchaseUnit??='Unidad';
    link.minOrderQty??=1;
    link.leadDays??=0;
  });
  b.inventorySnapshots ||= [];
  b.supplierOrders ||= [];
  b.capital ||= {entries:[],contributions:0,withdrawals:0,netCapital:0};
  s.products.forEach(p=>{p.target??=Math.max(Number(p.min||0)*2,Number(p.stock||0));});
  if(s.cash.open && !b.sessions.some(x=>!x.closedAt)) {
    const id=nextId(b.sessions);
    b.sessions.push({id,openedAt:s.cash.openedAt,initial:s.cash.initial,closedAt:null,counted:null,expected:null});
    s.sales.forEach(x=>{if(!x.sessionId && x.date>=s.cash.openedAt)x.sessionId=id;});
  }
  return s;
}
export function expectedCash(s, session) {
  const b=s.business;
  if(session.expected!=null)return Number(session.expected);
  return money(session.initial
    + s.sales.filter(x=>x.sessionId===session.id && x.payment==='Efectivo').reduce((n,x)=>n+x.total,0)
    + b.cashMovements.filter(x=>x.sessionId===session.id).reduce((n,x)=>n+x.amount,0)
    - b.returns.filter(x=>x.sessionId===session.id && s.sales.find(sale=>sale.id===x.saleId)?.payment==='Efectivo').reduce((n,x)=>n+x.total,0));
}
export function applyBusinessAction(state,a) {
  let s=withBusiness(state), b=s.business;
  if(a.requestId && b.requests?.[a.requestId]) return s;
  const session=()=>b.sessions.find(x=>!x.closedAt);
  const now=new Date().toISOString();
  const requireText=v=>typeof v==='string' && v.trim().length>0;
  const positive=v=>Number.isFinite(v)&&v>0;
  if(a.type==='cash') {
    if(s.cash.open) {
      if(!Number.isFinite(a.counted)||a.counted<0) throw Error('Indica el efectivo contado.');
      const c=session(); c.expected=expectedCash(s,c);c.counted=a.counted;c.closedAt=now;
      s=applyAction(s,a);
    } else {
      s=applyAction(s,a);b.sessions.push({id:nextId(b.sessions),openedAt:now,initial:a.initial,closedAt:null,counted:null,expected:null});
    }
  } else if(a.type==='sale') {
    const c=session();if(!c)throw Error('Abre la caja antes de vender.');
    s=applyAction(s,a);s.sales.at(-1).sessionId=c.id;
  } else if(a.type==='product' || a.type==='productDetails') {
    const barcode=(a.type==='product'?a.product.barcode:a.barcode)?.trim()||'';
    const existing=s.products.find(p=>p.barcode===barcode && (a.type==='product'||p.id!==a.productId));
    if(barcode&&existing)throw Error('Ese código de barras ya existe.');
    if(a.type==='product') s=applyAction(s,a);
    else if(!s.products.some(p=>p.id===a.productId))throw Error('Producto inexistente.');
    const p=a.type==='product'?s.products.at(-1):s.products.find(p=>p.id===a.productId);
    p.barcode=barcode;
  } else if(a.type==='stock') s=applyAction(s,a);
  else if(a.type==='supplier'||a.type==='supplierSave') {
    if(!requireText(a.name)||a.name.trim().length>150||String(a.phone||'').length>40||String(a.address||'').length>250||String(a.whatsapp||'').length>40)throw Error('Revisa los datos del proveedor.');
    const existing=a.supplierId?b.suppliers.find(x=>x.id===a.supplierId):null;
    if(a.supplierId&&!existing)throw Error('Proveedor inexistente.');
    if(b.suppliers.some(x=>x.id!==existing?.id&&x.name.toLowerCase()===a.name.trim().toLowerCase()))throw Error('El proveedor ya existe.');
    const values={name:a.name.trim(),phone:a.phone?.trim()||'',address:a.address?.trim()||'',whatsapp:a.whatsapp?.replace(/\D/g,'')||''};
    if(existing)Object.assign(existing,values);else b.suppliers.push({id:nextId(b.suppliers),...values});
  } else if(a.type==='supplierProduct') {
    if(!b.suppliers.some(x=>x.id===a.supplierId)||!s.products.some(x=>x.id===a.productId)||!Number.isFinite(a.cost)||a.cost<0||!Number.isInteger(a.minOrderQty)||a.minOrderQty<1||!Number.isInteger(a.leadDays)||a.leadDays<0)throw Error('Revisa el proveedor, producto y costo.');
    const existing=b.supplierProducts.find(x=>x.supplierId===a.supplierId&&x.productId===a.productId);
    const values={cost:a.cost,supplierCode:String(a.supplierCode||'').trim().slice(0,100),purchaseUnit:String(a.purchaseUnit||'Unidad').trim().slice(0,60)||'Unidad',minOrderQty:a.minOrderQty,leadDays:a.leadDays,updatedAt:now};
    if(existing)Object.assign(existing,values);else b.supplierProducts.push({supplierId:a.supplierId,productId:a.productId,...values});
  } else if(a.type==='inventorySettings') {
    const p=s.products.find(x=>x.id===a.productId);
    if(!p||!Number.isInteger(a.min)||a.min<0||!Number.isInteger(a.target)||a.target<a.min)throw Error('La cantidad para reponer debe ser igual o mayor al punto de alerta.');
    p.min=a.min;p.target=a.target;if(a.box!==undefined)p.box=a.box;
  } else if(a.type==='inventorySnapshot') {
    const snapshot={id:nextId(b.inventorySnapshots),label:a.label?.trim()||'Corte de inventario',date:now,
      items:s.products.map(p=>({productId:p.id,name:p.name,category:p.category,brand:p.brand||'',size:p.size,qty:p.stock,cost:p.cost,price:p.price}))};
    b.inventorySnapshots.unshift(snapshot);
  } else if(a.type==='supplierOrderCreate') {
    if(!b.suppliers.some(x=>x.id===a.supplierId)||!a.items?.length)throw Error('Selecciona proveedor y productos.');
    const seen=new Set();let totalEstimate=0;
    const items=a.items.map(i=>{const p=s.products.find(x=>x.id===i.productId);if(!p||seen.has(i.productId)||!Number.isInteger(i.qty)||i.qty<1||!Number.isFinite(i.cost)||i.cost<0)throw Error('Revisa los productos del pedido.');seen.add(i.productId);totalEstimate+=i.qty*i.cost;return {productId:p.id,name:p.name,qty:i.qty,cost:i.cost};});
    b.supplierOrders.unshift({id:nextId(b.supplierOrders),supplierId:a.supplierId,status:'Pendiente',notes:(a.notes||'').trim(),totalEstimate:money(totalEstimate),date:now,items});
  } else if(a.type==='supplierOrderStatus') {
    const order=b.supplierOrders.find(x=>x.id===a.supplierOrderId);
    const allowed={Pendiente:['Enviado','Cancelado'],Enviado:['Confirmado','Cancelado'],Confirmado:['En tránsito','Cancelado'],'En tránsito':['Cancelado']};
    if(!order||!allowed[order.status]?.includes(a.status))throw Error('Estado de orden de compra inválido.');
    order.status=a.status;
  } else if(a.type==='supplierOrderReceive') {
    const order=b.supplierOrders.find(x=>x.id===a.supplierOrderId);
    if(!order||!['Confirmado','En tránsito'].includes(order.status)||!a.items?.length)throw Error('No se puede recibir esta orden.');
    const items=a.items.filter(i=>i.qty>0);
    if(!items.length||items.some(i=>!order.items.some(x=>x.productId===i.productId)||!Number.isInteger(i.qty)||i.qty<0||!Number.isFinite(i.cost)||i.cost<0))throw Error('Revisa las cantidades recibidas.');
    s=applyBusinessAction(s,{type:'purchase',supplierId:order.supplierId,reference:'OC-'+order.id,payment:a.payment||'Por pagar',items});
    b=s.business;const received=b.supplierOrders.find(x=>x.id===a.supplierOrderId);received.status='Recibido';received.purchaseId=b.purchases[0]?.id;received.receivedAt=now;
  } else if(a.type==='capitalEntry') {
    if(!['Aporte','Retiro'].includes(a.entryType)||!positive(a.amount)||!PAYMENTS.includes(a.payment)||!requireText(a.note))throw Error('Revisa el movimiento de capital.');
    const c=session();if(a.payment==='Efectivo'&&!c)throw Error('Abre la caja para registrar un movimiento de capital en efectivo.');
    const entry={id:nextId(b.capital.entries),type:a.entryType,amount:money(a.amount),payment:a.payment,note:a.note.trim(),date:now};
    b.capital.entries.unshift(entry);
    if(a.payment==='Efectivo')b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:a.entryType==='Aporte'?entry.amount:-entry.amount,reason:`${a.entryType} de capital #${entry.id}`,date:now});
    b.capital.contributions=money(b.capital.entries.filter(x=>x.type==='Aporte').reduce((n,x)=>n+x.amount,0));
    b.capital.withdrawals=money(b.capital.entries.filter(x=>x.type==='Retiro').reduce((n,x)=>n+x.amount,0));
    b.capital.netCapital=money(b.capital.contributions-b.capital.withdrawals);
  } else if(a.type==='purchase') {
    if(!b.suppliers.some(x=>x.id===a.supplierId)||!a.items?.length)throw Error('Selecciona proveedor y productos.');
    if(a.reference?.trim()&&b.purchases.some(x=>x.supplierId===a.supplierId&&x.reference.toLowerCase()===a.reference.trim().toLowerCase()))throw Error('La referencia de compra ya existe.');
    const payment=a.payment||'Por pagar';const c=session();
    if(!['Por pagar','Efectivo','QR','Transferencia','Tarjeta'].includes(payment)||(payment==='Efectivo'&&!c))throw Error('Revisa el pago de la compra.');
    const id=nextId(b.purchases), seen=new Set();let total=0;
    for(const i of a.items) {
      const p=s.products.find(p=>p.id===i.productId);
      if(!p||seen.has(p.id)||!Number.isInteger(i.qty)||i.qty<1||!Number.isFinite(i.cost)||i.cost<0)throw Error('Revisa los productos de la compra.');
      seen.add(p.id);p.cost=money((p.cost*p.stock+i.cost*i.qty)/(p.stock+i.qty));
      p.stock+=i.qty;total+=i.qty*i.cost;s.movements.push({productId:p.id,qty:i.qty,date:now,reason:'Compra #'+id});
      const offered=b.supplierProducts.find(x=>x.supplierId===a.supplierId&&x.productId===p.id);
      if(offered){offered.cost=i.cost;offered.updatedAt=now;}else b.supplierProducts.push({supplierId:a.supplierId,productId:p.id,cost:i.cost,updatedAt:now});
    }
    b.purchases.unshift({id,supplierId:a.supplierId,reference:a.reference?.trim()||'',payment,items:a.items,total:money(total),date:now});
    if(payment==='Efectivo')b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:-money(total),reason:'Compra #'+id,date:now});
  } else if(a.type==='expense') {
    if(!requireText(a.description)||!requireText(a.category)||!positive(a.amount)||!PAYMENTS.includes(a.payment))throw Error('Revisa los datos del gasto.');
    const c=session();if(a.payment==='Efectivo'&&!c)throw Error('Abre la caja para registrar un gasto en efectivo.');
    const id=nextId(b.expenses);b.expenses.unshift({id,description:a.description.trim(),category:a.category.trim(),amount:a.amount,payment:a.payment,date:now});
    if(a.payment==='Efectivo')b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:-a.amount,reason:'Gasto #'+id,date:now});
  } else if(a.type==='cashMovement') {
    const c=session();if(!c||!Number.isFinite(a.amount)||a.amount===0||!requireText(a.reason))throw Error('Revisa el movimiento de caja.');
    b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:a.amount,reason:a.reason.trim(),date:now});
  } else if(a.type==='order') {
    if(!Array.isArray(a.items)||!a.items.length)throw Error('Completa los datos del pedido.');
    const seen=new Set(),items=[];let total=0;
    for(const i of a.items) {
      const p=s.products.find(p=>p.id===i.productId);
      if(!p||seen.has(p.id)||!Number.isInteger(i.qty)||i.qty<1||p.stock<i.qty)throw Error('Stock insuficiente.');
      seen.add(p.id);items.push({productId:p.id,name:p.name,qty:i.qty,price:p.price});total+=p.price*i.qty;
    }
    b.orders.unshift({id:nextId(b.orders),customer:'Cliente web',phone:'',status:'Pendiente',items,total:money(total),date:now,saleId:null});
  } else if(a.type==='orderStatus') {
    const o=b.orders.find(x=>x.id===a.orderId);
    const next=o&&nextOrderStatus(o);
    if(!next||![next,'Cancelado'].includes(a.status))throw Error('Estado de pedido inválido.');
    if(a.status==='Entregado') {
      s=applyBusinessAction(s,{type:'sale',payment:a.payment,items:o.items});
      b=s.business;const sale=s.sales.at(-1);sale.items.forEach(i=>{i.price=o.items.find(x=>x.productId===i.productId).price;});
      sale.total=o.total;o.saleId=sale.id;
      b.orders.find(x=>x.id===o.id).saleId=sale.id;
    }
    b.orders.find(x=>x.id===o.id).status=a.status;
  } else if(a.type==='return') {
    const c=session(),sale=s.sales.find(x=>x.id===a.saleId);
    if(!c||!sale||!requireText(a.reason)||!a.items?.length)throw Error('Revisa la devolución y abre la caja.');
    let total=0;const seen=new Set();
    for(const i of a.items) {
      const line=sale.items.find(x=>x.productId===i.productId);
      const returned=b.returns.filter(r=>r.saleId===sale.id).flatMap(r=>r.items).filter(x=>x.productId===i.productId).reduce((n,x)=>n+x.qty,0);
      if(!line||seen.has(i.productId)||!Number.isInteger(i.qty)||i.qty<1||i.qty+returned>line.qty)throw Error('Cantidad de devolución inválida.');
      seen.add(i.productId);total+=line.price*i.qty;
    }
    const id=nextId(b.returns);
    for(const i of a.items){const p=s.products.find(p=>p.id===i.productId);p.stock+=i.qty;s.movements.push({productId:p.id,qty:i.qty,date:now,reason:'Devolución #'+id});}
    b.returns.unshift({id,saleId:sale.id,sessionId:c.id,reason:a.reason.trim(),total:money(total),items:a.items,date:now});
  } else throw Error('Operación desconocida.');
  s.business=b;
  if(a.requestId){b.requests ||= {};b.requests[a.requestId]=true;}
  return s;
}
// Misma regla que las alertas y el pedido al proveedor: completar hasta la meta.
const orderSteps = new Map([['Pendiente','Confirmado'],['Confirmado','Preparando'],['Preparando','Entregado']]);
export const nextOrderStatus = order => orderSteps.get(order.status);

export function activeOrders(orders=[]) {
  return orders.filter(nextOrderStatus).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id-b.id);
}

export function workQueue(products=[],orders=[]) {
  const low=replenishment(products).sort((a,b)=>a.stock-b.stock||b.suggested-a.suggested);
  const out=low.filter(product=>product.stock<=0);
  const active=activeOrders(orders);
  return {low,out,active,restock:low.filter(product=>product.stock>0)};
}

export function replenishment(products) {
  return products.filter(p=>p.stock<=p.min).map(p=>({...p,suggested:Math.max(0,Number(p.target||p.min*2)-p.stock)}));
}
