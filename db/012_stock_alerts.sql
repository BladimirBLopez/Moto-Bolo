-- Stock alerts include the amount to replenish and refresh when the target changes.
CREATE OR REPLACE FUNCTION mb_notify_stock() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  needed integer;
  message_text text;
BEGIN
  IF NEW.stock <= NEW.min_stock THEN
    needed := GREATEST(0,COALESCE(NEW.target_stock,NEW.min_stock*2)-NEW.stock);
    message_text := NEW.name||': stock bajo ('||NEW.stock||' uds.). Reponer '||needed||' para llegar a la meta de '||COALESCE(NEW.target_stock,NEW.min_stock*2)||'.';
    IF TG_OP='INSERT' THEN
      INSERT INTO mb_notifications(kind,reference_id,message) VALUES('stock',NEW.id,message_text);
    ELSIF OLD.stock>OLD.min_stock OR NEW.min_stock IS DISTINCT FROM OLD.min_stock OR NEW.target_stock IS DISTINCT FROM OLD.target_stock THEN
      INSERT INTO mb_notifications(kind,reference_id,message) VALUES('stock',NEW.id,message_text);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS mb_stock_notification ON mb_products;
CREATE TRIGGER mb_stock_notification AFTER INSERT OR UPDATE OF stock,min_stock,target_stock ON mb_products
FOR EACH ROW EXECUTE FUNCTION mb_notify_stock();

UPDATE mb_notifications n SET message=p.name||': stock bajo ('||p.stock||' uds.). Reponer '||
  GREATEST(0,COALESCE(p.target_stock,p.min_stock*2)-p.stock)||' para llegar a la meta de '||
  COALESCE(p.target_stock,p.min_stock*2)||'.'
FROM mb_products p WHERE n.kind='stock' AND n.reference_id=p.id AND n.read_at IS NULL;
