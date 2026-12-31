function productPayload(type,productId,p,stock,key){
  return JSON.stringify({type,productId,product:p,stock,requestId:key});
}
export function productEditValues(p={}){
  const name=String(p.name||'').trim(),category=String(p.category||'').trim(),size=String(p.size||'').trim();
  const cost=Number(p.cost),price=Number(p.price),min=Number(p.min),target=Number(p.target??Math.max(min*2,min));
  const barcode=String(p.barcode||'').trim(),image=String(p.image||'').trim();
  const brand=String(p.brand||'').trim(),description=String(p.description||'').trim();
  if(!name||!category||!size||name.length>200||category.length>100||size.length>100||
    !Number.isFinite(cost)||cost<0||cost>9999999999.99||!Number.isFinite(price)||price<=0||price>9999999999.99||
    !Number.isInteger(min)||min<0||min>2147483647||!Number.isInteger(target)||target<min||target>2147483647||barcode.length>100||image.length>2000||
    brand.length>100||description.length>2000)throw Error('Datos inválidos.');
  return {name,category,size,cost,price,min,target,barcode,image,brand,description};
}
export function editDemoProduct(state,id,values){
  const p=state.products.find(p=>p.id===id),v=productEditValues(values);
  if(!p)throw Error('Datos inválidos.');
  if(v.barcode&&state.products.some(x=>x.id!==id&&x.barcode===v.barcode))throw Error('Ese código de barras ya existe.');
  Object.assign(p,v);
}
export async function insertProduct(sql,p,stock,key){
  const [connected]=await sql`SELECT to_regprocedure('dioxilife_product_apply(jsonb)') IS NOT NULL AS ready`;
  if(connected?.ready)return sql`SELECT dioxilife_product_apply(${productPayload('create',null,p,stock,key)}::jsonb) AS result`;
  return sql`WITH claim AS (INSERT INTO mb_operation_requests(id) VALUES(${key})
    ON CONFLICT DO NOTHING RETURNING id)
    INSERT INTO mb_products(name,category,size,cost,price,stock,min_stock,target_stock,barcode,image,brand,description)
    SELECT ${p.name},${p.category},${p.size},${p.cost},${p.price},${stock},${p.min},
      ${p.target},NULLIF(${p.barcode},''),${p.image},${p.brand},${p.description} FROM claim`;
}
export async function updateProduct(sql,p,id,key){
  const [connected]=await sql`SELECT to_regprocedure('dioxilife_product_apply(jsonb)') IS NOT NULL AS ready`;
  if(connected?.ready)return sql`SELECT dioxilife_product_apply(${productPayload('edit',id,p,null,key)}::jsonb) AS result`;
  return sql`WITH existing AS (SELECT id FROM mb_products WHERE id=${id}),
    claim AS (INSERT INTO mb_operation_requests(id) SELECT ${key} FROM existing
      ON CONFLICT DO NOTHING RETURNING id),
    changed AS (UPDATE mb_products SET name=${p.name},category=${p.category},size=${p.size},
      cost=${p.cost},price=${p.price},min_stock=${p.min},target_stock=${p.target},barcode=NULLIF(${p.barcode},''),
      image=${p.image},brand=${p.brand},description=${p.description}
      WHERE id=${id} AND EXISTS(SELECT 1 FROM claim) RETURNING id)
    SELECT EXISTS(SELECT 1 FROM existing) AS found`;
}
