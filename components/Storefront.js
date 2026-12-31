'use client';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Wine, Tags, ShoppingBag, MessageCircle, ChevronRight, Sparkles, Users } from 'lucide-react';
import ProductDetails from './ProductDetails';
import StoreBanner from './StoreBanner';
import { publicBanners } from '../lib/banners';
import { catalogCategories, normalizeCatalogText } from '../lib/catalog';

import { createDemo } from '../lib/demo';
import { applyCommerceAction, withCommerce, effectivePrice } from '../lib/commerce';
import { money } from '../lib/format';
import { Icon } from '../lib/icons';

function SIcon({name, size=20}) {
  const iconName = name === 'arrow' ? 'arrow' : name;
  return <Icon name={iconName} size={size}/>;
}

function ProductPackArt({tone='purple', label='DIOXILIFE', id='pack'}) {
  const accent=tone==='magenta'?'#d414a8':tone==='blue'?'#2916a3':'#6342bc';
  return <svg viewBox="0 0 180 220" className="shop-pack" aria-hidden="true">
    <defs><linearGradient id={id+'jar'} x1="0" x2="1"><stop stopColor="#fff"/><stop offset=".45" stopColor="#f6f2fc"/><stop offset="1" stopColor="#ded7ee"/></linearGradient></defs>
    <ellipse cx="90" cy="208" rx="58" ry="8" fill="#26145f" opacity=".12"/>
    <rect x="63" y="18" width="54" height="22" rx="6" fill={accent}/>
    <path d="M59 37h62l8 20v124q0 13-13 13H64q-13 0-13-13V57Z" fill={'url(#'+id+'jar)'} stroke="#cfc6e6" strokeWidth="2"/>
    <path d="M53 68q38-8 74 0v91q-37 8-74 0Z" fill="#fff" stroke="#e7e1f1"/>
    <path d="M53 68q38-8 74 0v13q-37 7-74 0Z" fill={accent} opacity=".95"/>
    <text x="90" y="101" textAnchor="middle" fill="#2916a3" fontFamily="Arial,sans-serif" fontSize="10" fontWeight="700" letterSpacing=".5">DIOXILIFE</text>
    <path d="M68 109h44" stroke="#d414a8" strokeWidth="2"/>
    <text x="90" y="128" textAnchor="middle" fill="#38314e" fontFamily="Arial,sans-serif" fontSize="8" fontWeight="600">{label.toUpperCase().slice(0,19)}</text>
    <text x="90" y="143" textAnchor="middle" fill="#837b9a" fontFamily="Arial,sans-serif" fontSize="6" letterSpacing="1">BOLIVIA</text>
  </svg>;
}
function toneFor(category) {
  return ({'CDS':'blue','Coloides Minerales':'purple','Kits y Combos':'magenta','Productos Especiales':'purple','Soluciones y Complementos':'blue','Suplementos y Minerales':'magenta'})[category] || 'purple';
}
function catalogSlug(value) {
  return normalizeCatalogText(value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function ProductArt({product, large=false}) {
  const tone=toneFor(product.category);
  return <div className={'shop-product-art tone-'+tone+(large?' large':'')}>
    <div className="shop-art-halo"/>
    {product.image ? <img src={product.image} alt={product.name}/> : <ProductPackArt tone={tone} label={product.name} id={'p'+product.id+(large?'l':'')}/>}
  </div>;
}
function FeaturedProduct({product,onDetail}) {
  const offer=product.originalPrice>product.price;
  return <div className="shop-feature-visual">
    <div className="feature-photo"><img src={product.image} alt={product.name}/></div>
    <button className="feature-caption" onClick={onDetail}>
      <span className="feature-kicker"><Sparkles size={14}/> {offer?'Oferta vigente':'En el catálogo'}</span>
      <span className="feature-name">{product.name}</span>
      <span className="feature-caption-bottom"><strong>{money(product.price)}</strong><span>Ver ficha <ChevronRight size={15}/></span></span>
    </button>
  </div>;
}
function ShoppingGuide({whatsapp,hasAvailableProducts}) {
  const steps=hasAvailableProducts
    ? [[Wine,'Explora','Busca por categoría, marca o precio.'],[ShoppingBag,'Arma tu pedido','Agrega productos disponibles y revisa las cantidades.'],[MessageCircle,'Envía tu solicitud','Regístrala y consulta su confirmación con el negocio.']]
    : [[Wine,'Explora','Revisa categorías, presentaciones y precios.'],[ShoppingBag,'Elige un producto','Abre su ficha para ver detalles y consultar.'],[MessageCircle,'Consulta disponibilidad','Pregunta al equipo antes de realizar tu pedido.']];
  return <section className="shopping-guide" aria-labelledby="guide-title">
    <div className="guide-heading"><span>Compra en Dioxilife Bolivia</span><h2 id="guide-title">Cómo hacer tu pedido</h2></div>
    <div className="guide-steps">
      {steps.map(([StepIcon,title,description],i)=>
        <div className="guide-step" key={title}><div className="guide-icon"><StepIcon size={21}/></div>
          <div><small>0{i+1}</small><h3>{title}</h3><p>{description}</p></div></div>)}
    </div>
    {whatsapp&&<a className="guide-contact" href={'https://wa.me/'+whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Consultar por WhatsApp</a>}
  </section>;
}
const demoCatalog = () => {
  try {
    const saved=localStorage.getItem('moto-bolo-demo-v1');
    const state=withCommerce(saved?JSON.parse(saved):createDemo());
    return state.products.map(p=>({id:p.id,name:p.name,category:p.category,size:p.size,brand:p.brand,description:p.description,price:effectivePrice(p,state.commerce.promotions),originalPrice:p.price,stock:p.stock,image:p.image}));
  } catch { return []; }
};
const demoBanners=()=>{
  try {
    const saved=localStorage.getItem('moto-bolo-demo-v1');
    return publicBanners(withCommerce(saved?JSON.parse(saved):createDemo()).banners);
  } catch {return [];}
};
export default function Storefront() {
  const [products,setProducts]=useState([]), [loading,setLoading]=useState(true), [error,setError]=useState('');
  const [storeContent,setStoreContent]=useState({applications:[],protocols:[],reviews:[],branches:[]});
  const [demoMode,setDemoMode]=useState(false), [whatsapp,setWhatsapp]=useState(''), [category,setCategory]=useState(null), [query,setQuery]=useState('');
  const [cart,setCart]=useState({}), [drawer,setDrawer]=useState(false), [copied,setCopied]=useState(false);
  const [confirmation,setConfirmation]=useState(null), [orderError,setOrderError]=useState(''), [sending,setSending]=useState(false);
  const [favorites,setFavorites]=useState([]), [storageReady,setStorageReady]=useState(false);
  const [filter,setFilter]=useState('all'), [sort,setSort]=useState('name'), [selectedId,setSelectedId]=useState(null);
  const [brand,setBrand]=useState(''), [minPrice,setMinPrice]=useState(''), [maxPrice,setMaxPrice]=useState('');
  const [banners,setBanners]=useState([]), [menuOpen,setMenuOpen]=useState(false);
  const [showAllProducts,setShowAllProducts]=useState(false);
  const requestId=useRef(null), submitting=useRef(false), catalogFiltersInitialized=useRef(false);
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('motobolo-shopping-v1')||'{}');
      if(saved.cart&&typeof saved.cart==='object')setCart(saved.cart);
      if(Array.isArray(saved.favorites))setFavorites(saved.favorites);
    } catch {}
    const id=Number(new URL(window.location.href).searchParams.get('producto'));
    if(id>0)setSelectedId(id);
    setShowAllProducts(new URL(window.location.href).searchParams.get('ver')==='todos');
    setStorageReady(true);
  },[]);
  useEffect(()=>{
    if(storageReady)try{localStorage.setItem('motobolo-shopping-v1',JSON.stringify({cart,favorites}));}catch{}
  },[storageReady,cart,favorites]);
  useEffect(()=>{
    if(!products.length||catalogFiltersInitialized.current)return;
    catalogFiltersInitialized.current=true;
    const params=new URL(window.location.href).searchParams;
    const categoryParam=params.get('categoria');
    if(categoryParam){
      const matchingCategory=catalogCategories(products).find(item=>catalogSlug(item)===categoryParam);
      setCategory(matchingCategory||null);
    }
    if(params.get('promo')==='1')setFilter('offers');
  },[products]);
  useEffect(()=>{
    let demo=false,active=true,running=false,loaded=false;
    async function refresh(){
      if(running||submitting.current)return;
      running=true;
      try{
        if(loaded&&demo){setProducts(demoCatalog());setBanners(demoBanners());return;}
        const r=await fetch('/api/catalog',{cache:'no-store'}), result=await r.json();
        if(!r.ok||result.error)throw Error(result.error||'No se pudo cargar el catálogo.');
        if(!active)return;
        demo=result.mode==='demo';loaded=true;
        setDemoMode(demo);setProducts(demo?demoCatalog():result.products);
        setBanners(demo?demoBanners():result.banners||[]);setWhatsapp(result.whatsapp||'');setError('');
        if(!demo)fetch('/api/store/content',{cache:'no-store'}).then(async response=>{
          if(!response.ok)return null;
          return response.json();
        }).then(data=>{if(active&&data&&!data.error)setStoreContent(data);}).catch(()=>{});
      }catch(e){if(active&&!loaded)setError(e.message||'No se pudo cargar el catálogo.');}
      finally{running=false;if(active)setLoading(false);}
    }
    const visible=()=>{if(!document.hidden)refresh();};
    refresh();
    const timer=setInterval(visible,30000);
    window.addEventListener('storage',refresh);window.addEventListener('focus',visible);
    document.addEventListener('visibilitychange',visible);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('storage',refresh);
      window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
  },[]);
  const categories=catalogCategories(products);
  const normalize=normalizeCatalogText;
  const brands=Array.from(new Set(products.map(p=>p.brand?.trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'es'));
  const visible=products.filter(p=>(!category||normalize(p.category)===normalize(category))
    && (filter!=='offers'||p.originalPrice>p.price) && (filter!=='saved'||favorites.includes(p.id))
    && (filter!=='stock'||p.stock>0)
    && (!brand||p.brand===brand) && (minPrice===''||p.price>=Number(minPrice)) && (maxPrice===''||p.price<=Number(maxPrice))
    && normalize([p.name,p.category,p.brand,p.size].join(' ')).includes(normalize(query)))
    .sort((a,b)=>sort==='priceLow'?a.price-b.price:sort==='priceHigh'?b.price-a.price:sort==='new'?b.id-a.id:a.name.localeCompare(b.name,'es'));
  const displayedProducts=showAllProducts?visible:visible.slice(0,8);
  const quickFilters=[...(products.some(p=>p.originalPrice>p.price)?[['offers','Ofertas']]:[]),...(products.some(p=>p.stock>0)?[['stock','Disponibles']]:[]),...(favorites.length?[['saved','Favoritos']]:[])];
  const selected=products.find(p=>p.id===selectedId);
  function detail(id) {
    setSelectedId(id);
    const url=new URL(window.location.href);url.searchParams.set('producto',String(id));window.history.replaceState(null,'',url);
  }
  function closeDetail() {
    setSelectedId(null);
    const url=new URL(window.location.href);url.searchParams.delete('producto');window.history.replaceState(null,'',url);
  }
  function toggleFavorite(id) {setFavorites(xs=>xs.includes(id)?xs.filter(x=>x!==id):[...xs,id]);}
  function syncCatalogUrl({category:nextCategory,filter:nextFilter}={}) {
    const url=new URL(window.location.href);
    if(nextCategory!==undefined){
      if(nextCategory)url.searchParams.set('categoria',catalogSlug(nextCategory));
      else url.searchParams.delete('categoria');
    }
    if(nextFilter!==undefined){
      if(nextFilter==='offers')url.searchParams.set('promo','1');
      else url.searchParams.delete('promo');
    }
    window.history.replaceState(null,'',url);
  }
  function navigateBanner(b) {
    if(b?.buttonType==='WHATSAPP'&&whatsapp) {
      const message=b.whatsappMessage||b.title||'Hola, quisiera información sobre Dioxilife.';
      window.open('https://wa.me/'+whatsapp+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
      return;
    }
    if(b?.link) {
      if(/^https?:\/\//i.test(b.link))window.open(b.link,'_blank','noopener,noreferrer');
      else window.location.assign(b.link);
      return;
    }
    const nextCategory=b.target==='category'?b.category:null, nextFilter=b.target==='offers'?'offers':'all';
    setCategory(nextCategory);setFilter(nextFilter);syncCatalogUrl({category:nextCategory,filter:nextFilter});
    setQuery('');setBrand('');setMinPrice('');setMaxPrice('');
    document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});
  }
  function resetFilters() {
    setCategory(null);setFilter('all');setQuery('');setBrand('');setMinPrice('');setMaxPrice('');
    syncCatalogUrl({category:null,filter:'all'});
  }
  const hasFilters=Boolean(category||filter!=='all'||query.trim()||brand||minPrice!==''||maxPrice!=='');
  const featured=[...products].filter(p=>p.stock>0&&p.image)
    .sort((a,b)=>Number(b.originalPrice>b.price)-Number(a.originalPrice>a.price)||b.id-a.id)[0];
  const items=Object.entries(cart).map(([id,qty])=>({p:products.find(p=>p.id===Number(id)),qty})).filter(i=>i.p&&i.qty>0);
  const missingItems=Object.entries(cart).filter(([id,qty])=>qty>0&&!products.some(p=>p.id===Number(id)));
  const count=items.reduce((n,i)=>n+i.qty,0), total=items.reduce((n,i)=>n+i.qty*i.p.price,0);
  function change(p,delta) {
    if(delta>0&&p.stock>(cart[p.id]||0))toast.success('Producto agregado al pedido',{id:'cart:'+p.id,description:p.name});
    if(delta>0){setConfirmation(null);setOrderError('');}
    requestId.current=null;
    setCart(c=>({...c,[p.id]:Math.max(0,Math.min(p.stock,(c[p.id]||0)+delta))}));
  }
  const order='Hola Dioxilife Bolivia, quisiera consultar este pedido:\n'+items.map(({p,qty})=>qty+' × '+p.name+' ('+p.size+') — '+money(p.price*qty)).join('\n')+'\nTotal estimado: '+money(total);
  const available=!missingItems.length&&items.every(({p,qty})=>qty<=p.stock);
  async function submitOrder() {
    if(submitting.current||!available||!items.length)return;
    submitting.current=true;setSending(true);setOrderError('');
    requestId.current ||= crypto.randomUUID();
    const action={type:'order',requestId:requestId.current,customer:'Cliente web',phone:'',adult:true,
      items:items.map(({p,qty})=>({productId:p.id,qty}))};
    try {
      let id,receiptText=order;
      if(demoMode) {
        const saved=localStorage.getItem('moto-bolo-demo-v1');
        const next=applyCommerceAction(saved?JSON.parse(saved):createDemo(),action);
        localStorage.setItem('moto-bolo-demo-v1',JSON.stringify(next));
        id=next.business.orders[0].id;
      } else {
        const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});
        const j=await r.json();if(!r.ok||!j.orderId)throw Error(j.error||'No se pudo registrar el pedido.');
        id=j.orderId;
        receiptText='Hola Dioxilife Bolivia, quisiera consultar este pedido:\n'+j.items.map(i=>i.qty+' × '+i.name+' — '+money(i.price*i.qty)).join('\n')+'\nTotal: '+money(j.total);
      }
      setConfirmation({id,text:'Pedido #'+id+'\n'+receiptText});setCart({});setCopied(false);requestId.current=null;
      toast.success('Solicitud registrada');
    } catch(e){setOrderError(e.message||'No se pudo registrar el pedido.');}
    finally{submitting.current=false;setSending(false);}
  }
  async function copyOrder() {
    try {await navigator.clipboard.writeText(confirmation.text);setCopied(true);} catch {setCopied(false);}
  }
  return <div className="shop">
    {demoMode&&<div className="shop-demo-note">Catálogo de demostración</div>}
    <header className="shop-header"><div className="shop-container shop-header-inner">
      <a className="shop-brand shop-brand-logo" href="/" aria-label="DioxiLife Bolivia, inicio"><img src="/dioxilife-logo.webp" alt="DioxiLife Bolivia" width="120" height="105" fetchPriority="high"/></a>
      <form className="shop-header-search" role="search" onSubmit={e=>{e.preventDefault();setCategory(null);setFilter('all');syncCatalogUrl({category:null,filter:'all'});setBrand('');setMinPrice('');setMaxPrice('');document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}}>
        <SIcon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="¿Qué estás buscando?" aria-label="Buscar productos"/>
        <button type="submit" aria-label="Buscar en catálogo"><SIcon name="arrow" size={18}/></button>
      </form>
      <nav className="shop-nav" aria-label="Navegación principal">
        <a href="/mi-cuenta">Mi cuenta</a><a href="#inicio">Inicio</a><a href="#catalogo">Productos</a>
        <a href="/aplicaciones-cds">Aplicaciones CDS</a><a href="/protocolos">Protocolos</a>
        <a href="/sucursales">Sucursales</a>
      </nav>
      {whatsapp&&<a className="shop-distributor-link" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quiero información para ser distribuidor de Dioxilife Bolivia.')} target="_blank" rel="noreferrer">Ser distribuidor</a>}
      <button className="shop-cart-button" onClick={()=>setDrawer(true)}><SIcon name="bag"/><span>Mi pedido</span><b>{count}</b></button>
      <button className="shop-menu-toggle" aria-label={menuOpen?'Cerrar menú':'Abrir menú'} aria-expanded={menuOpen} onClick={()=>setMenuOpen(value=>!value)}><SIcon name={menuOpen?'close':'menu'}/></button>
    </div></header>
    <nav className={'shop-mobile-menu'+(menuOpen?' is-open':'')} aria-label="Menú de tienda" aria-hidden={!menuOpen}>
      <a href="#inicio" onClick={()=>setMenuOpen(false)}>Inicio</a><a href="#catalogo" onClick={()=>setMenuOpen(false)}>Productos</a>
      <a href="/aplicaciones-cds" onClick={()=>setMenuOpen(false)}>Aplicaciones CDS</a><a href="/protocolos" onClick={()=>setMenuOpen(false)}>Protocolos</a>
      <a href="/sucursales" onClick={()=>setMenuOpen(false)}>Sucursales</a>
      {whatsapp&&<a className="mobile-distributor" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quiero información para ser distribuidor de Dioxilife Bolivia.')} target="_blank" rel="noreferrer" onClick={()=>setMenuOpen(false)}>Ser distribuidor</a>}
    </nav>
    <main className="shop-container shop-main">
      <StoreBanner banners={banners} onNavigate={navigateBanner}>
      <section className="shop-hero">
        <div className="shop-hero-copy"><div className="shop-eyebrow"><i/> DIOXILIFE BOLIVIA</div>
          <h1>Productos para tu <em>bienestar.</em></h1>
          <p>Explora el catálogo Dioxilife, conoce sus presentaciones y arma tu solicitud fácilmente.</p>
          <a className="shop-hero-cta" href="#catalogo">Explorar productos <SIcon name="arrow" size={19}/></a>
        </div><div className="shop-hero-illustration">
          {featured?<FeaturedProduct product={featured} onDetail={()=>detail(featured.id)}/>:<div className="shop-hero-logo-panel"><img src="/dioxilife-logo.webp" alt="Dioxilife Bolivia"/><span>CATÁLOGO · BOLIVIA</span></div>}
        </div>
      </section>
      </StoreBanner>
      {!loading&&!error&&products.length>0&&<nav className="shop-discovery" aria-label="Filtrar catálogo">
        <div className="discovery-categories"><span className="category-nav-label">Categorías</span>
        {[null,...categories].map(c=><button key={c===null?'all-categories':'category:'+c} className={(c===null?category===null:normalize(category)===normalize(c))?'selected':''}
          onClick={()=>{setCategory(c);syncCatalogUrl({category:c});document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}} aria-pressed={c===null?category===null:normalize(category)===normalize(c)}>
          {c||'Todas'}</button>)}
        </div>
        {quickFilters.length>0&&<><span className="discovery-divider" aria-hidden="true"/>
        <div className="discovery-filters" aria-label="Filtros rápidos">
        {quickFilters.map(([id,label])=>
          <button key={id} className={filter===id?'selected':''} aria-pressed={filter===id} onClick={()=>{const nextFilter=filter===id?'all':id;setFilter(nextFilter);syncCatalogUrl({filter:nextFilter==='offers'?'offers':'all'});document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}}>{label}</button>)}
        </div></>}
      </nav>}
      <section className="shop-catalog" id="catalogo">
        <div className="shop-catalog-head"><div><div className="catalog-eyebrow"><Tags size={15}/> Dioxilife Bolivia</div><h2>Catálogo de productos</h2></div>
          <label className="catalog-sort">Ordenar
            <select value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="name">Nombre</option><option value="priceLow">Menor precio</option>
              <option value="priceHigh">Mayor precio</option><option value="new">Últimos agregados</option>
            </select>
          </label>
        </div>
        <details className="catalog-filters">
          <summary>Marca y rango de precio</summary>
          <div className="catalog-filter-fields">
            <label>Marca<select value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Todas las marcas</option>
              {brands.map(b=><option key={b} value={b}>{b}</option>)}</select></label>
            <label>Desde (Bs)<input type="number" min="0" step=".01" value={minPrice} onChange={e=>setMinPrice(e.target.value)} placeholder="0"/></label>
            <label>Hasta (Bs)<input type="number" min="0" step=".01" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} placeholder="Sin límite"/></label>
          </div>
        </details>
        {!loading&&!error&&<div className="catalog-result-count"><span>{visible.length>displayedProducts.length?`Mostrando ${displayedProducts.length} de ${visible.length} productos`:`${visible.length} ${visible.length===1?'producto':'productos'}`}</span>
          {hasFilters&&visible.length>0&&<button onClick={resetFilters}>Limpiar filtros</button>}</div>}
        {loading?<p className="shop-message">Cargando catálogo…</p>:error?<p className="shop-message">{error}</p>:!visible.length?<div className="catalog-empty"><p>No hay productos con estos filtros.</p><button className="subtle" onClick={resetFilters}>Ver todo el catálogo</button></div>:
          <div className="shop-grid">{displayedProducts.map(p=><article className="shop-card" key={p.id}>
            <div className="shop-card-media"><button className="card-art-button" onClick={()=>detail(p.id)} aria-label={'Ver ficha de '+p.name}><ProductArt product={p}/></button>
              <span className={"shop-availability "+(p.stock?"":"sold-out")}>{p.stock?"Disponible":"Agotado"}</span>
              <button className={'favorite-button '+(favorites.includes(p.id)?'saved':'')} onClick={()=>toggleFavorite(p.id)} aria-pressed={favorites.includes(p.id)} aria-label={'Favorito '+p.name}>♥</button>
              {p.originalPrice>p.price&&<span className="card-discount">−{Math.round((1-p.price/p.originalPrice)*100)}%</span>}
            </div><div className="shop-card-content"><div className="shop-card-meta">{p.category} {p.size&&<><span>·</span> {p.size}</>}</div>
              <h3><button className="card-title-button" onClick={()=>detail(p.id)}>{p.name}</button></h3><div className="shop-card-bottom"><div className="shop-price"><small>{p.originalPrice>p.price?<del>{money(p.originalPrice)}</del>:'Precio'}</small><strong>{money(p.price)}</strong></div>
                {p.stock>0?<button disabled={(cart[p.id]||0)>=p.stock} onClick={()=>change(p,1)} aria-label={'Agregar '+p.name}><SIcon name="plus" size={17}/> {(cart[p.id]||0)>=p.stock?'Máximo':'Agregar'}</button>:
                  whatsapp?<a className="shop-card-contact" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quisiera consultar disponibilidad de '+p.name+'.')} target="_blank" rel="noreferrer">Consultar disponibilidad</a>:
                    <button className="shop-card-details" onClick={()=>detail(p.id)}>Ver detalles</button>}</div>
            </div></article>)}</div>}
        {!loading&&!error&&visible.length>8&&<button className="shop-view-all" onClick={()=>{const next=!showAllProducts;setShowAllProducts(next);const url=new URL(window.location.href);next?url.searchParams.set('ver','todos'):url.searchParams.delete('ver');window.history.replaceState(null,'',url);document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}}>{showAllProducts?'Ver menos':'Ver todos los productos'} <ChevronRight size={16}/></button>}
      </section>
      {storeContent.applications.length>0&&<section className="shop-editorial-section" id="aplicaciones">
        <div className="shop-editorial-heading"><div><span>Conoce más</span><h2>Aplicaciones CDS</h2><p>Consulta las aplicaciones y relaciones registradas.</p></div><a className="shop-editorial-more" href="/aplicaciones-cds">Ver todas</a></div>
        <div className="shop-editorial-grid">{storeContent.applications.map(item=><article className="shop-editorial-card" key={item.id}>
          {item.image&&<img src={item.image} alt="" loading="lazy"/>}<div><h3>{item.nombre}</h3>
            {item.protocols?.length>0&&<div className="shop-content-tags">{item.protocols.map(protocol=><span key={protocol.id}>{protocol.title}</span>)}</div>}</div>
        </article>)}</div>
      </section>}
      {storeContent.protocols.length>0&&<section className="shop-editorial-section" id="protocolos">
        <div className="shop-editorial-heading"><div><span>Información de uso</span><h2>Protocolos</h2><p>Consulta los protocolos disponibles en el catálogo Dioxilife.</p></div><a className="shop-editorial-more" href="/protocolos">Ver todos</a></div>
        <div className="shop-editorial-grid">{storeContent.protocols.map(item=><article className="shop-editorial-card shop-protocol-card" key={item.id}>
          {item.image&&<img src={item.image} alt="" loading="lazy"/>}<div><h3>{item.titulo}</h3>
            {item.products?.length>0?<div className="shop-related-products">{item.products.map(product=><button key={product.id} onClick={()=>detail(product.id)}>{product.name}</button>)}</div>:
              <a className="shop-protocol-contact" href={'/protocolos?protocolo='+encodeURIComponent(item.id)}>Ver protocolo <ChevronRight size={15}/></a>}
          </div>
        </article>)}</div>
      </section>}
      {whatsapp&&<section className="shop-distributor-callout" aria-labelledby="distributor-title">
        <div className="shop-distributor-icon"><Users size={24}/></div>
        <div className="shop-distributor-copy"><span>Red Dioxilife</span><h2 id="distributor-title">¿Quieres ser distribuidor?</h2>
          <p>Conoce cómo formar parte de la red Dioxilife Bolivia.</p></div>
        <a href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hola, quiero información para ser distribuidor de Dioxilife Bolivia.\n\nNombre:\nCiudad:\n¿Quién me recomendó Dioxilife?:')} target="_blank" rel="noreferrer">Quiero ser distribuidor <ChevronRight size={17}/></a>
      </section>}
      {!loading&&<section className="shop-editorial-section" id="resenas">
        <div className="shop-editorial-heading"><div><span>Comunidad Dioxilife</span><h2>Experiencias destacadas</h2><p>Son experiencias personales, no evidencia clínica ni consejo médico.</p></div><a className="shop-editorial-more" href="/resenas">Ver opiniones publicadas</a></div>
        {storeContent.reviews.length>0?<div className="shop-editorial-grid">{storeContent.reviews.map(item=><article className="shop-review-card" key={item.id}>
          {Number(item.rating)>0&&<div className="shop-review-rating" aria-label={`${item.rating} de 5 estrellas`}>{'★'.repeat(Math.min(5,Number(item.rating)))}</div>}
          <p>“{item.comment}”</p><strong>{item.name}</strong>{item.productName&&<small>{item.productName}</small>}{item.applicationName&&<small>{item.applicationName}</small>}{item.timeUsed&&<small>{item.timeUsed}</small>}
        </article>)}</div>:<div className="shop-review-empty"><p>Pronto compartiremos experiencias aprobadas de nuestra comunidad.</p><a href="/resenas">Ver opiniones de productos</a></div>}
      </section>}
      {storeContent.branches.length>0&&<section className="shop-editorial-section shop-branches" id="sucursales">
        <div className="shop-editorial-heading"><div><span>Estamos en Bolivia</span><h2>Sucursales</h2></div><a className="shop-editorial-more" href="/sucursales">Ver sucursales</a></div>
        <div className="shop-branch-list">{storeContent.branches.map(item=><article key={item.id}><b>{item.nombre||item.departamento}</b>{item.nombre&&<span>{item.departamento}</span>}{item.direccion&&<p>{item.direccion}</p>}
          {item.telefono&&<a className="shop-branch-contact" href={'tel:'+item.telefono}>{item.telefono}</a>}{item.maps&&<a className="shop-branch-contact" href={item.maps} target="_blank" rel="noreferrer">Ver ubicación</a>}</article>)}</div>
      </section>}
      {!loading&&!error&&<ShoppingGuide whatsapp={whatsapp} hasAvailableProducts={products.some(product=>product.stock>0)}/>}
      <footer className="shop-footer shop-footer-rich"><div className="footer-brand"><img src="/icon.png" alt="" width="42" height="42"/>
        <div><b>Dioxilife Bolivia</b><small>Productos · Bolivia</small></div></div>
        <div className="footer-links"><a href="#inicio">Inicio</a><a href="#catalogo">Productos</a><a href="/aplicaciones-cds">Aplicaciones</a><a href="/protocolos">Protocolos</a><a href="/resenas">Opiniones</a><a href="/sucursales">Sucursales</a></div>
      </footer>
    </main>
    {selected&&<ProductDetails key={selected.id} product={selected} saved={favorites.includes(selected.id)} whatsapp={whatsapp} onSave={()=>toggleFavorite(selected.id)}
      onAdd={qty=>change(selected,qty)} onClose={closeDetail}><ProductArt product={selected} large/></ProductDetails>}
    {drawer&&<div className="shop-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer(false);}}>
      <aside className="shop-drawer" role="dialog" aria-modal="true" aria-label="Mi pedido">
        <div className="shop-drawer-head"><div><div className="shop-eyebrow dark"><i/> DIOXILIFE</div><h2>Mi pedido</h2></div><button onClick={()=>setDrawer(false)} aria-label="Cerrar pedido"><SIcon name="close"/></button></div>
        {confirmation ? <div className="shop-confirmation"><h3>Solicitud # {confirmation.id} registrada</h3><p>Tu solicitud fue recibida. Puedes compartir el resumen por WhatsApp.</p>{whatsapp&&<a className="shop-send" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(confirmation.text)} target="_blank" rel="noreferrer"><SIcon name="chat"/> Abrir WhatsApp</a>}<button className="subtle" onClick={copyOrder}>{copied?'Copiado':'Copiar resumen'}</button><button className="subtle" onClick={()=>{setConfirmation(null);setDrawer(false);}}>Seguir comprando</button></div> : items.length||missingItems.length ? <>
          <div className="shop-order-items">{items.map(({p,qty})=><div className="shop-order-row" key={p.id}><div><b>{p.name}</b><small>{money(p.price*qty)}</small></div>
            <div className="shop-step"><button onClick={()=>change(p,-1)}>−</button>{qty}<button disabled={qty>=p.stock} onClick={()=>change(p,1)}>+</button></div></div>)}</div>
          {missingItems.map(([id])=><div className="shop-order-row" key={id}><span>Producto ya no disponible</span>
            <button className="subtle" onClick={()=>setCart(c=>{const next={...c};delete next[id];return next;})}>Quitar</button></div>)}
          <div className="shop-order-total"><span>Total estimado</span><b>{money(total)}</b></div>
          {!available&&<p className="shop-message">La disponibilidad cambió. Ajusta las cantidades.</p>}
          {orderError&&<p className="shop-message">{orderError}</p>}
          <button className="shop-send" disabled={!available||sending} onClick={submitOrder}>{sending?'Registrando…':'Registrar solicitud'}</button>
          <p className="shop-order-note">El pedido queda sujeto a confirmación de disponibilidad y precio.</p>
        </>:<div className="shop-empty"><SIcon name="bag" size={38}/><p>Tu pedido está vacío.</p><button onClick={()=>setDrawer(false)}>Seguir explorando</button></div>}
      </aside>
    </div>}
  </div>;
}
