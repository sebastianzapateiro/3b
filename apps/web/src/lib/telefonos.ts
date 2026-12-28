/**
 * Teléfonos públicos de contacto de los proveedores (P7). Alimentan el botón «Llamar» en listados,
 * landings y ficha; el documento, la dirección y el RUT siguen siendo privados (regla 1).
 * Número guardado como `+57XXXXXXXXXX` (normalizarWhatsapp); nunca se expone en la API pública ni en JSON-LD.
 */
import { inArray } from "drizzle-orm";
import { db, schema } from "@las3b/db";

/** Convierte el WhatsApp guardado en un `tel:` válido para Colombia. */
export function telefonoParaLlamar(whatsapp: string | null | undefined): string | null {
  const digitos = (whatsapp ?? "").replace(/\D/g, "");
  if (!digitos) return null;
  return digitos.startsWith("57") ? `tel:+${digitos}` : `tel:+57${digitos}`;
}

/** Trae los `tel:` de los slugs de una ficha. Si falla la base, los botones de llamada simplemente no salen. */
export async function telefonosPorSlugs(slugs: string[]): Promise<Record<string, string>> {
  if (slugs.length === 0) return {};
  const filas = await db
    .select({ slug: schema.proveedores.slug, whatsapp: schema.proveedores.whatsapp })
    .from(schema.proveedores)
    .where(inArray(schema.proveedores.slug, slugs));
  return Object.fromEntries(
    filas.flatMap((f) => {
      const tel = telefonoParaLlamar(f.whatsapp);
      return tel ? [[f.slug, tel] as [string, string]] : [];
    }),
  );
}
