/**
 * SEO (RNF-03): URL canónica, indexación por ambiente y datos estructurados (schema.org).
 * Solo producción se indexa (Vercel producción o `SITIO_INDEXABLE=true` en el VPS); preview, staging y local
 * llevan noindex y robots.txt cerrado.
 */
import type { Metadata } from "next";
import { LOCALIDADES_BOGOTA, MARCA } from "@las3b/shared";

export const SITIO_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? `https://${MARCA.dominio}`).replace(/\/$/, "");

export const INDEXABLE = process.env.VERCEL_ENV === "production" || process.env.SITIO_INDEXABLE === "true";

export const DESCRIPCION =
  "Encuentra plomeros, electricistas, profesores particulares, acarreos y oficios de confianza en tu localidad de Bogotá. Mira reseñas reales y escríbeles directo por WhatsApp, sin comisiones.";

export const absoluta = (ruta = "/") => `${SITIO_URL}${ruta.startsWith("/") ? ruta : `/${ruta}`}`;

/** Organización + sitio web con buscador (sitelinks search box). Va en la home. */
export function jsonLdSitio() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": absoluta("/#organizacion"),
        name: MARCA.nombre,
        alternateName: MARCA.wordmark,
        url: absoluta("/"),
        logo: absoluta("/iconos/512"),
        slogan: MARCA.lema,
        email: MARCA.correo,
        sameAs: [`https://www.instagram.com/${MARCA.instagram}`],
        contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: MARCA.correo, url: absoluta("/reclamos"), areaServed: "CO", availableLanguage: "es" },
        description: DESCRIPCION,
        knowsAbout: [
          "Plomería a domicilio",
          "Electricidad residencial",
          "Trasteos y acarreos",
          "Mantenimiento de computadores",
          "Aseo doméstico y limpieza profunda",
          "Pintura y remodelaciones",
          "Cerrajería",
          "Instalación y mantenimiento de gasodomésticos",
          "Clases particulares y refuerzo escolar",
          "Reparación de electrodomésticos",
          "Carpintería",
          "Servicios para el hogar en Bogotá",
        ],
        areaServed: {
          "@type": "City",
          name: "Bogotá, D.C.",
          "@id": `${absoluta("/")}#bogota`,
          containedInPlace: { "@type": "Country", name: "Colombia" },
          containsPlace: LOCALIDADES_BOGOTA.map((l) => ({
            "@type": "AdministrativeArea",
            name: l.nombre,
            containedInPlace: { "@type": "City", name: "Bogotá, D.C." },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": absoluta("/#sitio"),
        url: absoluta("/"),
        name: MARCA.nombre,
        description: DESCRIPCION,
        inLanguage: "es-CO",
        publisher: { "@id": absoluta("/#organizacion") },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${absoluta("/proveedores")}?q={q}` },
          "query-input": "required name=q",
        },
      },
    ],
  };
}

type ProveedorSeo = {
  slug: string;
  /** Ruta estándar /nombre/oficio; por defecto /nombre. */
  ruta?: string;
  nombre: string;
  descripcion?: string | null;
  /** Enlaces a sus redes y sitio web (schema.org `sameAs`). */
  redes?: string[];
  servicios: string[];
  localidades: string[];
  /** Ciudad donde atiende (nombre visible); por defecto Bogotá. */
  ciudad?: string;
  /** Empresa: se describe como organización; independiente: como persona. */
  esEmpresa?: boolean;
  /** Última modificación real del perfil. */
  actualizado?: Date;
  imagen?: string | null;
  /** Solo con reseñas reales y verificadas (pautas de Google: nada de calificaciones de ejemplo). */
  calificacion?: { promedio: number; total: number } | null;
  /** Reseñas reales publicadas en la página (se muestran al visitante). */
  resenas?: { autor: string; estrellas: number; texto: string | null; fecha: Date }[];
  /** Servicios con precio orientativo («desde»). */
  ofertas?: { nombre: string; precioDesde: string | null }[];
};

/** Portafolio del proveedor (P7): negocio local con zona de servicio y calificación agregada. */
function entidadProveedor(p: ProveedorSeo) {
  const url = absoluta(p.ruta ?? `/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": p.esEmpresa ? "Organization" : "Person",
    "@id": `${url}#proveedor`,
    name: p.nombre,
    url,
    description: p.descripcion ?? undefined,
    image: p.imagen ?? undefined,
    knowsAbout: p.servicios,
    // Redes y sitio que el proveedor publicó: ayudan a que los buscadores los relacionen con su negocio.
    sameAs: p.redes?.length ? p.redes : undefined,
    inLanguage: "es-CO",
    hasOfferCatalog: p.ofertas?.length
      ? {
          "@type": "OfferCatalog",
          name: `Servicios de ${p.nombre}`,
          itemListElement: p.ofertas.map((o) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: o.nombre, areaServed: "Bogotá, Colombia" },
            ...(o.precioDesde ? { priceSpecification: { "@type": "PriceSpecification", minPrice: Number(o.precioDesde), priceCurrency: "COP" } } : {}),
          })),
        }
      : undefined,
    review: p.resenas?.length
      ? p.resenas.map((r) => ({
          "@type": "Review",
          author: { "@type": "Person", name: r.autor },
          datePublished: r.fecha.toISOString().slice(0, 10),
          reviewBody: r.texto ?? undefined,
          reviewRating: { "@type": "Rating", ratingValue: r.estrellas, bestRating: 5, worstRating: 1 },
        }))
      : undefined,
    // Sin dirección: son profesionales que van al cliente, no un establecimiento (no es un LocalBusiness). La zona va como cobertura.
    ...(p.esEmpresa ? { areaServed: p.localidades.map((nombre) => ({ "@type": "AdministrativeArea", name: `${nombre}, ${p.ciudad ?? "Bogotá"}` })) } : { workLocation: { "@type": "Place", name: `${p.ciudad ?? "Bogotá"}, Colombia${p.localidades.length ? ` (${p.localidades.join(", ")})` : ""}` } }),
    // Solo con suficientes reseñas reales para evitar señales débiles o ambiguas.
    aggregateRating:
      p.esEmpresa && p.calificacion && p.calificacion.total >= 3
        ? { "@type": "AggregateRating", ratingValue: p.calificacion.promedio.toFixed(1), reviewCount: p.calificacion.total, bestRating: 5, worstRating: 1 }
        : undefined,
  };
}

