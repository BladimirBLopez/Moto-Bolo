-- Product creation and editing use Dioxilife's canonical catalog.
-- The existing sync triggers mirror catalog/stock/media into the operational panel.
CREATE OR REPLACE FUNCTION dioxilife_product_apply(a jsonb) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  operation_type text := a->>'type';
  operation_key text := COALESCE(a->>'requestId','');
  product_data jsonb := a->'product';
  v_source_id text;
  v_new_source_id text;
  category_id text;
  category_name text := trim(COALESCE(a->'product'->>'category',''));
  category_slug text;
  product_name text := trim(COALESCE(a->'product'->>'name',''));
  v_product_id integer;
  stock_value integer;
  min_value integer;
  target_value integer;
  v_rows integer;
BEGIN
  IF operation_type NOT IN ('create','edit') OR operation_key='' OR jsonb_typeof(product_data) IS DISTINCT FROM 'object'
    OR product_name='' OR category_name='' THEN
    RAISE EXCEPTION 'Datos de producto no válidos.';
  END IF;

  IF operation_type='create' THEN
    stock_value := COALESCE((product_data->>'stock')::integer, (a->>'stock')::integer, 0);
  ELSE
    v_product_id := (a->>'productId')::integer;
    SELECT m.source_product_id INTO v_source_id FROM mb_products m WHERE m.id=v_product_id;
    IF v_source_id IS NULL OR NOT EXISTS (SELECT 1 FROM "Producto" WHERE id=v_source_id) THEN
      RETURN jsonb_build_object('ok',false,'found',false);
    END IF;
    SELECT m.stock INTO stock_value FROM mb_products m WHERE m.id=v_product_id;
  END IF;
  min_value := COALESCE((product_data->>'min')::integer,0);
  target_value := GREATEST(COALESCE((product_data->>'target')::integer,min_value),min_value);

  INSERT INTO mb_operation_requests(id) VALUES(operation_key) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows=0 THEN
    RETURN jsonb_build_object('ok',true,'duplicate',true);
  END IF;

  SELECT id INTO category_id FROM "Categoria"
   WHERE lower(trim(nombre))=lower(category_name)
   ORDER BY "createdAt", id LIMIT 1;
  IF category_id IS NULL THEN
    category_id := 'cat_'||replace(gen_random_uuid()::text,'-','');
    category_slug := COALESCE(NULLIF(regexp_replace(lower(category_name),'[^a-z0-9]+','-','g'),''),'categoria')
      ||'-'||substr(replace(gen_random_uuid()::text,'-',''),1,8);
    INSERT INTO "Categoria"(id,nombre,slug) VALUES(category_id,category_name,category_slug);
  END IF;

  IF operation_type='create' THEN
    v_new_source_id := 'prd_'||replace(gen_random_uuid()::text,'-','');
    INSERT INTO "Producto"(id,nombre,slug,descripcion,precio,"imagenUrl","categoriaId","stockActual","stockMinimo",activo,"updatedAt")
    VALUES(v_new_source_id,product_name,
      COALESCE(NULLIF(regexp_replace(lower(product_name),'[^a-z0-9]+','-','g'),''),'producto')
        ||'-'||substr(replace(v_new_source_id,'-',''),1,8),
      NULLIF(trim(COALESCE(product_data->>'description','')),''),
      (product_data->>'price')::numeric,NULLIF(trim(COALESCE(product_data->>'image','')),''),category_id,
      GREATEST(stock_value,0),min_value,true,now());
    SELECT m.id INTO v_product_id FROM mb_products m WHERE m.source_product_id=v_new_source_id;
    IF v_product_id IS NULL THEN RAISE EXCEPTION 'No se pudo enlazar el producto con el catálogo operativo.'; END IF;
    UPDATE mb_products m SET size=COALESCE(product_data->>'size',''),cost=COALESCE((product_data->>'cost')::numeric,0),
      target_stock=target_value,barcode=NULLIF(trim(COALESCE(product_data->>'barcode','')),''),
      brand=COALESCE(product_data->>'brand','') WHERE m.source_product_id=v_new_source_id;
    RETURN jsonb_build_object('ok',true,'id',v_product_id,'sourceProductId',v_new_source_id);
  END IF;

  UPDATE "Producto" SET nombre=product_name,
    slug=CASE WHEN nombre IS DISTINCT FROM product_name THEN
      COALESCE(NULLIF(regexp_replace(lower(product_name),'[^a-z0-9]+','-','g'),''),'producto')
        ||'-'||substr(replace(id,'-',''),1,8) ELSE slug END,
    descripcion=NULLIF(trim(COALESCE(product_data->>'description','')),''),
    precio=(product_data->>'price')::numeric,
    "imagenUrl"=NULLIF(trim(COALESCE(product_data->>'image','')),''),
    "categoriaId"=category_id,"stockMinimo"=min_value,activo=true,"updatedAt"=now()
    WHERE id=v_source_id;
  UPDATE mb_products m SET size=COALESCE(product_data->>'size',''),cost=COALESCE((product_data->>'cost')::numeric,0),
    target_stock=target_value,barcode=NULLIF(trim(COALESCE(product_data->>'barcode','')),''),
    brand=COALESCE(product_data->>'brand','') WHERE m.id=v_product_id;
  RETURN jsonb_build_object('ok',true,'found',true,'id',v_product_id,'sourceProductId',v_source_id);
END $$;
