import { adminModuleFromSlug, adminModulePath } from './adminNavigation.js';

export const sections = {
  multilevel: [
    ['summary','Analítica','analitica'], ['members','Miembros','miembros'],
    ['network','Red','red'], ['commissions','Comisiones','comisiones']
  ],
  foodTests: [
    ['clients','Clientes y enlaces','clientes'], ['measurements','Mediciones y reportes','reportes']
  ],
  followUp: [
    ['plans','Planes','planes'], ['library','Biblioteca','biblioteca'],
    ['clients','Pacientes','clientes'], ['groups','Grupos','grupos']
  ]
};

export function sectionDestination(slug,path,clientId) {
  const type=adminModuleFromSlug(slug);
  const match=sections[type]?.find(([, ,segment])=>segment===path);
  if(!match)return null;
  const params=new URLSearchParams({seccion:match[2]});
  if(type==='foodTests' && match[0]==='measurements' && typeof clientId==='string' && /^[a-zA-Z0-9_-]{5,128}$/.test(clientId))params.set('clienteId',clientId);
  return adminModulePath(type)+'?'+params;
}
