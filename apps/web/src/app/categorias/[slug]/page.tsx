import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIAS, categoriaPorSlug } from "@las3b/shared";
import { BuscadorCategorias } from "@/components/categorias/Buscador";
import { FONDO_NEUTRO, FOTO_CATEGORIA, Icono, OficiosComoFiltro, TARJETA, TarjetaProveedores } from "@/components/categorias/Piezas";
import { Faq } from "@/components/Faq";
import { TarjetaResultado } from "@/components/TarjetaResultado";
import { TarjetaServicio } from "@/components/TarjetaServicio";
import { buscarProveedores, buscarServicios } from "@/lib/busqueda";
import { conteosPorCategoria } from "@/lib/publicacion";
import { JsonLd } from "@/components/JsonLd";
import { faqCategoria } from "@/lib/faqs";
import { absoluta, jsonLdMigas, meta } from "@/lib/seo";
import { telefonosPorSlugs } from "@/lib/telefonos";

/** Lista completa de oficios de una categoría (P2, CU-03). Mismo estilo que /categorias. Datos: CATEGORIAS de @las3b/shared. */
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export const dynamicParams = false;
/** Los servicios y proveedores cambian: la página se regenera cada 5 minutos (antes se congelaba al compilar). */
export const revalidate = 300;

export function generateStaticParams() {
  return CATEGORIAS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const categoria = categoriaPorSlug((await params).slug);
  if (!categoria) return {};
  const conFiltros = Object.keys(await searchParams).length > 0;
  // Sin filtros solo se indexa con oferta real: la misma cuenta de fichas indexables que usa el sitemap.
  const total = conFiltros ? 1 : ((await conteosPorCategoria().catch(() => [])).find((c) => c.categoria === categoria.slug)?.total ?? 0);
  return meta({
    titulo: `${categoria.nombre} en Bogotá: proveedores verificados`,
    // Cola de contacto: la versión más completa que quepa en la descripción (~160 caracteres).
    descripcion: `${categoria.descripcion}.${
      [
        " Proveedores verificados en Bogotá: compara reseñas y contáctalos por WhatsApp o llamada, sin comisiones.",
        " Proveedores verificados en Bogotá: contáctalos por WhatsApp o llamada, sin comisiones.",
        " Proveedores verificados en Bogotá por WhatsApp, sin comisiones.",
        " Proveedores verificados en Bogotá.",
      ].find((cola) => `${categoria.descripcion}.${cola}`.length <= 160) ?? ""
    }`,
    // Las variantes con ?localidad= (o cualquier filtro) no se indexan: canonical siempre a la ruta limpia.
    ruta: `/categorias/${categoria.slug}`,
    noindex: conFiltros || total === 0,
  });
}