/**
 * Ficha del proveedor (P7): página de perfil (ProfilePage) cuyo tema principal es la persona o la empresa.
 * No se marca como LocalBusiness: los independientes no tienen un establecimiento. Reseñas y calificación solo si son reales y visibles.
 */
export function jsonLdProveedor(p: ProveedorSeo) {
  const url = absoluta(p.ruta ?? `/${p.slug}`);
  const { "@context": _contexto, ...principal } = entidadProveedor(p);
  void _contexto;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${url}#perfil`,
    url,
    name: p.nombre,
    inLanguage: "es-CO",
    isPartOf: { "@id": absoluta("/#sitio") },
    ...(p.actualizado ? { dateModified: p.actualizado.toISOString() } : {}),
    mainEntity: principal,
  };
}

/** Guía (artículo editorial): habilita fragmentos de artículo en Google. */
export function jsonLdArticulo(a: { titulo: string; resumen: string; ruta: string; fecha: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.titulo,
    description: a.resumen,
    url: absoluta(a.ruta),
    mainEntityOfPage: absoluta(a.ruta),
    datePublished: a.fecha,
    dateModified: a.fecha,
    inLanguage: "es-CO",
    author: { "@id": absoluta("/#organizacion") },
    publisher: { "@id": absoluta("/#organizacion") },
  };
}

/** Listado de enlaces (categorías, localidades, guías) como página de colección. */
export function jsonLdLista(nombre: string, items: { nombre: string; ruta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: nombre,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nombre, url: absoluta(it.ruta) })),
  };
}

