'use client';
import { useEffect, useState } from 'react';
import { Icon } from '../lib/icons';
export default function StoreBanner({banners=[],onNavigate,children}) {
  const [index,setIndex]=useState(0), [paused,setPaused]=useState(false), [interacting,setInteracting]=useState(false);
  const current=banners[index%banners.length];
  useEffect(()=>{
    if(banners.length<2||paused||interacting||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=setInterval(()=>setIndex(i=>(i+1)%banners.length),6500);
    return ()=>clearInterval(timer);
  },[banners.length,paused,interacting]);
  if(!current)return <div id="inicio">{children}</div>;
  return <section className="store-banner" id="inicio" aria-label="Promociones destacadas" onMouseEnter={()=>setInteracting(true)}
    onMouseLeave={()=>setInteracting(false)} onFocusCapture={()=>setInteracting(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setInteracting(false);}}>
    <picture key={current.id}>{current.mobileImage&&<source media="(max-width: 700px)" srcSet={current.mobileImage}/>}
      <img src={current.image} alt={current.title||current.name}/></picture>
    {(current.title||current.subtitle||current.buttonLabel)&&<div className="store-banner-copy">
      {current.title&&<h1>{current.title}</h1>}{current.subtitle&&<p>{current.subtitle}</p>}
      <button className="shop-hero-cta" onClick={()=>onNavigate(current)}>{current.buttonLabel||'Ver catálogo'} <Icon name="arrow" size={18}/></button>
    </div>}
    {!current.title&&!current.subtitle&&!current.buttonLabel&&<button className="banner-image-link" onClick={()=>onNavigate(current)} aria-label={'Ver '+current.name}/>}
    {banners.length>1&&<>
      <button className="banner-prev" onClick={()=>setIndex(i=>(i-1+banners.length)%banners.length)} aria-label="Banner anterior"><Icon name="arrowLeft" size={19}/></button>
      <button className="banner-next" onClick={()=>setIndex(i=>(i+1)%banners.length)} aria-label="Banner siguiente"><Icon name="arrow" size={19}/></button>
      <div className="store-banner-controls">
      {banners.map((b,i)=><button key={b.id} className={'banner-dot '+(i===index%banners.length?'active':'')} aria-label={'Banner '+(i+1)} aria-current={i===index%banners.length?'true':undefined} onClick={()=>setIndex(i)}/>)}
      <button onClick={()=>setPaused(p=>!p)} aria-label={paused?'Reanudar carrusel':'Pausar carrusel'}><Icon name={paused?'play':'pause'} size={15}/></button>
    </div></>}
  </section>;
}
