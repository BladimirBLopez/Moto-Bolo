-- Un kit o combo agrupa varios productos y no tiene una sola presentación.
-- Conserva el detalle completo en el nombre sin asignarle el tamaño de una parte.
DO $catalog$
BEGIN
IF to_regclass('"Producto"') IS NOT NULL THEN
UPDATE mb_products target
   SET size = ''
  FROM "Producto" source
 WHERE target.source_product_id = source.id
   AND source.nombre ~* '^[[:space:]]*(kit|combo)([[:space:]]|$)'
   AND trim(COALESCE(target.size, '')) <> '';
END IF;
END $catalog$;
