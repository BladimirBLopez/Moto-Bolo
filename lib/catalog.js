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
export function presentationKey(value) {
  const text=normalizeCatalogText(value);
  const pack=text.match(/^(\d+)\s*[x×]\s*(.+)$/);
  if(pack)return 'pack:'+Number(pack[1])+':'+presentationKey(pack[2]);
  const match=text.match(/^(\d+(?:[.,]\d+)?)\s*(ml|cl|l|litro|litros)$/);
  if(!match)return text;
  const amount=Number(match[1].replace(',','.'))*({ml:1,cl:10,l:1000,litro:1000,litros:1000}[match[2]]);
  return 'volume:'+Math.round(amount*1000)/1000;
}
export function catalogPresentations(products,includeCommon=false) {
  const values=new Map();
  for(const value of [...products.map(p=>p.size),...(includeCommon?['250 ml','330 ml','500 ml','750 ml','1 L','1,5 L','2 L']:[])]) {
    const label=String(value||'').trim().replace(/\s+/g,' '),key=presentationKey(label);
    if(key&&!values.has(key))values.set(key,label);
  }
  return [...values.values()].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
}
export function catalogProductFields(product,products) {
  const clean=value=>String(value||'').trim().replace(/\s+/g,' ');
  const category=clean(product.category),size=clean(product.size);
  return {...product,
    category:catalogCategories(products).find(c=>normalizeCatalogText(c)===normalizeCatalogText(category))||category,
    size:catalogPresentations(products,true).find(s=>presentationKey(s)===presentationKey(size))||size};
}
export function duplicateProductGroups(products) {
  const groups=new Map();
  for(const p of products) {
    const name=normalizeCatalogText(p.name), size=presentationKey(p.size);
    if(!name)continue;
    const key=JSON.stringify([name,size]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  return [...groups.values()].filter(group=>group.length>1);
}
