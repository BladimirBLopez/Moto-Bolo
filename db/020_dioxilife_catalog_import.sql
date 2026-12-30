-- Importación inicial desde el catálogo existente de Dioxilife Bolivia.
-- Conserva las tablas del sistema origen y es idempotente por Producto.id.
ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS source_product_id text;
CREATE UNIQUE INDEX IF NOT EXISTS mb_products_source_product_id_unique
  ON mb_products(source_product_id);

DO $$
BEGIN
  -- Test databases and fresh installs do not contain the separate source schema.
  -- Skip the import there, while still applying the target-side column/index above.
  IF to_regclass('"Producto"') IS NOT NULL
     AND to_regclass('"Categoria"') IS NOT NULL
     AND to_regclass('"Compra"') IS NOT NULL
     AND to_regclass('"DetalleCompra"') IS NOT NULL
     AND to_regclass('"ImagenProducto"') IS NOT NULL
     AND to_regclass('"Admin"') IS NOT NULL THEN
    WITH purchase_costs AS (
      SELECT d."productoId" AS source_product_id,
             sum(d.cantidad * d."costoUnitario") / NULLIF(sum(d.cantidad), 0) AS unit_cost
        FROM "DetalleCompra" d
        JOIN "Compra" c ON c.id = d."compraId"
       WHERE d."costoUnitario" > 0 AND d.cantidad > 0
       GROUP BY d."productoId"
    )
    INSERT INTO mb_products
      (name, category, size, cost, price, stock, min_stock, image, color, brand, description, source_product_id)
    SELECT COALESCE(NULLIF(trim(p.nombre), ''), 'Producto ' || p.id),
           COALESCE(NULLIF(trim(c.nombre), ''), 'Sin categoría'),
           '',
           COALESCE(pc.unit_cost, p.precio),
           p.precio,
           GREATEST(COALESCE(p."stockActual", 0), 0),
           GREATEST(COALESCE(p."stockMinimo", 0), 0),
           COALESCE(NULLIF(trim(p."imagenUrl"), ''), (
             SELECT NULLIF(trim(i.url), '')
               FROM "ImagenProducto" i
              WHERE i."productoId" = p.id
              ORDER BY i.orden, i."createdAt"
              LIMIT 1
           ), ''),
           'purple',
           'Dioxilife',
           COALESCE(p.descripcion, ''),
           p.id
      FROM "Producto" p
      LEFT JOIN "Categoria" c ON c.id = p."categoriaId"
      LEFT JOIN purchase_costs pc ON pc.source_product_id = p.id
     WHERE p.activo AND p.precio > 0
    ON CONFLICT (source_product_id) DO NOTHING;

    -- Preserve the existing administrator login; bcrypt hashes are supported by the app.
    INSERT INTO mb_users(username, password_hash, role, active)
    SELECT a.usuario, a."passwordHash", 'super_admin', true
      FROM "Admin" a
     WHERE a.rol::text = 'SUPER_ADMIN' AND trim(COALESCE(a.usuario, '')) <> ''
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
