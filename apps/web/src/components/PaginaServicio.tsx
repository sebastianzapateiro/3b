import Link from "next/link";
import { BARRIOS_PRINCIPALES, LOCALIDADES_BOGOTA, type CategoriaPadre, type LocalidadSlug, type Subcategoria } from "@las3b/shared";
import { BotonCercanos } from "@/components/BotonCercanos";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { TarjetaResultado } from "@/components/TarjetaResultado";
import type { PaginaResultados } from "@/lib/busqueda";
import { GUIAS } from "@/lib/guias";
import { jsonLdLista, jsonLdMigas, jsonLdServicio } from "@/lib/seo";
import { AVISO_GAS, descripcionProblema, h1, introduccion, preguntas, type Variante } from "@/lib/seo-servicios";

/**
 * Página SEO de un oficio en Bogotá: general, por localidad, urgente o económica.
 * Contenido propio del oficio (packages/shared), proveedores reales y enlaces internos. Nada se inventa.
 */
export function PaginaServicio({
  sub,
  padre,
  variante,
  localidad,
  resultado,
  precios,
  localidadesFuertes,
  variantesPublicadas,
  suficiente,
}: {
  sub: Subcategoria;
  padre: CategoriaPadre;
  variante: Variante;
  localidad?: { nombre: string; slug: string };
  resultado: PaginaResultados;
  precios: number[];
  localidadesFuertes: string[];
  variantesPublicadas: { urgente: boolean; economico: boolean };
  suficiente: boolean;
}) {
  const sufijo = variante === "base" || variante === "localidad" ? "" : `/${variante}`;
  const ruta = variante === "localidad" ? `/servicios/${sub.slug}/${localidad!.slug}` : `/servicios/${sub.slug}${sufijo}`;
  const titulo = h1(sub, variante, localidad?.nombre);
  const barrios = localidad ? BARRIOS_PRINCIPALES[localidad.slug as LocalidadSlug] ?? [] : [];
  const afines = padre.subcategorias.filter((s) => s.slug !== sub.slug).slice(0, 8);
  const guias = GUIAS.filter((g) => !g.categoria || g.categoria === padre.slug).slice(0, 3);
  const buscar = `/proveedores?categoria=${sub.slug}${localidad ? `&localidad=${localidad.slug}` : ""}`;
  const enlace = "inline-flex min-h-11 items-center text-[15px] text-verde hover:text-verde-oscuro";
  const nombres = (slugs: string[]) => slugs.map((s) => LOCALIDADES_BOGOTA.find((l) => l.slug === s)).filter((l): l is NonNullable<typeof l> => Boolean(l));
  const detalles = sub.problemasDetallados ?? [];
  // Los oficios principales traen textos propios; los demás caen a problemas/relacionadas en píldoras.
  const problemas = detalles.length
    ? detalles.map((p) => ({ nombre: p.titulo, descripcion: p.descripcion }))
    : [...new Set([...sub.seo.problemas, ...sub.seo.relacionadas])].map((nombre) => ({ nombre, descripcion: descripcionProblema(sub, nombre) }));
  const descripcionesDetalladas = new Map(detalles.map((p) => [p.titulo, p.descripcion]));
  // El catálogo del schema conserva los textos redactados y suma la cola larga de sinónimos con el texto de respaldo.
  const catalogo = [...new Set([...detalles.map((p) => p.titulo), ...sub.seo.problemas, ...sub.seo.relacionadas])]
    .slice(0, 12)
    .map((nombre) => ({ nombre, descripcion: descripcionesDetalladas.get(nombre) ?? descripcionProblema(sub, nombre) }));

  const migas = [
    { nombre: "Inicio", ruta: "/" },
    { nombre: "Proveedores", ruta: "/proveedores" },
    { nombre: padre.nombre, ruta: `/categorias/${padre.slug}` },
    { nombre: sub.nombre, ruta: `/servicios/${sub.slug}` },
    ...(variante === "localidad" ? [{ nombre: localidad!.nombre, ruta }] : variante === "base" ? [] : [{ nombre: variante === "urgente" ? "Urgente" : "Económico", ruta }]),
  ];

  const opciones = [
    variante !== "base" && <li key="base"><Link href={`/servicios/${sub.slug}`} className={`${enlace} font-semibold`}>{sub.nombre} en toda Bogotá</Link></li>,
    variante !== "urgente" && variantesPublicadas.urgente && <li key="urgente"><Link href={`/servicios/${sub.slug}/urgente`} className={enlace}>Urgente / 24 horas</Link></li>,
    variante !== "economico" && variantesPublicadas.economico && <li key="economico"><Link href={`/servicios/${sub.slug}/economico`} className={enlace}>Los más económicos</Link></li>,
    ...nombres(localidadesFuertes).filter((l) => l.slug !== localidad?.slug).map((l) => <li key={l.slug}><Link href={`/servicios/${sub.slug}/${l.slug}`} className={enlace}>{sub.nombre} en {l.nombre}</Link></li>),
  ].filter(Boolean);

  return (
    <>
      <JsonLd datos={jsonLdMigas(migas)} />
      <JsonLd datos={jsonLdServicio({ nombre: titulo, descripcion: sub.seo.intro, ruta, categoria: padre.nombre, localidad: localidad?.nombre, problemas: catalogo })} />
      {resultado.items.length > 0 && <JsonLd datos={jsonLdLista(titulo, resultado.items.map((r) => ({ nombre: r.nombre, ruta: `/${r.slug}` })))} />}

      <main className="mx-auto flex max-w-[1000px] flex-col gap-7 px-5 pb-10 pt-2 sm:px-6 sm:pt-8">
        <nav aria-label="Migas de pan" className="text-sm text-gris">
          <ol className="flex flex-wrap items-center gap-x-2">
            {migas.map((m, i) => (
              <li key={m.ruta} className="flex items-center gap-x-2">
                {i > 0 && <span aria-hidden="true">›</span>}
                {i === migas.length - 1 ? <span aria-current="page" className="text-tinta">{m.nombre}</span> : <Link href={m.ruta} className="inline-flex min-h-11 items-center text-verde hover:text-verde-oscuro">{m.nombre}</Link>}
              </li>
            ))}
          </ol>
        </nav>

        {variante === "urgente" && sub.slug === "tecnico-de-gas" && (
          <aside role="alert" className="rounded-[18px] border-2 border-ladrillo bg-ladrillo-suave p-4 text-[15px] font-semibold leading-normal text-ladrillo-oscuro">
            {AVISO_GAS}
          </aside>
        )}

        <header className="flex flex-col gap-3">
          <h1 className="text-balance font-display text-[32px] font-extrabold leading-[1.08] tracking-[-1px] sm:text-5xl">{titulo}</h1>
          <p className="max-w-[720px] text-base leading-relaxed text-tinta-2 sm:text-lg">{introduccion(sub, variante, localidad?.nombre, barrios)}</p>
          {suficiente && (
            <div className="flex flex-wrap gap-2">
              <Link href={buscar} className="flex h-12 items-center rounded-campo bg-tinta px-6 text-base font-semibold text-white">Buscar y filtrar</Link>
              {variante === "base" && <BotonCercanos oficio={sub.slug} />}
              <Link href="/ingreso" className="flex h-12 items-center rounded-campo border-2 border-tinta px-6 text-base font-semibold text-tinta">Ofrezco este servicio</Link>
            </div>
          )}
        </header>

        {suficiente ? (
          <section id="lista-proveedores" aria-labelledby="proveedores" className="flex scroll-mt-24 flex-col gap-3">
            <h2 id="proveedores" className="font-display text-2xl font-bold">{variante === "economico" ? "Del precio más bajo al más alto" : "Proveedores verificados"}</h2>
            <div className="flex flex-col gap-3 sm:gap-4">
              {resultado.items.map((r) => <TarjetaResultado key={r.slug} r={r} />)}
              {resultado.total > resultado.items.length && <Link href={buscar} className="flex h-12 items-center justify-center rounded-[14px] border-2 border-tinta text-base font-semibold text-tinta">Ver los {resultado.total} proveedores</Link>}
            </div>
          </section>
        ) : (
          <section id="lista-proveedores" aria-labelledby="sin-proveedores" className="flex scroll-mt-24 flex-col gap-3">
            <h2 id="sin-proveedores" className="font-display text-2xl font-bold">Aún no tenemos proveedores para este servicio</h2>
            <p className="max-w-[640px] text-base leading-normal text-tinta-2">Estamos sumando proveedores. Cuéntanos qué necesitas o, si ofreces este servicio, inscríbete gratis.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/" className="flex h-12 items-center rounded-campo bg-tinta px-6 text-base font-semibold text-white">Cuéntanos qué necesitas</Link>
              <Link href="/ingreso" className="flex h-12 items-center rounded-campo border-2 border-tinta px-6 text-base font-semibold text-tinta">Ofrezco este servicio</Link>
            </div>
          </section>
        )}

        {problemas.length > 0 && (
          <section aria-labelledby="problemas-frecuentes" className="flex flex-col gap-3 border-t border-borde-suave pt-6">
            <div className="flex flex-col gap-1">
              <h2 id="problemas-frecuentes" className="font-display text-xl font-bold sm:text-2xl">Problemas frecuentes de {sub.nombre} que resolvemos en Bogotá</h2>
              <p className="max-w-[720px] text-xs leading-relaxed text-[#1B2623]/75 sm:text-sm">Hablas directo por WhatsApp o llamada con quien ofrece el servicio. LasTresB no cobra comisión.</p>
            </div>
            {detalles.length > 0 ? (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {problemas.map((p) => (
                  <li key={p.nombre} className="flex flex-col rounded-xl border border-[#1B2623]/12 bg-[#FFFDF9] p-3.5">
                    <h3 className="text-sm font-semibold text-[#1B2623]">{p.nombre}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#1B2623]/75">{p.descripcion}</p>
                    <Link href="#lista-proveedores" className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#0F6B5C] hover:underline">Consultar especialistas →</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {problemas.map((p) => (
                  <li key={p.nombre} className="inline-flex items-center rounded-full border border-[#1B2623]/12 bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#1B2623]/80">{p.nombre}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        {(sub.exigeRutDesdeAlta || sub.exigeInsigniaMenores) && (
          <section aria-label="Verificaciones" className="flex flex-col gap-1.5 rounded-[18px] border border-borde-suave bg-white p-4 text-[15px] leading-normal text-tinta-2">
            {sub.exigeRutDesdeAlta && <p>En servicios de mayor riesgo solo aparecen proveedores con RUT verificado.</p>}
            {sub.exigeInsigniaMenores && <p>Los proveedores que trabajan con menores tienen verificación de antecedentes (Ley 1918).</p>}
          </section>
        )}


        {opciones.length > 0 && (
          <section aria-labelledby="otras-paginas" className="flex flex-col gap-2">
            <h2 id="otras-paginas" className="font-display text-xl font-bold">Más opciones de {sub.nombre.toLowerCase()}</h2>
            <ul className="flex flex-wrap gap-x-5">{opciones}</ul>
          </section>
        )}

        <section aria-labelledby="afines" className="flex flex-col gap-2">
          <h2 id="afines" className="font-display text-xl font-bold">Otros oficios de {padre.nombre}</h2>
          <ul className="flex flex-wrap gap-x-5">
            {afines.map((s) => <li key={s.slug}><Link href={`/servicios/${s.slug}`} className={enlace}>{s.nombre}</Link></li>)}
            <li><Link href={`/categorias/${padre.slug}`} className={`${enlace} font-semibold`}>Ver toda la categoría {padre.nombre}</Link></li>
          </ul>
        </section>

        <section aria-labelledby="guias" className="flex flex-col gap-2">
          <h2 id="guias" className="font-display text-xl font-bold">Antes de contratar</h2>
          <ul className="flex flex-col">{guias.map((g) => <li key={g.slug}><Link href={`/guias/${g.slug}`} className={enlace}>{g.titulo}</Link></li>)}</ul>
        </section>
      </main>
      <Faq preguntas={preguntas(sub, { localidad: localidad?.nombre, precios, urgente: variante === "urgente" })} />
    </>
  );
}
