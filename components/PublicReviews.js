'use client';

import { useSearchParams } from 'next/navigation';
import { DirectoryHeader, useDirectory } from './PublicDirectory';
import { publicSections } from '../lib/publicSections';

export default function PublicReviews() {
  const type=useSearchParams().get('tipo');
  const filters=[['','Todas'],['experiencias','Testimonios'],['productos','Productos']];
  const selected=filters.find(([key])=>key===type)?.[0]||'';
  const {items:reviews,feedback} = useDirectory('reviews',selected);

  return <main className="public-content-page">
    <DirectoryHeader section="reviews"/>
    <nav className="public-app-filter-row" aria-label="Tipo de opinión">
      {filters.map(([key,label])=><a key={key} aria-current={selected===key?'page':undefined}
        href={publicSections.reviews.url+(key?'?tipo='+key:'')}>{label}</a>)}
    </nav>
    <aside className="public-protocol-notice"><b>Importante</b><p>Las opiniones son experiencias personales; no constituyen evidencia clínica ni consejo médico y no garantizan resultados.</p></aside>
    {feedback || (!reviews.length?<p className="public-empty">Todavía no hay opiniones publicadas.</p>:
      <div className="public-review-grid">{reviews.map(item=><article className="public-review-card" key={item.id}>
        {Number(item.rating)>0&&<div className="shop-review-rating" aria-label={`${item.rating} de 5 estrellas`}>{'★'.repeat(Math.min(5,Number(item.rating)))}</div>}
        <p>“{item.comment}”</p><strong>{item.name}</strong>
        {(item.productName||item.applicationName)&&<small>{item.productName||item.applicationName}</small>}
        {item.timeUsed&&<small>{item.timeUsed}</small>}
      </article>)}</div>)}
  </main>;
}
