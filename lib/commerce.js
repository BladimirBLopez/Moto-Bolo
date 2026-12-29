import { PAYMENTS } from './payments.js';
import { applyStaffAction, withStaff } from './employees.js';
import { editDemoProduct } from './productEdit.js';
import { catalogProductFields } from './catalog.js';

export function businessDate() {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/La_Paz',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
export function effectivePrice(product, promotions=[], day=businessDate()) {
  const p=promotions.find(x=>x.productId===product.id&&x.active&&x.startsOn<=day&&day<=x.endsOn);
  return p?Math.round(Math.round(product.price*100)*(100-p.percent)/100)/100:product.price;
}
export function purchaseBalance(purchase, payments=[]) {
  if(purchase.payment!=='Por pagar')return 0;
  return Math.round((purchase.total-payments.filter(p=>p.purchaseId===purchase.id).reduce((n,p)=>n+p.amount,0))*100)/100;
}
export function withCommerce(state) {
  const s=withStaff(state);
  s.commerce ||= {customers:[],payments:[],promotions:[],saleCustomers:{}};
  s.banners ||= [];
  s.paymentQr ||= '';
  return s;
}
export function applyCommerceAction(state,a) {
  let s=withCommerce(state), c=s.commerce;
  if(['product','productEdit'].includes(a.type)&&a.product)
    a={...a,product:catalogProductFields(a.product,s.products)};
  if(a.requestId&&s.business.requests?.[a.requestId])return s;
  const id=rows=>Math.max(0,...rows.map(x=>x.id))+1;
  if(a.type==='productEdit'){
    editDemoProduct(s,a.productId,a.product);
    if(a.requestId){s.business.requests ||= {};s.business.requests[a.requestId]=true;}
    return s;
  }
  if(a.type==='bannerSave'||a.type==='bannerActive') {
    if(a.type==='bannerActive') {
      const b=s.banners.find(b=>b.id===a.id);
      if(!b||typeof a.active!=='boolean')throw Error('Datos inválidos.');
      b.active=a.active;
    } else {
      if(!a.name?.trim()||!a.image||!a.startsOn||(a.endsOn&&a.endsOn<a.startsOn)||!['catalog','offers','category'].includes(a.target)||(a.target==='category'&&!a.category))throw Error('Revisa los datos del banner.');
      const {name,title,subtitle,image,mobileImage,target,category,buttonLabel,position,startsOn,endsOn,active}=a;
      const b={name:name.trim(),title:title||'',subtitle:subtitle||'',image,mobileImage:mobileImage||'',target,category:category||'',buttonLabel:buttonLabel||'',position:Number(position)||0,startsOn,endsOn:endsOn||null,active:active!==false};
      if(a.id) {
        const current=s.banners.find(x=>x.id===a.id);
        if(!current)throw Error('Datos inválidos.');
        Object.assign(current,b);
      } else s.banners.push({...b,id:id(s.banners)});
    }
    if(a.requestId)s.business.requests[a.requestId]=true;
    return s;
  }
  if(a.type==='paymentQrSave') {
    const paymentQr=String(a.paymentQr||'').trim();
    if(paymentQr.length>1000|| (paymentQr && !/^(https?:\/\/|\/)/.test(paymentQr)))throw Error('La imagen del QR no es válida.');
    s.paymentQr=paymentQr;
    return s;
  }
  if(['customer','supplierPayment','promotion','promotionActive','productContent'].includes(a.type)) {
    if(a.type==='productContent') {
      const p=s.products.find(p=>p.id===a.productId);
      if(!p||String(a.brand||'').length>100||String(a.description||'').length>2000)throw Error('Datos inválidos.');
      p.brand=String(a.brand||'').trim();p.description=String(a.description||'').trim();
    } else if(a.type==='customer') {
      const phone=String(a.phone||'').replace(/\D/g,'');
      if(!a.name?.trim()||phone.length<6||c.customers.some(x=>x.phone===phone))throw Error('Revisa el nombre y teléfono. El teléfono debe ser único.');
      c.customers.push({id:id(c.customers),name:a.name.trim(),phone});
    } else if(a.type==='supplierPayment') {
      const p=s.business.purchases.find(x=>x.id===a.purchaseId);
      if(!p||!Number.isFinite(a.amount)||a.amount<=0||!PAYMENTS.includes(a.payment))throw Error('Datos inválidos.');
      if(a.amount>purchaseBalance(p,c.payments))throw Error('El pago supera el saldo.');
      const session=s.business.sessions.find(x=>!x.closedAt);
      if(a.payment==='Efectivo'&&!session)throw Error('Abre la caja antes de vender.');
      const date=new Date().toISOString();
      c.payments.unshift({id:id(c.payments),purchaseId:p.id,amount:a.amount,payment:a.payment,date});
      if(a.payment==='Efectivo')s.business.cashMovements.unshift({id:id(s.business.cashMovements),sessionId:session.id,amount:-a.amount,reason:'Pago compra #'+p.id,date});
    } else if(a.type==='promotion') {
      if(!s.products.some(p=>p.id===a.productId)||!Number.isInteger(a.percent)||a.percent<1||a.percent>99||!a.startsOn||!a.endsOn||a.endsOn<a.startsOn||c.promotions.some(p=>p.productId===a.productId&&p.active))throw Error('Revisa la promoción. Solo puede haber una activa por producto.');
      c.promotions.unshift({id:id(c.promotions),productId:a.productId,percent:a.percent,startsOn:a.startsOn,endsOn:a.endsOn,active:true});
    } else {
      const p=c.promotions.find(x=>x.id===a.promotionId);
      if(!p||typeof a.active!=='boolean'||(a.active&&c.promotions.some(x=>x.id!==p.id&&x.productId===p.productId&&x.active)))throw Error('Datos inválidos.');
      p.active=a.active;
    }
    if(a.requestId){s.business.requests ||= {};s.business.requests[a.requestId]=true;}
    return s;
  }
  const selling=a.type==='sale'||a.type==='order';
  const base=new Map(s.products.map(p=>[p.id,p.price]));
  if(selling)s.products.forEach(p=>{p.price=effectivePrice(p,c.promotions);});
  if(a.customerId&&!c.customers.some(x=>x.id===a.customerId))throw Error('Cliente inexistente.');
  s=applyStaffAction(s,a);
  if(a.type==='product') {
    const p=s.products.at(-1);
    if(p)p.target=Number(a.product.target??Math.max(Number(p.min||0)*2,Number(p.stock||0)));
  }
  if(selling)s.products.forEach(p=>{p.price=base.get(p.id);});
  if(a.customerId&&(a.type==='sale'||(a.type==='orderStatus'&&a.status==='Entregado'))) {
    const sale=a.type==='sale'?s.sales.at(-1):s.sales.find(x=>x.id===s.business.orders.find(o=>o.id===a.orderId)?.saleId);
    if(sale){sale.customerId=a.customerId;s.commerce.saleCustomers[sale.id]=a.customerId;}
  }
  return s;
}
