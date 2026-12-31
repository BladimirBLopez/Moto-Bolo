-- Completa la presentación y el orden editorial de los productos importados.
-- No reemplaza precios, costos, existencias ni campos editados en Moto-Bolo.
ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS catalog_order integer;

DO $catalog$
BEGIN
IF to_regclass('"Producto"') IS NOT NULL THEN
WITH source_presentations AS (
  SELECT p.id,
         p.orden,
         CASE WHEN p.nombre ~* '^[[:space:]]*(kit|combo)([[:space:]]|$)' THEN '' ELSE COALESCE((
           SELECT match[1]
             FROM regexp_matches(
               p.nombre,
               '([0-9]+[.,]?[0-9]*[[:space:]]*(ml|cl|l|kg|g|mg|ppm|%))',
               'gi'
             ) WITH ORDINALITY AS matches(match, ordinal)
            ORDER BY ordinal DESC
            LIMIT 1
         ), '') END AS size
    FROM "Producto" p
)
UPDATE mb_products target
   SET size = CASE WHEN trim(COALESCE(target.size, '')) = '' THEN source.size ELSE target.size END,
       catalog_order = COALESCE(target.catalog_order, source.orden)
  FROM source_presentations source
 WHERE target.source_product_id = source.id;
END IF;
END $catalog$;

CREATE INDEX IF NOT EXISTS mb_products_catalog_order_idx
  ON mb_products(catalog_order, id);
