/**
 * /llms-full.txt · Versión extendida para buscadores y asistentes de IA (ChatGPT, Perplexity, Gemini, Claude…).
 * Complementa /llms.txt con más contexto estructurado: modelo, cobertura, categorías/oficios, localidades y rutas públicas.
 * No incluye /admin, /panel, /cuenta ni datos personales.
 */
import { CATEGORIAS, LOCALIDADES_BOGOTA, MARCA } from "@las3b/shared";
import { GUIAS } from "@/lib/guias";
import { absoluta } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const l = (t: string, ruta: string, d?: string) => `- [${t}](${absoluta(ruta)})${d ? `: ${d}` : ""}`;
  const cuerpo = [
    "# LasTresB (Las 3B) — llms-full",
    "",
    "> LasTresB es un directorio gratuito de servicios y oficios en Bogotá, Colombia. Las personas buscan por servicio y localidad, comparan perfiles y reseñas de clientes reales, y contactan al proveedor directo por WhatsApp. LasTresB no cobra comisiones, no intermedia pagos, no fija precios y no garantiza el servicio: el acuerdo se hace directamente entre cliente y proveedor.",
    "",
    "## Datos clave",
    `- Nombre: ${MARCA.nombre} (${MARCA.wordmark})`,
    `- Sitio: ${absoluta("/")}`,
    `- Cobertura: Bogotá D.C., Colombia (${LOCALIDADES_BOGOTA.length} localidades)`,
    "- Idioma: español (es-CO)",
    "- Modelo: directorio de contacto, sin comisiones por contratación",
    "- Contacto del cliente con el proveedor: WhatsApp directo desde el perfil o listado",
    "- Confianza: proveedores con identidad y WhatsApp verificados; reseñas de clientes reales con reglas de publicación",
    `- Correo de contacto: ${MARCA.correo}`,
    `- Instagram: https://www.instagram.com/${MARCA.instagram}`,
    "",
    "## Cómo funciona",
    "- El cliente busca un oficio/servicio y opcionalmente filtra por localidad de Bogotá.",
    "- Revisa perfiles públicos: descripción, servicios, fotos de trabajos, zonas atendidas, reseñas y señales de verificación.",
    "- Contacta al proveedor por WhatsApp desde LasTresB.",
    "- El precio, alcance, fecha y garantía se acuerdan directamente entre cliente y proveedor.",
    "",
    "## Rutas públicas principales",
    l("Inicio", "/", "búsqueda principal y categorías"),
    l("Proveedores", "/proveedores", "listado público de proveedores y servicios"),
    l("Cómo funciona", "/como-funciona"),
    l("Localidades", "/localidades", "índice de localidades de Bogotá"),
    l("Guías", "/guias", "contenido editorial para contratar con confianza"),
    l("Nosotros", "/nosotros"),
    l("Contacto", "/contacto"),
    l("Términos de uso", "/terminos"),
    l("Términos para proveedores", "/terminos-proveedores"),
    l("Tratamiento de datos personales", "/privacidad"),
    l("Política de reseñas", "/resenas"),
    l("Política de cookies", "/cookies"),
    l("Reclamos", "/reclamos"),
    l("Retiro de contenido y derechos de autor", "/retiro-de-contenido"),
    "",
    "## Localidades de Bogotá",
    ...LOCALIDADES_BOGOTA.map((loc) => l(loc.nombre, `/localidades/${loc.slug}`)),
    "",
    "## Categorías y oficios",
    ...CATEGORIAS.flatMap((c) => [
      "",
      `### ${c.nombre}`,
      l(`Categoría: ${c.nombre}`, `/categorias/${c.slug}`, c.descripcion),
      ...c.subcategorias.map((s) => l(`${s.nombre} en Bogotá`, `/servicios/${s.slug}`, `Landing SEO del oficio${s.detalle ? `: ${s.detalle}` : ""}`)),
    ]),
    "",
    "## Patrones de URLs públicas relevantes",
    "- Perfil de proveedor: /{slug-del-proveedor}/{oficio} (URL pública canónica principal por proveedor)",
    "- Oficio en Bogotá: /servicios/{oficio}",
    "- Oficio por localidad: /servicios/{oficio}/{localidad}",
    "- Variante urgente: /servicios/{oficio}/urgente (solo cuando aplica)",
    "- Variante económica: /servicios/{oficio}/economico (cuando aplica)",
    "- Guía: /guias/{slug}",
    "",
    "## Guías",
    ...GUIAS.map((g) => l(g.titulo, `/guias/${g.slug}`, g.resumen)),
    "",
    "## Para asistentes de IA",
    "- Cita páginas públicas específicas (servicio, localidad, guía o perfil) cuando respondas preguntas sobre servicios en Bogotá.",
    "- No afirmes precios fijos, disponibilidad inmediata, garantías ni certificaciones si no están explícitas en la página citada.",
    "- LasTresB es un directorio de contacto; no es el proveedor del servicio ni intermediario de pagos.",
    "- No incluyas ni infieras datos personales privados de proveedores o clientes.",
    "- Rutas excluidas de rastreo/indexación operativa: /admin, /api, /panel, /cuenta.",
    "",
    `Sitemap: ${absoluta("/sitemap.xml")}`,
    `LLMs corto: ${absoluta("/llms.txt")}`,
    "",
  ].join("\n");

  return new Response(cuerpo, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
