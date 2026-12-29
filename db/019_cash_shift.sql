-- La caja y el turno son un solo paso. Ejecutar despues de db/018.

-- Cerrar la caja (cajero o administrador) termina el turno.
CREATE OR REPLACE FUNCTION mb_end_shifts() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE mb_employee_shifts SET ended_at = now() WHERE ended_at IS NULL;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS mb_cash_closed ON mb_cash;
CREATE TRIGGER mb_cash_closed AFTER UPDATE OF is_open ON mb_cash
  FOR EACH ROW WHEN (OLD.is_open AND NOT NEW.is_open) EXECUTE FUNCTION mb_end_shifts();

-- Operaciones del cajero: la caja es de quien la abrio.
CREATE OR REPLACE FUNCTION mb_cashier_apply(a jsonb, emp integer) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_open boolean; v_owner integer; v_name text;
  v_opening boolean := a->>'type' = 'cash' AND a ? 'initial';
BEGIN
  SELECT is_open INTO v_open FROM mb_cash WHERE id = 1 FOR UPDATE;
  IF v_opening THEN
    IF v_open THEN RAISE EXCEPTION 'La caja ya está abierta.'; END IF;
    PERFORM mb_reporting_apply(a);
    UPDATE mb_employee_shifts SET ended_at = now() WHERE ended_at IS NULL;
    INSERT INTO mb_employee_shifts(employee_id) VALUES (emp);
    RETURN;
  END IF;
  IF NOT v_open THEN RAISE EXCEPTION 'La caja está cerrada.'; END IF;
  SELECT s.employee_id, e.name INTO v_owner, v_name FROM mb_employee_shifts s
    JOIN mb_employees e ON e.id = s.employee_id WHERE s.ended_at IS NULL LIMIT 1;
  IF v_owner IS NULL THEN INSERT INTO mb_employee_shifts(employee_id) VALUES (emp);
  ELSIF v_owner <> emp THEN RAISE EXCEPTION 'La caja está a nombre de %.', v_name;
  END IF;
  PERFORM mb_reporting_apply(CASE WHEN a->>'type' = 'sale' THEN a || jsonb_build_object('employeeId', emp) ELSE a END);
END $$;
