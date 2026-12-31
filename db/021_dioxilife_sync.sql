-- Un solo inventario: el de Dioxilife. Se puede ejecutar más de una vez.
BEGIN;
ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

-- Catálogo Dioxilife -> capa operativa del panel
CREATE OR REPLACE FUNCTION mb_from_dioxilife() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE category_name text;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  SELECT COALESCE(NULLIF(trim(nombre),''),'Sin categoría') INTO category_name FROM "Categoria" WHERE id=NEW."categoriaId";
  UPDATE mb_products SET name=COALESCE(NULLIF(trim(NEW.nombre),''),name), category=COALESCE(category_name,category),
    price=CASE WHEN NEW.precio>0 THEN NEW.precio ELSE price END,
    stock=GREATEST(NEW."stockActual",0), min_stock=GREATEST(NEW."stockMinimo",0),
    target_stock=GREATEST(target_stock,NEW."stockMinimo",0),
    active=NEW.activo AND NEW.precio>0
  WHERE source_product_id=NEW.id;
  IF NOT FOUND AND NEW.activo AND NEW.precio>0 THEN
    INSERT INTO mb_products(name,category,size,cost,price,stock,min_stock,image,color,brand,description,source_product_id)
    VALUES(COALESCE(NULLIF(trim(NEW.nombre),''),'Producto'),COALESCE(category_name,'Sin categoría'),'',NEW.precio,NEW.precio,
      GREATEST(NEW."stockActual",0),GREATEST(NEW."stockMinimo",0),COALESCE(NEW."imagenUrl",''),'purple','Dioxilife',COALESCE(NEW.descripcion,''),NEW.id);
  END IF;
  RETURN NEW;
END $$;

-- Panel Dioxilife -> catálogo principal: stock y mínimo de inventario
CREATE OR REPLACE FUNCTION mb_to_dioxilife() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE delta integer := NEW.stock-OLD.stock; after_stock integer;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF delta<>0 THEN
    UPDATE "Producto" SET "stockActual"="stockActual"+delta, "stockMinimo"=NEW.min_stock, "updatedAt"=now()
      WHERE id=NEW.source_product_id AND "stockActual"+delta>=0 RETURNING "stockActual" INTO after_stock;
    IF NOT FOUND THEN RAISE EXCEPTION 'Stock insuficiente en el inventario principal'; END IF;
    INSERT INTO "MovimientoInventario"(id,"productoId",tipo,cantidad,"stockAnterior","stockNuevo",motivo)
      VALUES('mb_'||replace(gen_random_uuid()::text,'-',''),NEW.source_product_id,
        (CASE WHEN delta<0 THEN 'SALIDA' ELSE 'ENTRADA' END)::"TipoMovimientoInventario",abs(delta),after_stock-delta,after_stock,'Panel Dioxilife');
  ELSIF NEW.min_stock IS DISTINCT FROM OLD.min_stock THEN
    UPDATE "Producto" SET "stockMinimo"=NEW.min_stock, "updatedAt"=now()
      WHERE id=NEW.source_product_id;
  END IF;
  RETURN NEW;
END $$;

DO $sync$
BEGIN
IF to_regclass('"Producto"') IS NULL THEN RETURN; END IF; -- instalaciones sin Dioxilife
DROP TRIGGER IF EXISTS mb_sync_from_dioxilife ON "Producto";
DROP TRIGGER IF EXISTS mb_sync_to_dioxilife ON mb_products;

-- Alinear lo que ya existe (Dioxilife manda) y ocultar los productos de prueba
UPDATE mb_products m SET name=COALESCE(NULLIF(trim(p.nombre),''),m.name), price=CASE WHEN p.precio>0 THEN p.precio ELSE m.price END,
  stock=GREATEST(p."stockActual",0), min_stock=GREATEST(p."stockMinimo",0), target_stock=GREATEST(m.target_stock,p."stockMinimo",0),
  active=p.activo AND p.precio>0
FROM "Producto" p WHERE p.id=m.source_product_id;
UPDATE mb_products SET active=false WHERE source_product_id IS NULL;

CREATE TRIGGER mb_sync_from_dioxilife AFTER INSERT OR UPDATE OF nombre,precio,"stockActual","stockMinimo",activo,"categoriaId" ON "Producto"
  FOR EACH ROW EXECUTE FUNCTION mb_from_dioxilife();
CREATE TRIGGER mb_sync_to_dioxilife AFTER UPDATE OF stock,min_stock ON mb_products
  FOR EACH ROW WHEN (NEW.source_product_id IS NOT NULL) EXECUTE FUNCTION mb_to_dioxilife();

-- Productos de Dioxilife que todavía no estaban
UPDATE "Producto" SET activo=activo WHERE activo AND precio>0 AND id NOT IN (SELECT source_product_id FROM mb_products WHERE source_product_id IS NOT NULL);
END $sync$;
COMMIT;
