import { urlPublica } from "@/lib/almacenamiento";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { CIUDADES, MARCA, oficioPrincipal, rutaProveedor, segmentoOficio } from "@las3b/shared";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { FAQ_PORTAFOLIO } from "@/lib/faqs";
import { perfilDemo, RECOMENDADOS_DEMO } from "@/lib/demo";
import { PerfilProveedor } from "@/components/PerfilProveedor";
import { obtenerPortafolioCompleto } from "@/lib/portafolio-completo";
import { metadatosFicha, rutaPrincipalDe } from "@/lib/ficha-seo";
import { jsonLdMigas, jsonLdProveedor } from "@/lib/seo";

/**
 * P7 · Portafolio público del proveedor en lastresb.com.co/<slug> (RF-37 a RF-43, CU-04).
 * Diseño completo según docs/mockups/Perfil_web y Perfil_movil.
 */
type Props = { params: Promise<{ slug: string; oficio?: string }> };

/** Ruta estándar /nombre/oficio: la del oficio pedido o, en /nombre, la del oficio principal (las categorías llegan con él primero). */
const rutaEstandar = (slug: string, categorias: string[], oficio?: string) =>
  rutaProveedor(slug, oficio ? categorias.find((c) => segmentoOficio(c) === oficio) : oficioPrincipal(categorias, categorias[0]));

const resolver = cache(async (slug: string) => {
  // Los perfiles de ejemplo solo existen fuera de producción, igual que las tarjetas de muestra: en producción dan 404.
  const demo = process.env.NODE_ENV !== "production" ? RECOMENDADOS_DEMO.find((p) => p.slug === slug) : undefined;
  if (demo) return { tipo: "demo" as const, nombre: demo.nombre };
  return obtenerPortafolioCompleto(slug);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = await resolver(slug);

  // Canonical siempre a la URL principal del proveedor (también en /nombre/otro-oficio) y noindex si la ficha no es indexable: lib/ficha-seo.ts.
  if (r.tipo === "publicado") return metadatosFicha(r.proveedor);
  if (r.tipo === "demo" || r.tipo === "no_disponible") {
    return { title: r.nombre, robots: { index: false, follow: true } };
  }
  return {};
}

export default async function PortafolioProveedor({ params }: Props) {
  const { slug, oficio } = await params;
  const r = await resolver(slug);

  if (r.tipo === "redirigir") permanentRedirect(`/${r.slug}`);
  if (r.tipo === "no_existe") notFound();

  if (r.tipo === "no_disponible") {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="font-display text-4xl font-extrabold">{r.nombre}</h1>
        <p className="mt-3 text-lg text-tinta-2">
          Este proveedor no está disponible temporalmente.
        </p>
      </main>
    );
  }

  if (r.tipo === "demo") {
    return (
      <>
        <PerfilProveedor proveedor={perfilDemo(slug)!} />
        <Faq preguntas={FAQ_PORTAFOLIO} />
      </>
    );
  }

  const p = r.proveedor;
  // Un solo modelo de URL: /nombre/oficio. /nombre y los oficios que el proveedor no tiene van (301) al estándar.
  const estandar = rutaEstandar(p.slug, p.categorias, oficio);
  if (estandar !== (oficio ? `/${p.slug}/${oficio}` : `/${p.slug}`)) permanentRedirect(estandar);
  // El schema y las migas describen la URL principal (la misma del canonical), aunque se entre por la de otro oficio.
  const principal = rutaPrincipalDe(p);
  return (
    <>
      <JsonLd
        datos={jsonLdProveedor({
          slug: p.slug,
          ruta: principal,
          nombre: p.nombre,
          esEmpresa: p.esEmpresa,
          actualizado: p.actualizado,
          descripcion: p.presentacion,
          imagen: p.fotoPerfil ?? (p.fotos[0] ? urlPublica(p.fotos[0].rutaMiniatura ?? p.fotos[0].ruta) : null),
          redes: Object.values(p.redes),
          servicios: p.categorias,
          localidades: p.localidades,
          ciudad: CIUDADES[p.ciudad].nombre,
          calificacion: { promedio: p.promedio, total: p.totalResenas },
          resenas: p.resenas.map((r) => ({ autor: r.nombreCliente, estrellas: r.estrellas, texto: r.comentario, fecha: r.creadoEn })),
          ofertas: p.servicios.map((s) => ({ nombre: s.nombre, precioDesde: s.precioDesde })),
        })}
      />
      <JsonLd
        datos={jsonLdMigas([
          { nombre: "Inicio", ruta: "/" },
          { nombre: p.nombre, ruta: principal },
        ])}
      />
      <PerfilProveedor proveedor={p} />
      <Faq preguntas={FAQ_PORTAFOLIO} />
    </>
  );
}