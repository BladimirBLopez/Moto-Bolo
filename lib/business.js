import { applyAction } from './operations.js';

const money = n => Math.round(n * 100) / 100;
const nextId = rows => Math.max(0, ...rows.map(r=>r.id)) + 1;
export function withBusiness(state) {
  const s=structuredClone(state);
  s.business ||= {suppliers:[],purchases:[],expenses:[],sessions:[],cashMovements:[],orders:[],returns:[],barcodes:{},requests:{}};
  const b=s.business;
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
  else if(a.type==='supplier') {
    if(!requireText(a.name)||b.suppliers.some(x=>x.name.toLowerCase()===a.name.trim().toLowerCase()))throw Error('El proveedor está vacío o ya existe.');
    b.suppliers.push({id:nextId(b.suppliers),name:a.name.trim(),phone:a.phone?.trim()||''});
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
    }
    b.purchases.unshift({id,supplierId:a.supplierId,reference:a.reference?.trim()||'',payment,items:a.items,total:money(total),date:now});
    if(payment==='Efectivo')b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:-money(total),reason:'Compra #'+id,date:now});
  } else if(a.type==='expense') {
    if(!requireText(a.description)||!requireText(a.category)||!positive(a.amount)||!['Efectivo','QR','Transferencia','Tarjeta'].includes(a.payment))throw Error('Revisa los datos del gasto.');
    const c=session();if(a.payment==='Efectivo'&&!c)throw Error('Abre la caja para registrar un gasto en efectivo.');
    const id=nextId(b.expenses);b.expenses.unshift({id,description:a.description.trim(),category:a.category.trim(),amount:a.amount,payment:a.payment,date:now});
    if(a.payment==='Efectivo')b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:-a.amount,reason:'Gasto #'+id,date:now});
  } else if(a.type==='cashMovement') {
    const c=session();if(!c||!Number.isFinite(a.amount)||a.amount===0||!requireText(a.reason))throw Error('Revisa el movimiento de caja.');
    b.cashMovements.unshift({id:nextId(b.cashMovements),sessionId:c.id,amount:a.amount,reason:a.reason.trim(),date:now});
  } else if(a.type==='order') {
    if(a.adult!==true||!a.items?.length)throw Error('Completa los datos del pedido.');
    const seen=new Set(),items=[];let total=0;
    for(const i of a.items) {
      const p=s.products.find(p=>p.id===i.productId);
      if(!p||seen.has(p.id)||!Number.isInteger(i.qty)||i.qty<1||p.stock<i.qty)throw Error('Stock insuficiente.');
      seen.add(p.id);items.push({productId:p.id,name:p.name,qty:i.qty,price:p.price});total+=p.price*i.qty;
    }
    b.orders.unshift({id:nextId(b.orders),customer:'Cliente web',phone:'',status:'Pendiente',items,total:money(total),date:now,saleId:null});
  } else if(a.type==='orderStatus') {
    const o=b.orders.find(x=>x.id===a.orderId);
    const allowed={Pendiente:['Confirmado','Cancelado'],Confirmado:['Preparando','Cancelado'],Preparando:['Entregado','Cancelado']};
    if(!o||!allowed[o.status]?.includes(a.status))throw Error('Estado de pedido inválido.');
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
export function replenishment(products,sales,returns=[]) {
  const cutoff=Date.now()-30*86400000;
  return products.filter(p=>p.stock<=p.min).map(p=>{
    const sold=sales.filter(s=>new Date(s.date).getTime()>=cutoff).flatMap(s=>s.items).filter(i=>i.productId===p.id).reduce((n,i)=>n+i.qty,0);
    const returned=returns.filter(r=>new Date(r.date).getTime()>=cutoff).flatMap(r=>r.items).filter(i=>i.productId===p.id).reduce((n,i)=>n+i.qty,0);
    return {...p,suggested:Math.max(1,p.min*2,Math.ceil(Math.max(0,sold-returned)/30*7))-p.stock};
  });
}
