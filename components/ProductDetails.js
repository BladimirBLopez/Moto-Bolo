'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../lib/icons';
import { money } from '../lib/format';

export default function ProductDetails({product,children,saved,onSave,onAdd,onClose,whatsapp}) {
  const dialog=useRef(null);
  const [qty,setQty]=useState(1), [shared,setShared]=useState(false);
  const [publicDetail,setPublicDetail]=useState(null);
  useEffect(()=>{
    const el=dialog.current;
    if(el&&!el.open)el.showModal();
    return ()=>{if(el?.open)el.close();};
  },[]);
  useEffect(()=>{
    let active=true;
    fetch('/api/store/product/'+product.id,{cache:'no-store'}).then(async response=>{
      if(!response.ok)return null;
      return response.json();
    }).then(data=>{if(active&&data&&!data.error)setPublicDetail(data);}).catch(()=>{});
    return ()=>{active=false;};
  },[product.id]);
  async function share() {
    const url=new URL('/producto/'+(product.slug||product.id),window.location.origin);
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
        {publicDetail?.images?.length>0&&<div className="detail-gallery" aria-label="Más imágenes del producto">
          {publicDetail.images.filter(item=>item.url&&item.url!==product.image).map((item,index)=><a key={item.url+index} href={item.url} target="_blank" rel="noreferrer" aria-label={'Abrir imagen '+(index+1)}><img src={item.url} alt={product.name+' '+(index+1)} loading="lazy"/></a>)}
        </div>}
        {publicDetail?.protocols?.length>0&&<section className="detail-public-content"><h3>Protocolos relacionados</h3>
          <div className="detail-protocol-list">{publicDetail.protocols.map(item=><span key={item.id}>{item.titulo}</span>)}</div>
        </section>}
        {publicDetail?.reviews?.length>0&&<section className="detail-public-content"><h3>Reseñas</h3>
          {publicDetail.reviews.map(item=><article className="detail-review" key={item.id}>
            {Number(item.rating)>0&&<span aria-label={`${item.rating} de 5 estrellas`}>{'★'.repeat(Math.min(5,Number(item.rating)))}</span>}
            <p>{item.comment}</p><b>{item.name}</b>{item.timeUsed&&<small>{item.timeUsed}</small>}
          </article>)}
        </section>}
        <p className="detail-size">{product.stock?'Disponible':'Agotado'}</p>
        {product.stock>0?<div className="detail-actions">
          <div className="shop-step"><button disabled={qty<=1} onClick={()=>setQty(q=>q-1)} aria-label="Reducir cantidad">−</button>{qty}
            <button disabled={qty>=product.stock} onClick={()=>setQty(q=>q+1)} aria-label="Aumentar cantidad">+</button></div>
          <button className="shop-send" disabled={!product.stock} onClick={()=>{onAdd(qty);onClose();}}>Agregar al pedido</button>
        </div>:whatsapp?<a className="shop-send detail-contact" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quisiera consultar disponibilidad de '+product.name+'.')} target="_blank" rel="noreferrer">Consultar disponibilidad por WhatsApp</a>:<p className="detail-size">Consulta disponibilidad antes de realizar el pedido.</p>}
        <div className="detail-links"><button onClick={onSave}>{saved?'Quitar de favoritos':'Guardar favorito'}</button>
          <button onClick={share}>{shared?'Enlace copiado':'Compartir'}</button></div>
      </div>
    </div>
  </dialog>;
}
