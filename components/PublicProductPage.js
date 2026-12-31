'use client';

import { useEffect, useState } from 'react';
import { money } from '../lib/format';
import ProductReviewForm from './ProductReviewForm';
import { ShoppingBag, Minus, Plus } from 'lucide-react';
import { useShopping } from './useShopping';
import { changeQuantity } from '../lib/shopping';
import { demoProducts, loadDemo } from '../lib/demoStore';

export default function PublicProductPage({ id }) {
  const {cart,setCart}=useShopping();
  const [photo,setPhoto]=useState('');
  const [storageError,setStorageError]=useState(false);
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [product, setProduct] = useState(null);
  const [detail, setDetail] = useState(null);
  const [whatsapp, setWhatsapp] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    setPhoto('');
    Promise.all([
      fetch('/api/catalog', { cache: 'no-store' }).then(response => {
        if(!response.ok) throw new Error();
        return response.json();
      }),
      fetch('/api/store/product/'+encodeURIComponent(id), { cache: 'no-store' }).then(response => response.ok ? response.json() : null).catch(()=>null),
    ]).then(([catalog, extra]) => {
      if (!active) return;
      const products=catalog.mode==='demo'?demoProducts(loadDemo()):catalog.products || [];
      setProduct(products.find(item => String(item.slug || '') === String(id) || String(item.id) === String(id)) || null);
      setDetail(extra);
      setWhatsapp(catalog.whatsapp || '');
    }).catch(() => {if(active)setFailed(true);}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id,attempt]);

  if (loading) return <main className="public-content-page"><p className="public-empty">Cargando producto…</p></main>;
  if (!product||failed) return <main className="public-content-page"><a className="public-back-link" href="/">← Volver a la tienda</a><p className="public-empty">{failed?<>No se pudo cargar el catálogo. <button onClick={()=>setAttempt(n=>n+1)}>Reintentar</button></>:'No se encontró este producto.'}</p></main>;
  const photos = [...new Set([product.image,...(detail?.images || []).map(item=>item.url)].filter(Boolean))];
  const qty=cart[product.id]||0;
  function change(delta) {
    const saved=setCart(previous=>changeQuantity(previous,product,delta));
    setStorageError(!saved);
  }

  return <main className="public-content-page public-product-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <article className="public-product-card">
      <div className="public-product-media"><img src={photo||photos[0]||'/dioxilife-logo.webp'} alt={product.name}/>
        {photos.length>1&&<div className="public-product-photos">{photos.map((url,index)=><button key={url} aria-pressed={(photo||photos[0])===url} onClick={()=>setPhoto(url)} aria-label={'Ver imagen '+(index+1)}><img src={url} alt="" loading="lazy"/></button>)}</div>}
      </div>
      <div className="public-product-copy"><span>{product.category}{product.brand?' · '+product.brand:''}</span><h1>{product.name}</h1>
        {product.size&&<p className="public-product-size">{product.size}</p>}
        <div className="public-product-price">{product.originalPrice>product.price&&<del>{money(product.originalPrice)}</del>}<strong>{money(product.price)}</strong></div>
        <p className="public-product-stock">{product.stock?'Disponible':'Agotado'}</p>
        {product.description&&<p className="public-product-description">{product.description}</p>}
        <div className="product-purchase">
          {qty>0?<><div className="product-stepper">
            <button aria-label="Restar una unidad" onClick={()=>change(-1)}><Minus size={17}/></button>
            <output>{qty}</output>
            <button aria-label="Sumar una unidad" disabled={qty>=product.stock} onClick={()=>change(1)}><Plus size={17}/></button>
          </div>{!storageError&&<a className="public-product-order" href="/?pedido=1"><ShoppingBag size={18}/>Ver mi pedido</a>}</>:
          product.stock>0?<button className="public-product-order" onClick={()=>change(1)}><ShoppingBag size={18}/>Agregar al pedido</button>:
          whatsapp?<a className="public-product-order" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quisiera consultar disponibilidad de '+product.name)} target="_blank" rel="noreferrer">Consultar disponibilidad</a>:<a href="/#catalogo">Ver otros productos</a>}
        </div>
        {storageError&&<p role="alert">No se pudo guardar el pedido. <a href={'/?producto='+product.id}>Pedir desde la tienda</a></p>}
        <section className="public-product-reviews"><h2>Comparte tu opinión</h2><ProductReviewForm productId={product.id}/></section>
        {detail?.protocols?.length>0&&<section><h2>Protocolos relacionados</h2><div className="public-protocol-tags">{detail.protocols.map(item=><a key={item.id} href={'/protocolos?protocolo='+item.id}>{item.titulo}</a>)}</div></section>}
        {detail?.relatedProducts?.length>0&&<section><h2>Más productos de esta categoría</h2><div className="public-related-products">{detail.relatedProducts.map(item=><a key={item.id} href={'/producto/'+(item.slug||item.id)}><b>{item.name}</b><span>{money(item.price)}</span></a>)}</div></section>}
        {detail?.reviews?.length>0&&<section><h2>Opiniones publicadas</h2><p className="public-review-disclaimer">Experiencias personales; no constituyen evidencia clínica ni consejo médico.</p>
          {detail.reviews.map(item=><article className="public-product-review" key={item.id}>{Number(item.rating)>0&&<div className="shop-review-rating">{'★'.repeat(Math.min(5,Number(item.rating)))}</div>}<p>“{item.comment}”</p><b>{item.name}</b></article>)}
        </section>}
      </div>
    </article>
  </main>;
}