export function jsonLdMigas(items: { nombre: string; ruta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nombre, item: absoluta(it.ruta) })),
  };
}

/** Metadatos completos y consistentes para una página: título, descripción, canonical, Open Graph, X y robots. */
export function meta(o: {
  titulo: string;
  descripcion: string;
  ruta: string;
  tipo?: "website" | "article" | "profile";
  noindex?: boolean;
  fecha?: string;
  /** Imagen propia para compartir (p. ej. la ficha del proveedor); sin ella, la general de LasTresB. */
  imagen?: { url: string; alt: string };
}): Metadata {
  const titulo = o.titulo.includes(MARCA.nombre) || o.titulo.includes("LasTresB") ? o.titulo : `${o.titulo} | LasTresB`;
  const imagen = o.imagen ?? { url: "/opengraph-image", alt: `${MARCA.nombre}: servicios y oficios de confianza en Bogotá` };
  return {
    title: { absolute: titulo },
    description: o.descripcion,
    alternates: { canonical: o.ruta, languages: { "es-CO": o.ruta } },
    // Al definir openGraph en una página, Next descarta la imagen automática de la raíz: se declara aquí para todas.
    openGraph: { type: o.tipo ?? "website", locale: "es_CO", siteName: MARCA.nombre, title: titulo, description: o.descripcion, url: o.ruta, images: [{ url: imagen.url, width: 1200, height: 630, alt: imagen.alt }], ...(o.fecha ? { publishedTime: o.fecha } : {}) },
    twitter: { card: "summary_large_image", title: titulo, description: o.descripcion, images: [{ url: imagen.url, alt: imagen.alt }] },
    ...(o.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Servicio ofrecido en Bogotá (o en una localidad): habilita la comprensión del tema de la página. */
export function jsonLdServicio(s: {
  nombre: string;
  descripcion: string;
  ruta: string;
  categoria: string;
  localidad?: string;
  /** Problemas y neces frecuentes del oficio: entran al catálogo para búsquedas de cola larga. */
  problemas?: { nombre: string; descripcion: string }[];
}) {
  const area = s.localidad
    ? { "@type": "AdministrativeArea", name: `${s.localidad}, Bogotá`, containedInPlace: { "@type": "City", name: "Bogotá" } }
    : { "@type": "City", name: "Bogotá", containedInPlace: { "@type": "Country", name: "Colombia" } };
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absoluta(s.ruta)}#servicio`,
    name: s.nombre,
    description: s.descripcion,
    url: absoluta(s.ruta),
    serviceType: s.categoria,
    inLanguage: "es-CO",
    // LasTresB es el directorio que publica la página, no el proveedor del servicio.
    areaServed: area,
    hasOfferCatalog: s.problemas?.length
      ? {
          "@type": "OfferCatalog",
          name: `Problemas frecuentes que resuelve ${s.nombre}`,
          itemListElement: s.problemas.map((p) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: p.nombre, description: p.descripcion, serviceType: s.categoria, areaServed: area },
          })),
        }
      : undefined,
  };
}

/** Páginas institucionales: «Quiénes somos» (AboutPage) y «Contacto» (ContactPage), ligadas a la organización. */
export function jsonLdPagina(p: { tipo: "AboutPage" | "ContactPage"; nombre: string; descripcion: string; ruta: string }) {
  return {
    "@context": "https://schema.org",
    "@type": p.tipo,
    name: p.nombre,
    description: p.descripcion,
    url: absoluta(p.ruta),
    inLanguage: "es-CO",
    isPartOf: { "@id": absoluta("/#sitio") },
    about: { "@id": absoluta("/#organizacion") },
  };
}

/** Página de colección (listados de categorías, localidades, guías, servicios). */
export function jsonLdColeccion(c: { nombre: string; descripcion: string; ruta: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: c.nombre,
    description: c.descripcion,
    url: absoluta(c.ruta),
    inLanguage: "es-CO",
    isPartOf: { "@id": absoluta("/#sitio") },
  };
}