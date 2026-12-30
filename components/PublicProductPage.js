'use client';

import { useEffect, useState } from 'react';
import { money } from '../lib/format';
import ProductReviewForm from './ProductReviewForm';

export default function PublicProductPage({ id }) {
  const [product, setProduct] = useState(null);
  const [detail, setDetail] = useState(null);
  const [whatsapp, setWhatsapp] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/catalog', { cache: 'no-store' }).then(response => response.json()),
      fetch('/api/store/product/'+id, { cache: 'no-store' }).then(response => response.ok ? response.json() : null),
    ]).then(([catalog, extra]) => {
      if (!active) return;
      setProduct((catalog.products || []).find(item => String(item.slug || '') === String(id) || String(item.id) === String(id)) || null);
      setDetail(extra);
      setWhatsapp(catalog.whatsapp || '');
    }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <main className="public-content-page"><p className="public-empty">Cargando producto…</p></main>;
  if (!product) return <main className="public-content-page"><a className="public-back-link" href="/">← Volver a la tienda</a><p className="public-empty">No se encontró este producto.</p></main>;
  const photos = (detail?.images || []).map(item=>item.url).filter((url,index,all)=>url&&url!==product.image&&all.indexOf(url)===index);

  return <main className="public-content-page public-product-page">
    <a className="public-back-link" href="/">← Volver a la tienda</a>
    <article className="public-product-card">
      <div className="public-product-media">{product.image?<img src={product.image} alt={product.name}/>:<img src="/dioxilife-logo.webp" alt="Dioxilife Bolivia"/>}
        {photos.length>0&&<div className="public-product-photos">{photos.map((url,index)=><a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${product.name}, imagen ${index+2}`} loading="lazy"/></a>)}</div>}
      </div>
      <div className="public-product-copy"><span>{product.category}{product.brand?' · '+product.brand:''}</span><h1>{product.name}</h1>
        {product.size&&<p className="public-product-size">{product.size}</p>}
        <div className="public-product-price">{product.originalPrice>product.price&&<del>{money(product.originalPrice)}</del>}<strong>{money(product.price)}</strong></div>
        <p className="public-product-stock">{product.stock?'Disponible':'Agotado'}</p>
        {product.description&&<p className="public-product-description">{product.description}</p>}
        <a className="public-product-order" href={product.stock?('/?producto='+product.id):whatsapp?('https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quisiera consultar disponibilidad de '+product.name)):('/?producto='+product.id)} target={!product.stock&&whatsapp?'_blank':undefined} rel={!product.stock&&whatsapp?'noreferrer':undefined}>{product.stock?'Consultar o pedir este producto':'Consultar disponibilidad'}</a>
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
