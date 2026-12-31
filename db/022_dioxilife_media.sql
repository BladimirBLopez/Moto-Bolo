CREATE OR REPLACE FUNCTION mb_media_from_dioxilife() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE mb_products SET image = COALESCE(NULLIF(NEW."imagenUrl", ''), image),
    description = COALESCE(NULLIF(NEW.descripcion, ''), description)
  WHERE source_product_id = NEW.id;
  RETURN NEW;
END $$;
DO $media$
BEGIN
  IF to_regclass('"Producto"') IS NULL THEN RETURN; END IF;
  DROP TRIGGER IF EXISTS mb_sync_media ON "Producto";
  CREATE TRIGGER mb_sync_media AFTER UPDATE OF "imagenUrl", descripcion ON "Producto"
    FOR EACH ROW EXECUTE FUNCTION mb_media_from_dioxilife();
  UPDATE mb_products m SET image = COALESCE(NULLIF(p."imagenUrl", ''), m.image),
    description = COALESCE(NULLIF(p.descripcion, ''), m.description)
  FROM "Producto" p WHERE p.id = m.source_product_id;
END $media$;