export default async function Categoria({ params, searchParams }: Props) {
  const categoria = categoriaPorSlug((await params).slug);
  if (!categoria) notFound();

  // Parámetros de filtro (localidad, orden, etc.)
  const sp = await searchParams;
  const localidad = uno(sp.localidad);

  // Servicios y proveedores reales de la categoría (incluye todos sus oficios). Si la base falla, la página sigue con los oficios.
  let sinBase = false;
  const vacio = { items: [], total: 0, pagina: 1, porPagina: 6, categoriaNombre: categoria.nombre };
  const [servicios, proveedoresCat] = await Promise.all([
    buscarServicios({ categoria: categoria.slug, localidad }).then((r) => ({ ...r, items: r.items.slice(0, 6) })),
    buscarProveedores({ categoria: categoria.slug, localidad }).then((r) => ({ ...r, items: r.items.slice(0, 6) })),
  ]).catch((e) => {
    sinBase = true;
    console.warn("[categoria] No se pudieron leer los proveedores:", e instanceof Error ? e.message : e);
    return [vacio, vacio] as const;
  });

  // Teléfonos del listado solo para el botón «Llamar»; no se exponen en la API ni en datos estructurados.
  const telefonos = await telefonosPorSlugs([
    ...servicios.items.map((s) => s.proveedor.slug),
    ...proveedoresCat.items.map((r) => r.slug),
  ]).catch((): Record<string, string> => ({}));
  const ruta = `/categorias/${categoria.slug}`;
  const hayMenores = categoria.subcategorias.some((s) => s.exigeInsigniaMenores);
  const hayRut = categoria.subcategorias.some((s) => s.exigeRutDesdeAlta);
  const lista = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${categoria.nombre} en Bogotá`,
    itemListElement: categoria.subcategorias.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.nombre, url: absoluta(`/servicios/${s.slug}`) })),
  };

  return (
    <div className={FONDO_NEUTRO}>
      <JsonLd datos={jsonLdMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Proveedores", ruta: "/proveedores" }, { nombre: categoria.nombre, ruta }])} />
      <JsonLd datos={lista} />

      <main className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 pb-10 pt-2 sm:px-6 md:gap-8 md:pt-8">
        <nav aria-label="Migas de pan" className="text-sm text-gris">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li><Link href="/" className="inline-flex min-h-11 items-center hover:underline">Inicio</Link></li>
            <li aria-hidden="true">›</li>
            <li><Link href="/#categorias" className="inline-flex min-h-11 items-center hover:underline">Categorías</Link></li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="text-tinta">{categoria.nombre}</li>
          </ol>
        </nav>

        {/* Cabecera visual: la foto del mosaico (si existe) y un resumen corto; el título y los oficios siguen siendo el acceso principal. */}
        <header className="relative isolate mx-auto flex w-full flex-col items-start gap-3 overflow-hidden rounded-[26px] border border-borde-suave bg-white p-5 sm:p-7 md:flex-row md:items-center md:gap-6">
          {FOTO_CATEGORIA[categoria.slug] && (
            <>
              <Image src={FOTO_CATEGORIA[categoria.slug]!} alt="" fill priority sizes="(min-width: 768px) 40vw, 100vw" className="-z-20 object-cover" />
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#FFFFFF_0%,#FFFFFF_45%,rgba(255,255,255,.82)_100%)]" />
            </>
          )}
          <Icono icono={categoria.icono} className="size-14" />
          <div className="flex max-w-[760px] flex-col gap-1.5">
            <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.8px] md:text-[38px] md:tracking-[-1.2px]">{categoria.nombre}</h1>
            <p className="text-[15px] leading-normal text-tinta-2 md:text-base">{categoria.descripcion}. Aquí ves los oficios de esta categoría, quién los ofrece y cómo contactarlo directo.</p>
          </div>
        </header>

        <BuscadorCategorias />

        {/* Primero el camino: elegir un oficio lleva directo a los resultados de /proveedores con ese filtro. */}
        <section className={`${TARJETA} p-5 md:p-6`}>
          <OficiosComoFiltro c={categoria} />
        </section>

        {/* 1 · Lo que hay ahora: servicios reales de proveedores en esta categoría. */}
        <section aria-labelledby="titulo-servicios" className="flex flex-col gap-4 border-t border-borde-suave pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="titulo-servicios" className="font-display text-2xl font-bold">Servicios de {categoria.nombre}</h2>
            {servicios.total > servicios.items.length && <Link href={`/proveedores?categoria=${categoria.slug}`} className="text-sm font-semibold text-verde underline">Ver los {servicios.total} servicios</Link>}
          </div>
          {servicios.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {servicios.items.map((s) => <TarjetaServicio key={s.id} s={s} telefono={telefonos[s.proveedor.slug]} origen="categoria" />)}
            </div>
          ) : (
            <p className={`${TARJETA} p-5 text-[15px] leading-normal text-tinta-2`}>
              {sinBase ? "No pudimos cargar los servicios en este momento. Intenta de nuevo en un rato." : "Aún no hay servicios publicados en esta categoría. "}
              {!sinBase && <Link href="/ingreso" className="font-semibold text-verde underline">ofrece el tuyo gratis</Link>}
            </p>
          )}
        </section>

        {/* 2 · Quién los presta. */}
        {proveedoresCat.items.length > 0 && (
          <section aria-labelledby="titulo-proveedores" className="flex flex-col gap-4 border-t border-borde-suave pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="titulo-proveedores" className="font-display text-2xl font-bold">Proveedores</h2>
              {proveedoresCat.total > proveedoresCat.items.length && <Link href={`/proveedores?categoria=${categoria.slug}&vista=proveedores`} className="text-sm font-semibold text-verde underline">Ver los {proveedoresCat.total} proveedores</Link>}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {proveedoresCat.items.map((r) => <TarjetaResultado key={r.slug} r={r} telefono={telefonos[r.slug]} origen="categoria" />)}
            </div>
          </section>
        )}

        {(hayMenores || hayRut) && (
          <p className="text-sm leading-normal text-gris">
            {hayMenores && "Quienes trabajan con menores tienen verificación de antecedentes (Ley 1918). "}
            {hayRut && "En servicios de mayor riesgo solo aparecen proveedores con RUT verificado."}
          </p>
        )}

        <TarjetaProveedores />

        <Link href="/#categorias" className="flex h-12 items-center justify-center self-start rounded-lg border-2 border-tinta px-6 text-base font-semibold text-tinta max-sm:self-stretch">Volver a categorías</Link>
      </main>
      <Faq preguntas={faqCategoria(categoria)} lateral />
    </div>
  );
}