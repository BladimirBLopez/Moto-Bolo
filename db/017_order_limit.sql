-- Limite de pedidos web por visitante. Ejecutar despues de db/016.
CREATE TABLE IF NOT EXISTS mb_order_attempts (
  visitor text NOT NULL,
  request_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visitor, request_id)
);

CREATE OR REPLACE FUNCTION mb_order_allow(p_visitor text, p_request text) RETURNS boolean
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(p_visitor));
  DELETE FROM mb_order_attempts WHERE created_at < now() - interval '1 day';
  -- Reintentar el mismo pedido no cuenta dos veces.
  IF EXISTS (SELECT 1 FROM mb_order_attempts WHERE visitor = p_visitor AND request_id = p_request) THEN RETURN true; END IF;
  IF (SELECT count(*) FROM mb_order_attempts WHERE visitor = p_visitor AND created_at > now() - interval '10 minutes') >= 5 THEN RETURN false; END IF;
  INSERT INTO mb_order_attempts(visitor, request_id) VALUES (p_visitor, p_request);
  RETURN true;
END $$;
