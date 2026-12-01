/**
 * P7 / SEO · Genera descripciones para servicios/oficios de proveedores que no tienen descripción.
 * Solo llena registros con `descripcion` NULL o vacía; nunca modifica descripciones existentes.
 * Idempotente y seguro: por defecto no escribe (dry-run). Para aplicar: --aplicar.
 *
 * Uso:
 *   pnpm --filter @las3b/db db:generar-descripciones
 *   pnpm --filter @las3b/db db:generar-descripciones --aplicar
 */
import { config } from "dotenv";
config({ path: "../../.env" });

import { createHash } from "node:crypto";

type Fila = {
  id: number;
  servicio: string;
  descripcion: string | null;
  proveedor: string;
  slug: string;
  oficio: string | null;
  localidades: string[];
};

function limpia(texto: string | null | undefined): string {
  return (texto ?? "").replace(/\s+/g, " ").trim();
}

function vacia(texto: string | null | undefined): boolean {
  return limpia(texto).length === 0;
}

function localidadTexto(localidades: string[]): string {
  const unicas = [...new Set(localidades.map(limpia).filter(Boolean))];
  if (unicas.length === 0) return "en Bogotá";
  if (unicas.length === 1) return `en ${unicas[0]}, Bogotá`;
  if (unicas.length === 2) return `en ${unicas[0]} y ${unicas[1]}, Bogotá`;
  return `en ${unicas[0]}, ${unicas[1]} y otras localidades de Bogotá`;
}

function hash(texto: string): number {
  const h = createHash("sha256").update(texto).digest();
  return h[0] ?? 0;
}

/** Plantillas naturales, SEO local Bogotá, sin precios/garantías/certificaciones inventadas. */
function construirDescripcion(f: Fila, variante: number): string {
  const servicio = limpia(f.servicio);
  const proveedor = limpia(f.proveedor);
  const oficio = limpia(f.oficio) || servicio;
  const lugar = localidadTexto(f.localidades);
  const servicioEnOficio = servicio.toLowerCase() === oficio.toLowerCase();

  const plantillas = servicioEnOficio
    ? [
        `${proveedor} ofrece ${servicio} ${lugar}. Puedes ver su perfil y contactarlo por WhatsApp para conocer el alcance del servicio.`,
        `Servicio de ${servicio} ${lugar}, prestado por ${proveedor}. Escríbele por WhatsApp para conversar sobre lo que necesitas.`,
        `${servicio} ${lugar} con ${proveedor}. Revisa su perfil en LasTresB y contáctalo directo por WhatsApp.`,
        `${proveedor} realiza ${servicio} ${lugar}. Consulta su perfil para conocer su experiencia y escribirle por WhatsApp.`,
        `En LasTresB encuentras a ${proveedor} para ${servicio} ${lugar}. Contacto directo por WhatsApp desde su perfil.`,
        `${proveedor} atiende solicitudes de ${servicio} ${lugar}. Puedes escribirle por WhatsApp para coordinar el servicio.`,
      ]
    : [
        `${proveedor} ofrece ${servicio} dentro de su servicio de ${oficio} ${lugar}. Puedes contactarlo por WhatsApp para conocer más detalles.`,
        `${servicio}, servicio de ${oficio} ${lugar} prestado por ${proveedor}. Escríbele por WhatsApp desde su perfil en LasTresB.`,
        `${proveedor} realiza ${servicio} (${oficio}) ${lugar}. Revisa su perfil y contáctalo directo por WhatsApp.`,
        `Servicio de ${servicio} en ${oficio}, ${lugar}, con ${proveedor}. Consulta su perfil en LasTresB y escribe por WhatsApp.`,
        `En LasTresB, ${proveedor} ofrece ${servicio} como parte de ${oficio} ${lugar}. Contacto directo por WhatsApp.`,
        `${proveedor} atiende ${servicio}, dentro de ${oficio}, ${lugar}. Puedes escribirle por WhatsApp para hablar sobre tu necesidad.`,
      ];

  const base = plantillas[variante % plantillas.length]!;
  // Límite suave para mantener descripciones útiles y no infladas.
  return base.length > 280 ? `${base.slice(0, 277).replace(/\s+\S*$/, "")}...` : base;
}

