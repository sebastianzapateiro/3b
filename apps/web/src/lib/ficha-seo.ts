/**
 * P7 / SEO · Metadatos de la ficha pública de un proveedor (RNF-03).
 * Una ficha, una URL principal: todas las URLs /nombre/oficio de un proveedor muestran el mismo contenido, así que TODAS declaran
 * como canonical la URL principal (la del oficio principal). Solo esa va en el sitemap. Las secundarias siguen funcionando,
 * sin redirección. Si la ficha no es indexable (lib/indexacion.ts), lleva noindex.
 */
import type { Metadata } from "next";
import { CIUDADES, rutaPrincipalProveedor, type Ciudad } from "@las3b/shared";
import { esFichaIndexable } from "@/lib/indexacion";
import type { PortafolioCompleto } from "@/lib/portafolio-completo";
import { meta } from "@/lib/seo";

/** «Usaquén y Chapinero, Bogotá» o «Manga, Cartagena» (las zonas de Cartagena tienen nombres largos: solo la primera). */
export function zonaYCiudad(p: { localidades: string[]; ciudad?: Ciudad }): string {
  const ciudad = CIUDADES[p.ciudad ?? "bogota"].nombre;
  const zona = p.localidades.slice(0, p.ciudad === "cartagena" ? 1 : 2).join(" y ");
  return zona ? `${zona}, ${ciudad}` : ciudad;
}

/** URL principal de la ficha: las categorías del portafolio llegan con el oficio principal primero (lib/portafolio-completo.ts). */
export const rutaPrincipalDe = (p: Pick<PortafolioCompleto, "slug" | "categorias">) => rutaPrincipalProveedor(p.slug, p.categorias, p.categorias[0]);

/**
 * Descripción para buscadores y vista previa: la presentación del proveedor si dice algo; si está vacía, es muy corta
 * o es solo un enlace (p. ej. «https://www.su-sitio.com/»), una frase con sus oficios y localidades.
 */
export function descripcionFicha(p: Pick<PortafolioCompleto, "nombre" | "presentacion" | "categorias" | "localidades"> & { ciudad?: Ciudad }): string {
  const oficios = p.categorias.slice(0, 2).join(" y ") || "servicios";
  const zona = zonaYCiudad(p);
  const propia = (p.presentacion ?? "").replace(/\s+/g, " ").trim();
  const sinEnlaces = propia.replace(/(https?:\/\/|www\.)\S+/gi, "").trim();
  const frase = (o: string) => `${p.nombre} ofrece ${o.toLowerCase()} en ${zona}. Mira sus reseñas y escríbele por WhatsApp o llámalo.`;
  // Si con dos oficios se pasa de 155, se nombra solo el primero para no cortar la frase.
  const generada = frase(oficios).length <= 155 ? frase(oficios) : frase(p.categorias[0] ?? "servicios");
  const texto = sinEnlaces.length >= 40 ? propia : generada;
  if (texto.length <= 155) return texto;
  const corte = texto.slice(0, 154);
  return `${corte.slice(0, corte.lastIndexOf(" ") > 100 ? corte.lastIndexOf(" ") : 154).trimEnd()}…`;
}

export function metadatosFicha(p: PortafolioCompleto): Metadata {
  const oficios = p.categorias.slice(0, 2).join(" y ") || "servicios";
  const zona = zonaYCiudad(p);
  const titulo = `${p.nombre}: ${oficios} en ${zona}`;
  const ruta = rutaPrincipalDe(p);
  return meta({
    titulo,
    descripcion: descripcionFicha(p),
    ruta,
    tipo: "profile",
    noindex: !esFichaIndexable(p),
    // Vista previa con la foto, el logo y los datos del proveedor ([slug]/opengraph-image.tsx), no la general del sitio.
    imagen: { url: `${ruta}/opengraph-image`, alt: `${p.nombre}, ${oficios.toLowerCase()} en ${zona}` },
  });
}
