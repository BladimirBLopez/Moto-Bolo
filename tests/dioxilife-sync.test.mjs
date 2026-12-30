import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readdir, readFile } from 'node:fs/promises';

test('un solo inventario: los cambios viajan en ambos sentidos sin duplicarse', async () => {
  const db = new PGlite();
  await db.exec(`CREATE TYPE "TipoMovimientoInventario" AS ENUM ('ENTRADA','SALIDA','VENTA','DEVOLUCION','AJUSTE');
    CREATE TABLE "Categoria"(id text PRIMARY KEY, nombre text);
    CREATE TABLE "Producto"(id text PRIMARY KEY, nombre text, descripcion text, precio numeric, "imagenUrl" text, "categoriaId" text,
      "stockActual" int DEFAULT 0, "stockMinimo" int DEFAULT 5, activo boolean DEFAULT true, "updatedAt" timestamp DEFAULT now());
    CREATE TABLE "MovimientoInventario"(id text PRIMARY KEY, "productoId" text, tipo "TipoMovimientoInventario", cantidad int,
      "stockAnterior" int, "stockNuevo" int, motivo text, "createdAt" timestamp DEFAULT now());`);
  for (const f of ['schema.sql', ...(await readdir('db')).filter(f => /^0/.test(f) && f < '020').sort(), '020_dioxilife_catalog_import.sql'])
    if (!f.startsWith('020')) await db.exec(await readFile('db/' + f, 'utf8'));
  await db.exec(`ALTER TABLE mb_products ADD COLUMN IF NOT EXISTS source_product_id text;
    CREATE UNIQUE INDEX IF NOT EXISTS mb_products_source_product_id_unique ON mb_products(source_product_id);
    INSERT INTO "Categoria" VALUES('c','Salud');
    INSERT INTO "Producto"(id,nombre,precio,"categoriaId","stockActual") VALUES('p','CDS',50,'c',10);
    INSERT INTO mb_products(name,category,cost,price,stock) VALUES('Prueba','x',1,2,3);`);
  const migration = await readFile('db/021_dioxilife_sync.sql', 'utf8');
  await db.exec(migration);
  await db.exec(migration);
  const one = async q => (await db.query(q)).rows[0];
  assert.equal((await one(`SELECT stock FROM mb_products WHERE source_product_id='p'`)).stock, 10);
  assert.equal((await one(`SELECT active FROM mb_products WHERE name='Prueba'`)).active, false);
  await db.exec(`UPDATE mb_products SET stock=stock-3 WHERE source_product_id='p'`);
  assert.equal((await one(`SELECT "stockActual" AS s FROM "Producto"`)).s, 7);
  assert.equal((await one(`SELECT count(*)::int AS n FROM "MovimientoInventario"`)).n, 1);
  await db.exec(`UPDATE "Producto" SET "stockActual"=20, "stockMinimo"=40`);
  assert.equal((await one(`SELECT stock FROM mb_products WHERE source_product_id='p'`)).stock, 20);
  await db.exec(`INSERT INTO "Producto"(id,nombre,precio,"categoriaId") VALUES('q','Nuevo',9,'c')`);
  assert.equal((await one(`SELECT count(*)::int AS n FROM mb_products WHERE source_product_id='q'`)).n, 1);
  assert.equal((await one(`SELECT count(*)::int AS n FROM "MovimientoInventario"`)).n, 1);
});