export function generarDescripcionServicio(f: Fila, intento = 0): string {
  const variante = (hash(`${f.id}:${f.slug}:${f.servicio}`) + intento) % 12;
  return construirDescripcion(f, variante);
}

async function main() {
  const aplicar = process.argv.includes("--aplicar");
  const { db } = await import("./index");
  const { serviciosProveedor, proveedores, proveedorLocalidades, localidades, categorias } = await import("./schema/index");
  const { and, eq, inArray, isNull, or, sql } = await import("drizzle-orm");

  const filas = await db
    .select({
      id: serviciosProveedor.id,
      servicio: serviciosProveedor.nombre,
      descripcion: serviciosProveedor.descripcion,
      proveedor: proveedores.nombrePublico,
      slug: proveedores.slug,
      oficio: categorias.nombre,
    })
    .from(serviciosProveedor)
    .innerJoin(proveedores, eq(proveedores.id, serviciosProveedor.proveedorId))
    .leftJoin(categorias, eq(categorias.id, serviciosProveedor.categoriaId))
    .where(or(isNull(serviciosProveedor.descripcion), sql`btrim(${serviciosProveedor.descripcion}) = ''`));

  if (filas.length === 0) {
    console.log("Servicios sin descripción: 0. Nada que hacer.");
    process.exit(0);
  }

  const idsProveedor = [...new Set(filas.map((f) => f.slug))];
  const locs = await db
    .select({ slug: proveedores.slug, localidad: localidades.nombre })
    .from(proveedorLocalidades)
    .innerJoin(proveedores, eq(proveedores.id, proveedorLocalidades.proveedorId))
    .innerJoin(localidades, eq(localidades.id, proveedorLocalidades.localidadId))
    .where(inArray(proveedores.slug, idsProveedor));

  const mapaLocs = new Map<string, string[]>();
  for (const l of locs) {
    const arr = mapaLocs.get(l.slug) ?? [];
    arr.push(l.localidad);
    mapaLocs.set(l.slug, arr);
  }

  const candidatos: Fila[] = filas
    .filter((f) => vacia(f.descripcion))
    .map((f) => ({ ...f, localidades: mapaLocs.get(f.slug) ?? [] }));

  // Garantiza no repetir textos idénticos dentro del lote.
  const usados = new Set<string>();
  const cambios: { id: number; descripcion: string; servicio: string; proveedor: string }[] = [];
  for (const f of candidatos) {
    let intento = 0;
    let texto = generarDescripcionServicio(f, intento);
    while (usados.has(texto) && intento < 20) {
      intento += 1;
      texto = generarDescripcionServicio(f, intento);
    }
    // Último recurso: añade el identificador público del proveedor, que ya es único por proveedor.
    if (usados.has(texto)) texto = `${texto} Perfil: ${f.slug}.`;
    usados.add(texto);
    cambios.push({ id: f.id, descripcion: texto, servicio: f.servicio, proveedor: f.proveedor });
  }

  console.log(`Servicios sin descripción: ${candidatos.length}`);
  console.log(`Descripciones generadas: ${cambios.length}`);
  console.log(`Textos únicos: ${usados.size}`);
  for (const c of cambios.slice(0, 5)) {
    console.log(`- [${c.id}] ${c.proveedor} / ${c.servicio}: ${c.descripcion}`);
  }
  if (cambios.length > 5) console.log(`... y ${cambios.length - 5} más.`);

  if (!aplicar) {
    console.log("Dry-run: no se escribió nada. Para aplicar: pnpm --filter @las3b/db db:generar-descripciones --aplicar");
    process.exit(0);
  }

  for (const c of cambios) {
    await db
      .update(serviciosProveedor)
      .set({ descripcion: c.descripcion })
      .where(and(eq(serviciosProveedor.id, c.id), or(isNull(serviciosProveedor.descripcion), sql`btrim(${serviciosProveedor.descripcion}) = ''`)));
  }

  console.log(`Listo: ${cambios.length} servicios actualizados (solo los que estaban sin descripción).`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
