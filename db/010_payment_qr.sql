-- Configuración del QR de cobro para el punto de venta.
-- Ejecutar después de db/009_auth.sql.
CREATE TABLE IF NOT EXISTS mb_store_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  payment_qr text NOT NULL DEFAULT ''
);

INSERT INTO mb_store_settings(id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION mb_store_settings_state() RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object('paymentQr', payment_qr)
  FROM mb_store_settings WHERE id=1;
$$;

CREATE OR REPLACE FUNCTION mb_store_settings_apply(a jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE v_payment_qr text := trim(COALESCE(a->>'paymentQr',''));
BEGIN
  IF length(v_payment_qr)>1000 OR (v_payment_qr<>'' AND v_payment_qr !~ '^(https?://|/)') THEN
    RAISE EXCEPTION 'La imagen del QR no es válida.';
  END IF;
  UPDATE mb_store_settings SET payment_qr=v_payment_qr WHERE id=1;
  RETURN mb_store_settings_state();
END;
$$;
