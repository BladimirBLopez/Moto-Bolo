'use client';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Wine, Tags, ShoppingBag, MessageCircle, ChevronRight, Sparkles } from 'lucide-react';
import { HeroIllustration } from './ShopArtwork';
import ProductDetails from './ProductDetails';
import StoreBanner from './StoreBanner';
import { publicBanners } from '../lib/banners';
import { catalogCategories, normalizeCatalogText } from '../lib/catalog';

import { createDemo } from '../lib/demo';
import { applyCommerceAction, withCommerce, effectivePrice } from '../lib/commerce';

const icons = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  bottle: <><path d="M9 2h6v7l3 4v8H6v-8l3-4V2ZM9 6h6M6 15h12"/></>,
  bag: <><path d="M4 8h16l-1 13H5L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  chat: <><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l1.8-5.5A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 11h8M8 14h5"/></>
};
function SIcon({name, size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;
}
const money = n => 'Bs ' + Number(n).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});

function BottleArt({tone='amber', kind='Whisky', label='MOTO BOLO', id='bottle'}) {
  const colors = {
    amber: ['#281306','#a75b12','#eab44b','#63350c'],
    clear: ['#36576b','#a9cad4','#ecf4eb','#688c9c'],
    wine: ['#250d18','#63213a','#a54d61','#351020'],
    green: ['#122b19','#36683b','#93a76c','#203b22'],
    gold: ['#493007','#b7811e','#e9c36b','#6d4710']
  };
  const c=colors[tone] || colors.amber;
  const slender = ['Vino','Cerveza'].includes(kind);
  const shape = slender
    ? 'M65 30h30v68c0 17 8 23 19 35 9 10 14 22 14 40v119q0 14-14 14H46q-14 0-14-14V173c0-18 5-30 14-40 11-12 19-18 19-35Z'
    : 'M61 30h38v55c0 18 7 26 24 37 14 10 21 23 21 42v120q0 18-17 18H33q-17 0-17-18V164c0-19 7-32 21-42 17-11 24-19 24-37Z';
  return <svg viewBox="0 0 160 330" className="shop-bottle" aria-hidden="true">
    <defs>
      <linearGradient id={id+'g'} x1="0" x2="1"><stop stopColor={c[0]}/><stop offset=".09" stopColor={c[1]}/><stop offset=".18" stopColor={c[2]}/><stop offset=".28" stopColor={c[1]}/><stop offset=".57" stopColor={c[3]}/><stop offset=".82" stopColor={c[1]}/><stop offset=".94" stopColor={c[2]}/><stop offset="1" stopColor={c[0]}/></linearGradient>
      <linearGradient id={id+'cap'} x1="0" x2="1"><stop stopColor="#302619"/><stop offset=".28" stopColor="#b99a57"/><stop offset=".55" stopColor="#72542c"/><stop offset=".85" stopColor="#aa8642"/><stop offset="1" stopColor="#332512"/></linearGradient>
    </defs>
    <ellipse cx="80" cy="311" rx="67" ry="10" fill="#151009" opacity=".28"/>
    <path d={shape} fill={'url(#'+id+'g)'} stroke={c[0]} strokeWidth="2"/>
    <path d="M69 40v54c0 22-13 31-24 43-8 9-12 20-12 36v104" fill="none" stroke="#fff" strokeOpacity=".24" strokeWidth="4"/>
    <path d="M90 42v51c0 22 13 32 24 44" fill="none" stroke="#fff" strokeOpacity=".15" strokeWidth="3"/>
    <rect x="58" y="18" width="44" height="26" rx="4" fill={'url(#'+id+'cap)'}/>
    {[23,28,33,38].map(y=><path key={y} d={'M61 '+y+'h38'} stroke="#e8cd89" strokeOpacity=".35"/>)}
    <path d="M32 177q48-7 96 0v77q-48 7-96 0Z" fill="#e5d6b2" stroke="#92723a" strokeWidth="1.5"/>
    <path d="M38 183q42-5 84 0v65q-42 5-84 0Z" fill="none" stroke="#967742" strokeWidth="1"/>
    <path d="m80 185 5 6-5 6-5-6Z" fill="#977335"/>
    <text x="80" y="214" textAnchor="middle" fill="#403321" fontFamily="Georgia,serif" fontWeight="bold" fontSize={label.length>15?7:10}>{label.toUpperCase().slice(0,23)}</text>
    <path d="M53 221h54M63 238h34" stroke="#967742"/>
    <text x="80" y="233" textAnchor="middle" fill="#715b36" fontFamily="Arial,sans-serif" fontSize="6" letterSpacing="1.4">{kind.toUpperCase()}</text>
    <path d="M34 289q46 6 92 0" fill="none" stroke="#e4b964" strokeOpacity=".5" strokeWidth="2"/>
  </svg>;
}
function toneFor(category) {
  return ({Whisky:'amber',Vodka:'clear',Vino:'wine',Cerveza:'green',Ron:'gold',Licor:'green',Tequila:'gold'})[category] || 'amber';
}
function ProductArt({product, large=false}) {
  const tone=toneFor(product.category);
  return <div className={'shop-product-art tone-'+tone+(large?' large':'')}>
    <div className="shop-art-halo"/>
    {product.image ? <img src={product.image} alt={product.name}/> : <BottleArt tone={tone} kind={product.category} label={product.name} id={'p'+product.id+(large?'l':'')}/>}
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
function ShoppingGuide({whatsapp}) {
  return <section className="shopping-guide" aria-labelledby="guide-title">
    <div className="guide-heading"><span>Compra en Moto Bolo</span><h2 id="guide-title">Cómo hacer tu pedido</h2></div>
    <div className="guide-steps">
      {[[Wine,'Explora','Busca por categoría, marca o precio.'],[ShoppingBag,'Arma tu pedido','Agrega productos y revisa las cantidades.'],
        [MessageCircle,'Envía tu solicitud','Regístrala y consulta su confirmación con el negocio.']].map(([StepIcon,title,description],i)=>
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
  const [demoMode,setDemoMode]=useState(false), [whatsapp,setWhatsapp]=useState(''), [category,setCategory]=useState(null), [query,setQuery]=useState('');
  const [cart,setCart]=useState({}), [drawer,setDrawer]=useState(false), [adult,setAdult]=useState(false), [copied,setCopied]=useState(false);
  const [confirmation,setConfirmation]=useState(null), [orderError,setOrderError]=useState(''), [sending,setSending]=useState(false);
  const [favorites,setFavorites]=useState([]), [storageReady,setStorageReady]=useState(false);
  const [filter,setFilter]=useState('all'), [sort,setSort]=useState('name'), [selectedId,setSelectedId]=useState(null);
  const [brand,setBrand]=useState(''), [minPrice,setMinPrice]=useState(''), [maxPrice,setMaxPrice]=useState('');
  const [banners,setBanners]=useState([]);
  const requestId=useRef(null), submitting=useRef(false);
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('motobolo-shopping-v1')||'{}');
      if(saved.cart&&typeof saved.cart==='object')setCart(saved.cart);
      if(Array.isArray(saved.favorites))setFavorites(saved.favorites);
    } catch {}
    const id=Number(new URL(window.location.href).searchParams.get('producto'));
    if(id>0)setSelectedId(id);
    setStorageReady(true);
  },[]);
  useEffect(()=>{
    if(storageReady)try{localStorage.setItem('motobolo-shopping-v1',JSON.stringify({cart,favorites}));}catch{}
  },[storageReady,cart,favorites]);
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
  function navigateBanner(b) {
    setCategory(b.target==='category'?b.category:null);setFilter(b.target==='offers'?'offers':'all');
    setQuery('');setBrand('');setMinPrice('');setMaxPrice('');
    document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});
  }
  function resetFilters() {
    setCategory(null);setFilter('all');setQuery('');setBrand('');setMinPrice('');setMaxPrice('');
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
  const order='Hola Moto Bolo, quisiera consultar este pedido:\n'+items.map(({p,qty})=>qty+' × '+p.name+' ('+p.size+') — '+money(p.price*qty)).join('\n')+'\nTotal estimado: '+money(total);
  const available=!missingItems.length&&items.every(({p,qty})=>qty<=p.stock);
  async function submitOrder() {
    if(submitting.current||!adult||!available||!items.length)return;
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
        receiptText='Hola Moto Bolo, quisiera consultar este pedido:\n'+j.items.map(i=>i.qty+' × '+i.name+' — '+money(i.price*i.qty)).join('\n')+'\nTotal: '+money(j.total);
      }
      setConfirmation({id,text:'Pedido #'+id+'\n'+receiptText});setCart({});setAdult(false);setCopied(false);requestId.current=null;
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
      <a className="shop-brand" href="/"><span className="shop-brand-mark"><img src="/motobolo-logo.webp" alt="" width="58" height="58"/></span><span><b>MotoBolo</b><small>LICORERÍA</small></span></a>
      <form className="shop-header-search" role="search" onSubmit={e=>{e.preventDefault();setCategory(null);setFilter('all');setBrand('');setMinPrice('');setMaxPrice('');document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}}>
        <SIcon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="¿Qué estás buscando?" aria-label="Buscar bebidas"/>
        <button type="submit" aria-label="Buscar en catálogo"><SIcon name="arrow" size={18}/></button>
      </form>
      <button className="shop-cart-button" onClick={()=>setDrawer(true)}><SIcon name="bag"/><span>Mi pedido</span><b>{count}</b></button>
    </div></header>
    <main className="shop-container shop-main">
      {!loading&&!error&&products.length>0&&<nav className="shop-discovery" aria-label="Filtrar catálogo">
        <div className="discovery-categories"><span className="category-nav-label">Categorías</span>
        {[null,...categories].map(c=><button key={c===null?'all-categories':'category:'+c} className={(c===null?category===null:normalize(category)===normalize(c))?'selected':''}
          onClick={()=>{setCategory(c);document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}} aria-pressed={c===null?category===null:normalize(category)===normalize(c)}>
          {c||'Todas'}</button>)}
        </div>
        <span className="discovery-divider" aria-hidden="true"/>
        <div className="discovery-filters" aria-label="Filtros rápidos">
        {[['offers','Ofertas'],['stock','Disponibles'],['saved','Favoritos']].map(([id,label])=>
          <button key={id} className={filter===id?'selected':''} aria-pressed={filter===id} onClick={()=>{setFilter(filter===id?'all':id);document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}}>{label}</button>)}
        </div>
      </nav>}
      <StoreBanner banners={banners} onNavigate={navigateBanner}>
      <section className="shop-hero">
        <div className="shop-hero-copy"><div className="shop-eyebrow"><i/> CATÁLOGO ONLINE</div>
          <h1>Una selección para cada <em>ocasión.</em></h1>
          <p>Explora el catálogo, consulta precios y arma tu solicitud desde cualquier dispositivo.</p>
          <a className="shop-hero-cta" href="#catalogo">Ver catálogo <SIcon name="arrow" size={19}/></a>
        </div><div className="shop-hero-illustration">
          {featured?<FeaturedProduct product={featured} onDetail={()=>detail(featured.id)}/>:<><HeroIllustration/><span>SELECCIÓN MOTOBOLO</span></>}
        </div>
      </section>
      </StoreBanner>
      <section className="shop-catalog" id="catalogo">
        <div className="shop-catalog-head"><div><div className="catalog-eyebrow"><Tags size={15}/> Catálogo</div><h2>Catálogo de bebidas</h2></div>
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
        {!loading&&!error&&<div className="catalog-result-count"><span>{visible.length} {visible.length===1?'producto':'productos'}</span>
          {hasFilters&&visible.length>0&&<button onClick={resetFilters}>Limpiar filtros</button>}</div>}
        {loading?<p className="shop-message">Cargando catálogo…</p>:error?<p className="shop-message">{error}</p>:!visible.length?<div className="catalog-empty"><p>No hay productos con estos filtros.</p><button className="subtle" onClick={resetFilters}>Ver todo el catálogo</button></div>:
          <div className="shop-grid">{visible.map(p=><article className="shop-card" key={p.id}>
            <div className="shop-card-media"><button className="card-art-button" onClick={()=>detail(p.id)} aria-label={'Ver ficha de '+p.name}><ProductArt product={p}/></button>
              <span className={"shop-availability "+(p.stock?"":"sold-out")}>{p.stock?"Disponible":"Agotado"}</span>
              <button className={'favorite-button '+(favorites.includes(p.id)?'saved':'')} onClick={()=>toggleFavorite(p.id)} aria-pressed={favorites.includes(p.id)} aria-label={'Favorito '+p.name}>♥</button>
              {p.originalPrice>p.price&&<span className="card-discount">−{Math.round((1-p.price/p.originalPrice)*100)}%</span>}
            </div><div className="shop-card-content"><div className="shop-card-meta">{p.category} <span>·</span> {p.size}</div>
              <h3><button className="card-title-button" onClick={()=>detail(p.id)}>{p.name}</button></h3><div className="shop-card-bottom"><div className="shop-price"><small>{p.originalPrice>p.price?<del>{money(p.originalPrice)}</del>:'Precio'}</small><strong>{money(p.price)}</strong></div>
                {p.stock>0&&<button disabled={(cart[p.id]||0)>=p.stock} onClick={()=>change(p,1)} aria-label={'Agregar '+p.name}><SIcon name="plus" size={17}/> {(cart[p.id]||0)>=p.stock?'Máximo':'Agregar'}</button>}</div>
            </div></article>)}</div>}
      </section>
      {!loading&&!error&&<ShoppingGuide whatsapp={whatsapp}/>}
      <footer className="shop-footer shop-footer-rich"><div className="footer-brand"><img src="/motobolo-logo.webp" alt="" width="42" height="42"/>
        <div><b>Moto Bolo</b><small>Licorería · Venta responsable +18</small></div></div>
        <div className="footer-links"><a href="#inicio">Inicio</a><a href="#catalogo">Catálogo</a><Link href="/admin">Administración</Link></div>
      </footer>
    </main>
    {selected&&<ProductDetails key={selected.id} product={selected} saved={favorites.includes(selected.id)} onSave={()=>toggleFavorite(selected.id)}
      onAdd={qty=>change(selected,qty)} onClose={closeDetail}><ProductArt product={selected} large/></ProductDetails>}
    <nav className="shop-mobile-dock" aria-label="Navegación de tienda">
      <a href="#inicio"><SIcon name="grid"/><span>Inicio</span></a>
      <a href="#catalogo"><SIcon name="search"/><span>Catálogo</span></a>
      <button onClick={()=>setDrawer(true)}><SIcon name="bag"/><span>Pedido {count? '· '+count:''}</span></button>
    </nav>
    {drawer&&<div className="shop-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer(false);}}>
      <aside className="shop-drawer" role="dialog" aria-modal="true" aria-label="Mi pedido">
        <div className="shop-drawer-head"><div><div className="shop-eyebrow dark"><i/> MOTO BOLO</div><h2>Mi pedido</h2></div><button onClick={()=>setDrawer(false)} aria-label="Cerrar pedido"><SIcon name="close"/></button></div>
        {confirmation ? <div className="shop-confirmation"><h3>Solicitud # {confirmation.id} registrada</h3><p>El negocio puede consultar tu pedido en administración.</p>{whatsapp&&<a className="shop-send" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(confirmation.text)} target="_blank" rel="noreferrer"><SIcon name="chat"/> Abrir WhatsApp</a>}<button className="subtle" onClick={copyOrder}>{copied?'Copiado':'Copiar resumen'}</button><button className="subtle" onClick={()=>{setConfirmation(null);setDrawer(false);}}>Seguir comprando</button></div> : items.length||missingItems.length ? <>
          <div className="shop-order-items">{items.map(({p,qty})=><div className="shop-order-row" key={p.id}><div><b>{p.name}</b><small>{money(p.price*qty)}</small></div>
            <div className="shop-step"><button onClick={()=>change(p,-1)}>−</button>{qty}<button disabled={qty>=p.stock} onClick={()=>change(p,1)}>+</button></div></div>)}</div>
          {missingItems.map(([id])=><div className="shop-order-row" key={id}><span>Producto ya no disponible</span>
            <button className="subtle" onClick={()=>setCart(c=>{const next={...c};delete next[id];return next;})}>Quitar</button></div>)}
          <div className="shop-order-total"><span>Total estimado</span><b>{money(total)}</b></div>
          <label className="shop-adult"><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)}/> Confirmo que tengo 18 años o más.</label>
          {!available&&<p className="shop-message">La disponibilidad cambió. Ajusta las cantidades.</p>}
          {orderError&&<p className="shop-message">{orderError}</p>}
          <button className="shop-send" disabled={!adult||!available||sending} onClick={submitOrder}>{sending?'Registrando…':'Registrar solicitud'}</button>
          <p className="shop-order-note">El pedido queda sujeto a confirmación de disponibilidad y precio.</p>
        </>:<div className="shop-empty"><SIcon name="bag" size={38}/><p>Tu pedido está vacío.</p><button onClick={()=>setDrawer(false)}>Seguir explorando</button></div>}
      </aside>
    </div>}
  </div>;
}
