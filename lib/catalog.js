export function normalizeCatalogText(value) {
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
}
export function catalogCategories(products) {
  const categories=new Map();
  for(const p of products) {
    const label=String(p.category||'').trim().replace(/\s+/g,' ');
    const key=normalizeCatalogText(label);
    if(key&&!categories.has(key))categories.set(key,label);
  }
  return [...categories.values()].sort((a,b)=>a.localeCompare(b,'es'));
}
export function duplicateProductGroups(products) {
  const groups=new Map();
  for(const p of products) {
    const name=normalizeCatalogText(p.name), size=normalizeCatalogText(p.size);
    if(!name)continue;
    const key=JSON.stringify([name,size]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  return [...groups.values()].filter(group=>group.length>1);
}
