import Link from "next/link";
import { BARRIOS_PRINCIPALES, LOCALIDADES_BOGOTA, rutaPrincipalProveedor, type CategoriaPadre, type LocalidadSlug, type Subcategoria } from "@las3b/shared";
import { Faq } from "@/components/Faq";
import { JsonLd } from "@/components/JsonLd";
import { TarjetaResultado } from "@/components/TarjetaResultado";
import type { PaginaResultados } from "@/lib/busqueda";
import { GUIAS } from "@/lib/guias";
import { jsonLdLista, jsonLdMigas, jsonLdServicio } from "@/lib/seo";
import { AVISO_GAS, AVISO_MENSAJERIA, capitalizar, descripcionProblema, introduccion, preguntas, titularLanding, type Variante } from "@/lib/seo-servicios";

const numero = new Intl.NumberFormat("es-CO");

function IconoCheck() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 flex-none">
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  );
}

/**
 * Landing de especialidad de un oficio (P2/CU-03). Aplica a TODAS las subcategorías del catálogo:
 * hero de dos columnas, trabajos concretos, especialistas reales, tres pasos y FAQ con su JSON-LD.
 * El texto sale de packages/shared; cuando un oficio no tiene `problemasDetallados`, se usa su
 * jerga de búsqueda con una descripción natural. Nada privado (regla 1) y sin rutas nuevas.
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
  disponibles,
  telefonos,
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
  disponibles: number;
  telefonos: Record<string, string>;
}) {
  const sufijo = variante === "base" || variante === "localidad" ? "" : `/${variante}`;
  const ruta = variante === "localidad" ? `/servicios/${sub.slug}/${localidad!.slug}` : `/servicios/${sub.slug}${sufijo}`;
  const titulo = titularLanding(sub, variante, localidad?.nombre);
  const donde = localidad?.nombre ?? "Bogotá";
  const barrios = localidad ? BARRIOS_PRINCIPALES[localidad.slug as LocalidadSlug] ?? [] : [];
  const afines = padre.subcategorias.filter((s) => s.slug !== sub.slug).slice(0, 8);
  const guias = GUIAS.filter((g) => !g.categoria || g.categoria === padre.slug).slice(0, 3);
  const buscar = `/proveedores?categoria=${sub.slug}${localidad ? `&localidad=${localidad.slug}` : ""}`;
  const enlace = "inline-flex min-h-11 items-center text-[15px] text-verde hover:text-verde-oscuro";
  const nombres = (slugs: string[]) => slugs.map((s) => LOCALIDADES_BOGOTA.find((l) => l.slug === s)).filter((l): l is NonNullable<typeof l> => Boolean(l));
  const detalles = sub.problemasDetallados ?? [];
  // Los oficios principales traen textos propios; los demás caen a problemas/relacionadas en píldoras.
  const problemas = detalles.length
    ? detalles.map((p) => ({ nombre: capitalizar(p.titulo), descripcion: p.descripcion }))
    : [...new Set([...sub.seo.problemas, ...sub.seo.relacionadas])].map((nombre) => ({ nombre: capitalizar(nombre), descripcion: descripcionProblema(sub, nombre) }));
  const descripcionesDetalladas = new Map(detalles.map((p) => [capitalizar(p.titulo), p.descripcion]));
  // El catálogo del schema conserva los textos redactados y suma la cola larga de sinónimos con el texto de respaldo.
  const catalogo = [...new Set([...detalles.map((p) => capitalizar(p.titulo)), ...sub.seo.problemas.map(capitalizar), ...sub.seo.relacionadas.map(capitalizar)])]
    .slice(0, 12)
    .map((nombre) => ({ nombre, descripcion: descripcionesDetalladas.get(nombre) ?? descripcionProblema(sub, nombre) }));
  const trabajo = problemas.slice(0, 6);
  const promesas = problemas.slice(0, 5);

  const migas = [
    { nombre: "Inicio", ruta: "/" },
    { nombre: "Servicios", ruta: "/proveedores" },
    { nombre: sub.nombre, ruta: `/servicios/${sub.slug}` },
    ...(variante === "localidad" ? [{ nombre: localidad!.nombre, ruta }] : variante === "base" ? [] : [{ nombre: variante === "urgente" ? "Urgente" : "Económico", ruta }]),
  ];

  const opciones = [
    variante !== "base" && <li key="base"><Link href={`/servicios/${sub.slug}`} className={`${enlace} font-semibold`}>{sub.nombre} en toda Bogotá</Link></li>,
    variante !== "urgente" && variantesPublicadas.urgente && <li key="urgente"><Link href={`/servicios/${sub.slug}/urgente`} className={enlace}>Urgente / 24 horas</Link></li>,
    variante !== "economico" && variantesPublicadas.economico && <li key="economico"><Link href={`/servicios/${sub.slug}/economico`} className={enlace}>Los más económicos</Link></li>,
    ...nombres(localidadesFuertes).filter((l) => l.slug !== localidad?.slug).map((l) => <li key={l.slug}><Link href={`/servicios/${sub.slug}/${l.slug}`} className={enlace}>{sub.nombre} en {l.nombre}</Link></li>),
  ].filter(Boolean);

  const garantias = [
    "Contacto directo por WhatsApp",
    "Sin comisiones ni intermediarios",
    `Cobertura en ${donde}`,
  ];
  const pasos = [
    { titulo: "Elige el especialista", texto: "Compara perfiles, reseñas de clientes reales y el precio que cada uno publica." },
    { titulo: "Escríbele por WhatsApp o llámalo", texto: "Cuéntale qué necesitas y confirma disponibilidad, precio y fecha directo con él." },
    { titulo: "Acuerda el trabajo sin comisiones", texto: "Lo que pagas va completo al proveedor. LasTresB no cobra por contactarlo." },
  ];
  const actualizacion = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric" }).format(new Date());

  return (
    <>
      <JsonLd datos={jsonLdMigas(migas)} />
      <JsonLd datos={jsonLdServicio({ nombre: titulo, descripcion: sub.seo.intro, ruta, categoria: padre.nombre, localidad: localidad?.nombre, problemas: catalogo })} />
      {resultado.items.length > 0 && <JsonLd datos={jsonLdLista(titulo, resultado.items.map((r) => ({ nombre: r.nombre, ruta: rutaPrincipalProveedor(r.slug, r.servicios, r.oficioPrincipal) })))} />}

      <main className="bg-crema">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6">
          <nav aria-label="Migas de pan" className="pt-5 text-sm text-gris">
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
            <aside role="alert" className="mt-3 rounded-[18px] border-2 border-ladrillo bg-ladrillo-suave p-4 text-[15px] font-semibold leading-normal text-ladrillo-oscuro">
              {AVISO_GAS}
            </aside>
          )}

          {/* 1 · Hero de dos columnas: promesa a la izquierda, prueba concreta a la derecha. */}
          <section aria-labelledby="titulo-landing" className="grid items-start gap-7 pb-9 pt-4 sm:pb-12 sm:pt-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-10">
            <div className="flex flex-col gap-4">
              <span className="self-start rounded-full bg-verde-claro px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-verde-oscuro">
                {sub.nombre} · Bogotá
              </span>
              <h1 id="titulo-landing" className="text-balance font-display text-[34px] font-extrabold leading-[1.06] tracking-[-1px] text-tinta sm:text-[46px] sm:tracking-[-1.5px]">
                {titulo}
              </h1>
              <p className="max-w-[640px] text-[16px] leading-relaxed text-tinta-2 sm:text-[18px]">
                {introduccion(sub, variante, localidad?.nombre, barrios)}
              </p>
              {sub.slug === "mensajeria" && (
                <p className="flex max-w-[640px] items-start gap-2 rounded-[14px] border border-verde/30 bg-white/70 px-3.5 py-2.5 text-[13px] font-semibold leading-snug text-verde-oscuro sm:text-[14px]">
                  <span aria-hidden="true" className="mt-0.5 flex-none text-verde"><IconoCheck /></span>
                  {AVISO_MENSAJERIA}
                </p>
              )}
              <div className="flex flex-wrap gap-2.5">
                <a href="#proveedores-disponibles" className="inline-flex h-12 items-center justify-center rounded-campo bg-ladrillo px-6 text-[15px] font-semibold text-white hover:bg-ladrillo-oscuro sm:text-base">
                  Ver especialistas disponibles
                </a>
                <Link href={buscar} className="inline-flex h-12 items-center justify-center rounded-campo border-2 border-tinta px-6 text-[15px] font-semibold text-tinta hover:bg-piedra sm:text-base">
                  Filtrar por localidad
                </Link>
              </div>
              <ul className="grid gap-2 pt-1 sm:grid-cols-3">
                {garantias.map((g) => (
                  <li key={g} className="flex items-start gap-2 text-[13px] font-medium leading-snug text-tinta-2 sm:text-[14px]">
                    <span aria-hidden="true" className="mt-0.5 flex-none text-verde"><IconoCheck /></span>
                    {g}
                  </li>
                ))}
              </ul>
              {disponibles > 0 && (
                <p className="text-[13px] leading-normal text-gris">
                  <span className="font-semibold text-verde-oscuro">{numero.format(disponibles)} {disponibles === 1 ? "especialista activo" : "especialistas activos"}</span>
                  {" · "}Cobertura en {donde} · Actualizado {actualizacion}
                </p>
              )}
            </div>

            <aside aria-labelledby="resolvemos" className="rounded-[24px] border border-[#1B2623]/12 bg-[#FFFDF9] p-5 shadow-[0_10px_36px_rgba(27,38,35,0.06)] sm:p-6">
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-gris">Lo que resolvemos</p>
              <h2 id="resolvemos" className="mt-1 font-display text-[22px] font-bold text-tinta sm:text-[26px]">{sub.nombre} en Bogotá</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {promesas.map((p) => (
                  <li key={p.nombre} className="flex items-start gap-2.5 text-[14px] leading-snug text-tinta sm:text-[15px]">
                    <span className="flex-none text-verde"><IconoCheck /></span>
                    {p.nombre}
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-borde-suave pt-3 text-[13px] leading-normal text-gris">
                Hablas directo con quien ofrece el servicio y acuerdas precio y fecha antes de empezar. Sin comisiones.
              </p>
            </aside>
          </section>

          {/* 2 · Trabajos concretos con respaldo natural para los oficios sin textos redactados. */}
          {trabajo.length > 0 && (
            <section aria-labelledby="trabajos" className="flex flex-col gap-4 border-t border-borde-suave py-9 sm:py-11">
              <div className="flex flex-col gap-1">
                <h2 id="trabajos" className="font-display text-[24px] font-bold sm:text-[28px]">Trabajos de {sub.nombre.toLowerCase()} que puedes solicitar</h2>
                <p className="max-w-[720px] text-[14px] leading-normal text-tinta-2 sm:text-[15px]">Problemas y necesidades que la gente resuelve con este oficio en Bogotá.</p>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {trabajo.map((p) => (
                  <li key={p.nombre} className="flex flex-col rounded-[18px] border border-[#1B2623]/12 bg-[#FFFDF9] p-4">
                    <h3 className="font-display text-[16px] font-bold leading-snug text-tinta">{p.nombre}</h3>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-tinta-2">{p.descripcion}</p>
                    <a href="#proveedores-disponibles" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-verde hover:text-verde-oscuro">Consultar especialistas →</a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 3 · Oferta real. El ancla antigua sigue funcionando para los enlaces del schema y del pie. */}
          <section id="proveedores-disponibles" aria-labelledby="disponibles" className="flex scroll-mt-24 flex-col gap-4 border-t border-borde-suave py-9 sm:py-11">
            <span id="lista-proveedores" aria-hidden="true" className="block scroll-mt-24" />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="disponibles" className="font-display text-[24px] font-bold sm:text-[28px]">Especialistas disponibles en {donde}</h2>
              <p className="text-[14px] font-semibold text-verde-oscuro">
                {numero.format(disponibles)} {disponibles === 1 ? "especialista" : "especialistas"}
              </p>
            </div>
            {disponibles > 0 && resultado.items.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {resultado.items.map((r) => <TarjetaResultado key={r.slug} r={r} telefono={telefonos[r.slug]} origen="servicio" />)}
              </div>
            ) : (
              <div className="flex flex-col gap-3 rounded-[24px] border border-borde bg-white p-5 sm:p-6">
                <h3 className="font-display text-xl font-bold">Aún no hay especialistas publicados en {donde}</h3>
                <p className="max-w-[720px] text-[15px] leading-normal text-tinta-2">
                  Estamos sumando proveedores. Mientras tanto, puedes ver oficios relacionados o, si ofreces este servicio, crear tu página gratis.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href="/ingreso" className="inline-flex h-11 items-center rounded-campo bg-tinta px-5 text-[14px] font-semibold text-white">Ofrecer este servicio</Link>
                  {afines.slice(0, 4).map((s) => (
                    <Link key={s.slug} href={`/servicios/${s.slug}`} className="inline-flex h-11 items-center rounded-campo border border-borde bg-crema px-4 text-[14px] font-semibold text-tinta hover:border-verde hover:text-verde-oscuro">
                      {s.nombre}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {resultado.total > resultado.items.length && (
              <Link href={buscar} className="inline-flex h-12 items-center justify-center self-start rounded-[14px] border-2 border-tinta px-6 text-[15px] font-semibold text-tinta">
                Ver los {resultado.total} proveedores
              </Link>
            )}
          </section>

          {/* 4 · Recorrido en tres pasos; el FAQ y su FAQPage van al final de la página. */}
          <section aria-labelledby="pasos" className="border-t border-borde-suave py-9 sm:py-11">
            <h2 id="pasos" className="font-display text-[24px] font-bold sm:text-[28px]">Cómo funciona</h2>
            <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {pasos.map((p, i) => (
                <li key={p.titulo} className="flex gap-3 rounded-[18px] border border-[#1B2623]/12 bg-white p-4">
                  <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-full bg-verde-claro font-display text-[16px] font-bold text-verde-oscuro">{i + 1}</span>
                  <span className="flex flex-col gap-1">
                    <b className="font-display text-[16px] leading-snug text-tinta">{p.titulo}</b>
                    <span className="text-[13px] leading-relaxed text-tinta-2">{p.texto}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {(sub.exigeRutDesdeAlta || sub.exigeInsigniaMenores) && (
            <section aria-label="Verificaciones" className="mb-8 flex flex-col gap-1.5 rounded-[18px] border border-borde-suave bg-white p-4 text-[15px] leading-normal text-tinta-2">
              {sub.exigeRutDesdeAlta && <p>En servicios de mayor riesgo solo aparecen proveedores con RUT verificado.</p>}
              {sub.exigeInsigniaMenores && <p>Los proveedores que trabajan con menores tienen verificación de antecedentes (Ley 1918).</p>}
            </section>
          )}

          {opciones.length > 0 && (
            <section aria-labelledby="otras-paginas" className="flex flex-col gap-2 border-t border-borde-suave py-7">
              <h2 id="otras-paginas" className="font-display text-xl font-bold">Más opciones de {sub.nombre.toLowerCase()}</h2>
              <ul className="flex flex-wrap gap-x-5">{opciones}</ul>
            </section>
          )}

          <section aria-labelledby="afines" className="flex flex-col gap-2 border-t border-borde-suave py-7">
            <h2 id="afines" className="font-display text-xl font-bold">Otros oficios de {padre.nombre}</h2>
            <ul className="flex flex-wrap gap-x-5">
              {afines.map((s) => <li key={s.slug}><Link href={`/servicios/${s.slug}`} className={enlace}>{s.nombre}</Link></li>)}
              <li><Link href={`/categorias/${padre.slug}`} className={`${enlace} font-semibold`}>Ver toda la categoría {padre.nombre}</Link></li>
            </ul>
          </section>

          {guias.length > 0 && (
            <section aria-labelledby="guias" className="flex flex-col gap-2 border-t border-borde-suave py-7">
              <h2 id="guias" className="font-display text-xl font-bold">Antes de contratar</h2>
              <ul className="flex flex-col">{guias.map((g) => <li key={g.slug}><Link href={`/guias/${g.slug}`} className={enlace}>{g.titulo}</Link></li>)}</ul>
            </section>
          )}
        </div>
      </main>
      <Faq preguntas={preguntas(sub, { localidad: localidad?.nombre, precios, urgente: variante === "urgente" })} />
    </>
  );
}
