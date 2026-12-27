'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../lib/icons';
const money=n=>'Bs '+Number(n).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
export default function ProductDetails({product,children,saved,onSave,onAdd,onClose}) {
  const dialog=useRef(null);
  const [qty,setQty]=useState(1), [shared,setShared]=useState(false);
  useEffect(()=>{
    const el=dialog.current;
    if(el&&!el.open)el.showModal();
    return ()=>{if(el?.open)el.close();};
  },[]);
  async function share() {
    const url=new URL(window.location.href);url.searchParams.set('producto',String(product.id));
    try {
      if(navigator.share)await navigator.share({title:product.name,url:url.toString()});
      else {await navigator.clipboard.writeText(url.toString());setShared(true);}
    } catch {}
  }
  return <dialog ref={dialog} className="product-detail" onCancel={e=>{e.preventDefault();onClose();}}
    onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="product-detail-inner">
      <button className="detail-close" onClick={onClose} aria-label="Cerrar ficha"><Icon name="close"/></button>
      <div className="detail-media">{children}</div>
      <div className="detail-copy">
        <div className="shop-card-meta">{product.category}{product.brand?' · '+product.brand:''}</div>
        <h2>{product.name}</h2><p className="detail-size">{product.size}</p>
        {product.originalPrice>product.price&&<span className="detail-discount">−{Math.round((1-product.price/product.originalPrice)*100)}%</span>}
        <div className="detail-price">{product.originalPrice>product.price&&<del>{money(product.originalPrice)}</del>}<strong>{money(product.price)}</strong></div>
        {product.description&&<p className="detail-description">{product.description}</p>}
        <p className="detail-size">{product.stock?'Disponible':'Agotado'}</p>
        <div className="detail-actions">
          <div className="shop-step"><button disabled={qty<=1} onClick={()=>setQty(q=>q-1)} aria-label="Reducir cantidad">−</button>{qty}
            <button disabled={qty>=product.stock} onClick={()=>setQty(q=>q+1)} aria-label="Aumentar cantidad">+</button></div>
          <button className="shop-send" disabled={!product.stock} onClick={()=>{onAdd(qty);onClose();}}>Agregar al pedido</button>
        </div>
        <div className="detail-links"><button onClick={onSave}>{saved?'Quitar de favoritos':'Guardar favorito'}</button>
          <button onClick={share}>{shared?'Enlace copiado':'Compartir'}</button></div>
      </div>
    </div>
  </dialog>;
}
