ALTER TABLE "proveedor_categorias" ADD COLUMN "principal" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "proveedor_categorias_un_principal" ON "proveedor_categorias" USING btree ("proveedor_id") WHERE "proveedor_categorias"."principal";--> statement-breakpoint
-- Proveedores existentes: el principal es el oficio que hoy va en su URL (el primero alfabético del segmento, oficioPrincipal
-- en packages/shared/src/slug.ts), para que ninguna URL principal ni canonical cambie al desplegar.
UPDATE "proveedor_categorias" pc SET "principal" = true
FROM (
  SELECT DISTINCT ON (pc2.proveedor_id) pc2.proveedor_id, pc2.categoria_id
  FROM "proveedor_categorias" pc2
  JOIN "categorias" c ON c.id = pc2.categoria_id
  ORDER BY pc2.proveedor_id, trim(both '-' from regexp_replace(f_unaccent(lower(c.nombre)), '[^a-z0-9]+', '-', 'g')) COLLATE "C"
) elegido
WHERE pc.proveedor_id = elegido.proveedor_id AND pc.categoria_id = elegido.categoria_id
  AND NOT EXISTS (SELECT 1 FROM "proveedor_categorias" x WHERE x.proveedor_id = pc.proveedor_id AND x.principal);
