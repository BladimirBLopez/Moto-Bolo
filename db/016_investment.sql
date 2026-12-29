-- Compras que agrandan el negocio: no descuentan del fondo de reposicion. Ejecutar despues de db/015.
CREATE TABLE IF NOT EXISTS mb_investment_purchases (
  purchase_id integer PRIMARY KEY REFERENCES mb_purchases(id) ON DELETE CASCADE
);
