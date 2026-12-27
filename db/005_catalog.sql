-- Ejecutar después de 004_commerce.sql.
ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '';
ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION mb_product_content_state() RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT COALESCE(jsonb_object_agg(id,jsonb_build_object('brand',brand,'description',description)),'{}'::jsonb) FROM mb_products;
$$;
DO $$ BEGIN
 IF to_regprocedure('mb_commerce_apply(jsonb)') IS NULL THEN
   ALTER FUNCTION mb_business_apply(jsonb) RENAME TO mb_commerce_apply;
 END IF;
END; $$;
CREATE OR REPLACE FUNCTION mb_business_apply(a jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE k text:=NULLIF(a->>'requestId',''); r jsonb; inserted integer;
BEGIN
 IF a->>'type'<>'productContent' THEN RETURN mb_commerce_apply(a); END IF;
 IF k IS NOT NULL THEN
   INSERT INTO mb_operation_requests(id) VALUES(k) ON CONFLICT DO NOTHING;
   GET DIAGNOSTICS inserted=ROW_COUNT;
   IF inserted=0 THEN SELECT result INTO r FROM mb_operation_requests WHERE id=k; RETURN r; END IF;
 END IF;
 IF length(COALESCE(a->>'brand',''))>100 OR length(COALESCE(a->>'description',''))>2000 THEN RAISE EXCEPTION 'Datos inválidos.'; END IF;
 UPDATE mb_products SET brand=COALESCE(trim(a->>'brand'),''),description=COALESCE(trim(a->>'description'),'')
 WHERE id=(a->>'productId')::integer;
 IF NOT FOUND THEN RAISE EXCEPTION 'Datos inválidos.'; END IF;
 r:='{}'::jsonb;
 IF k IS NOT NULL THEN UPDATE mb_operation_requests SET result=r WHERE id=k; END IF;
 RETURN r;
END; $$;
