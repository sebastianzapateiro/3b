import { imagenOg, TAM_OG } from "@/lib/og";
import { imagenOgProveedor } from "@/lib/og-proveedor";
import { obtenerPortafolioCompleto } from "@/lib/portafolio-completo";

/** P7 · Vista previa al compartir la ficha: con la foto, el logo y los datos del proveedor (lib/og-proveedor.tsx). */
export const alt = "Perfil de un proveedor en LasTresB";
export const size = TAM_OG;
export const contentType = "image/png";

export default async function Imagen({ params }: { params: Promise<{ slug: string }> }) {
  const r = await obtenerPortafolioCompleto((await params).slug).catch(() => null);
  if (r?.tipo === "publicado") return imagenOgProveedor(r.proveedor);
  return imagenOg({ etiqueta: "LasTresB", titulo: "Tu página en LasTresB" });
}
