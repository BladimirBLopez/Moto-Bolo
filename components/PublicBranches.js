'use client';

import { useState } from 'react';
import { Navigation, Phone } from 'lucide-react';
import { DirectoryHeader, DirectorySearch, normalize, useDirectory } from './PublicDirectory';

export default function PublicBranches() {
  const {items:branches,feedback} = useDirectory('branches');
  const [query,setQuery] = useState('');
  const visible = branches.filter(branch=>normalize([branch.departamento,branch.nombre,branch.direccion].join(' ')).includes(normalize(query)));

  return <main className="public-content-page">
    <DirectoryHeader section="branches"/>
    <DirectorySearch query={query} onChange={setQuery} placeholder="Buscar por ciudad, zona o dirección"/>
    {feedback || (!branches.length?<p className="public-empty">No hay sucursales publicadas.</p>:
      !visible.length?<p className="public-empty" role="status">Sin coincidencias. <button onClick={()=>setQuery('')}>Ver todas</button></p>:
      <div className="public-branch-grid">{visible.map(branch=><article className="public-branch-card" key={branch.id}>
        {branch.nombre&&normalize(branch.nombre)!==normalize(branch.departamento)&&<span>{branch.departamento}</span>}<h2>{branch.nombre||branch.departamento}</h2>
        {branch.direccion&&<p>{branch.direccion}</p>}
        <div>{branch.maps&&<a href={branch.maps} target="_blank" rel="noreferrer"><Navigation size={15}/>Cómo llegar</a>}{branch.telefono&&<a href={'tel:'+branch.telefono}><Phone size={15}/>{branch.telefono}</a>}</div>
        <div>
          {branch.facebook&&<a href={branch.facebook} target="_blank" rel="noreferrer">Facebook</a>}{branch.instagram&&<a href={branch.instagram} target="_blank" rel="noreferrer">Instagram</a>}{branch.tiktok&&<a href={branch.tiktok} target="_blank" rel="noreferrer">TikTok</a>}</div>
      </article>)}</div>)}
  </main>;
}
