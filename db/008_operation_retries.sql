-- Ejecutar después de 007_notifications.sql. Conserva el resultado original al reintentar.
DO $$ BEGIN
  IF to_regprocedure('mb_catalog_apply(jsonb)') IS NULL THEN
    ALTER FUNCTION mb_business_apply(jsonb) RENAME TO mb_catalog_apply;
  END IF;
END; $$;
CREATE OR REPLACE FUNCTION mb_business_apply(a jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE k text:=NULLIF(a->>'requestId',''); r jsonb;
BEGIN
  IF k IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(k,0));
    SELECT result INTO r FROM mb_operation_requests WHERE id=k;
    IF FOUND THEN RETURN r; END IF;
  END IF;
  RETURN mb_catalog_apply(a);
END; $$;
