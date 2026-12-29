-- Unidades que trae cada caja, por producto. Ejecutar despues de db/014.
CREATE TABLE IF NOT EXISTS mb_product_boxes (
  product_id integer PRIMARY KEY REFERENCES mb_products(id) ON DELETE CASCADE,
  units integer NOT NULL CHECK (units BETWEEN 2 AND 1000)
);
