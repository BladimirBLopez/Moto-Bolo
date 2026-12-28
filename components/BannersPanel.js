'use client';
import { useState } from 'react';
import { businessDate } from '../lib/commerce';
import { catalogCategories, normalizeCatalogText } from '../lib/catalog';
function BannerImage({label,value,onChange,onUploading}) {
  const [error,setError]=useState('');
  async function upload(file) {
    if(!file)return;
    setError('');onUploading(true);
    try {
      const form=new FormData();form.append('file',file);form.append('kind','banner');
      const r=await fetch('/api/images',{method:'POST',body:form});const j=await r.json();
      if(!r.ok||!j.url)throw Error(j.error||'No se pudo subir la imagen.');
      onChange(j.url);
    } catch(e){setError(e.message);} finally{onUploading(false);}
  }
  return <div className="banner-image-field"><label>{label}<input name={label} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target.files[0])}/></label>
    {value&&<div className="banner-preview"><img src={value} alt="Vista previa"/></div>}
    {error&&<p className="error">{error}</p>}</div>;
}
function PaymentQrConfig({value,act,busy}) {
  const [image,setImage]=useState(value||''), [error,setError]=useState(''), [uploading,setUploading]=useState(false);
  async function upload(file) {
    if(!file)return;
    setError('');setUploading(true);
    try {
      const form=new FormData();form.append('file',file);form.append('kind','payment-qr');
      const r=await fetch('/api/images',{method:'POST',body:form});const j=await r.json();
      if(!r.ok||!j.url)throw Error(j.error||'No se pudo subir el QR.');
      setImage(j.url);
    } catch(e){setError(e.message);} finally{setUploading(false);}
  }
  async function submit(e) {
    e.preventDefault();
    if(!image){setError('Selecciona una imagen del QR antes de guardar.');return;}
    await act({type:'paymentQrSave',paymentQr:image},'QR de cobro guardado.');
  }
  return <section className="card payment-qr-settings" data-form-scope><div className="card-head"><div><h3>QR de cobro</h3><p className="business-empty">Configura el QR que verá la cajera al elegir este método de pago.</p></div></div>
    <form onSubmit={submit}><input type="hidden" name="paymentQr" value={image}/>
      {image&&<div className="payment-qr-preview"><img src={image} alt="Vista previa del QR de cobro"/><button type="button" className="subtle" data-mark-dirty onClick={()=>setImage('')}>Quitar QR</button></div>}
      <label>Imagen del QR<input name="paymentQrFile" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target.files[0])}/></label>
      <p className="business-empty">Usa una imagen nítida, preferiblemente cuadrada, en PNG o JPG de hasta 4 MB.</p>
      {error&&<p className="error">{error}</p>}
      <button className="primary" disabled={busy||uploading||!image}>{uploading?'Subiendo…':'Guardar QR'}</button>
    </form>
  </section>;
}
function BannerForm({initial,categories,act,busy,onDone}) {
  const [image,setImage]=useState(initial.image||''), [mobileImage,setMobileImage]=useState(initial.mobileImage||'');
  const [target,setTarget]=useState(initial.target||'catalog'), [uploads,setUploads]=useState(0);
  const uploading=value=>setUploads(n=>n+(value?1:-1));
  async function submit(e) {
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(await act({type:'bannerSave',id:initial.id||null,name:f.get('name'),title:f.get('title'),subtitle:f.get('subtitle'),
      image,mobileImage,target,category:target==='category'?f.get('category'):'',buttonLabel:f.get('buttonLabel'),
      position:Number(f.get('position')),startsOn:f.get('start'),endsOn:f.get('end')||null,active:f.get('active')==='on'},'Banner guardado.'))onDone();
  }
  return <section className="card business-form" data-form-scope><h3>{initial.id?'Editar banner':'Nuevo banner'}</h3>
    <form onSubmit={submit}>
      <input type="hidden" name="image" value={image}/><input type="hidden" name="mobileImage" value={mobileImage}/>
      <label>Nombre interno<input name="name" required maxLength="100" defaultValue={initial.name||''}/></label>
      <label>Título visible (opcional)<input name="title" maxLength="100" defaultValue={initial.title||''}/></label>
      <label>Texto visible (opcional)<input name="subtitle" maxLength="200" defaultValue={initial.subtitle||''}/></label>
      <p className="business-empty">Imagen horizontal sugerida 1600 × 500 px. JPG, PNG o WebP hasta 4 MB.</p>
      <BannerImage label="Imagen principal" value={image} onChange={setImage} onUploading={uploading}/>
      <BannerImage label="Imagen móvil (opcional)" value={mobileImage} onChange={setMobileImage} onUploading={uploading}/>
      {mobileImage&&<button type="button" className="subtle" data-mark-dirty onClick={()=>setMobileImage('')}>Quitar imagen móvil</button>}
      <label>Destino<select name="target" value={target} onChange={e=>setTarget(e.target.value)}><option value="catalog">Catálogo</option><option value="offers">Ofertas</option><option value="category">Categoría</option></select></label>
      {target==='category'&&<label>Categoría<select name="category" required defaultValue={categories.find(c=>normalizeCatalogText(c)===normalizeCatalogText(initial.category))||''}><option value="">Seleccionar</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
      <label>Texto del botón<input name="buttonLabel" maxLength="40" defaultValue={initial.buttonLabel||'Explorar'}/></label>
      <div className="form-grid"><label>Desde<input name="start" type="date" required defaultValue={initial.startsOn||businessDate()}/></label>
      <label>Hasta (opcional)<input name="end" type="date" defaultValue={initial.endsOn||''}/></label></div>
      <label>Orden<input name="position" type="number" step="1" defaultValue={initial.position??0} required/></label>
      <label className="business-check"><input name="active" type="checkbox" defaultChecked={initial.active!==false}/> Publicado</label>
      <div className="business-actions"><button className="primary" disabled={busy||uploads>0||!image}>Guardar banner</button>
        <button type="button" className="subtle" data-discard onClick={onDone}>Cancelar</button></div>
    </form></section>;
}
export default function BannersPanel({data,act,busy,demo}) {
  const [editing,setEditing]=useState(null);
  const banners=data.banners||[];
  const categories=catalogCategories(data.products);
  return <div className="business-stack">
    <PaymentQrConfig key={data.paymentQr||'empty'} value={data.paymentQr} act={act} busy={busy}/>
    {!data.banners&&!demo ? <section className="card"><p>Ejecuta db/006_banners.sql en Neon para administrar banners.</p></section> : <>
      {editing?<BannerForm key={editing.id||'new'} initial={editing} categories={categories} act={act} busy={busy} onDone={()=>setEditing(null)}/>:
        <section className="card"><button className="primary" onClick={()=>setEditing({})}>+ Nuevo banner</button></section>}
      <section className="card business-list"><h3>Banners de la tienda</h3>
        {!banners.length&&<p className="business-empty">Sin banners. Se muestra la portada predeterminada.</p>}
        {banners.map(b=><div className="business-entry" key={b.id}><div className="banner-list-row">
          <img src={b.image} alt=""/><div><b>{b.name}</b><small>Orden {b.position} · {b.startsOn} a {b.endsOn||'sin fecha final'} · {b.active?'Publicado':'Pausado'}</small></div></div>
          <div className="business-actions"><button className="subtle" disabled={!!editing||busy} onClick={()=>setEditing(b)}>Editar</button>
          <button className="subtle" disabled={busy} onClick={()=>act({type:'bannerActive',id:b.id,active:!b.active},'Banner actualizado.')}>{b.active?'Pausar':'Publicar'}</button></div>
        </div>)}
      </section>
    </>}
  </div>;
}
