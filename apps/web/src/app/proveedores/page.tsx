import Link from "next/link";
import type { Metadata } from "next";
import { CIUDADES, LOCALIDADES_BOGOTA, LOCALIDADES_VECINAS, ZONAS_CARTAGENA, type LocalidadSlug } from "@las3b/shared";
import { Faq } from "@/components/Faq";
import { BandaConfianza } from "@/components/BandaConfianza";
import { AvisoWhatsApp } from "@/components/AvisoWhatsApp";
import { HojaFiltros, PanelFiltros } from "@/components/PanelFiltros";
import { CATEGORIAS, TODAS_LAS_SUBCATEGORIAS } from "@las3b/shared";
import { SelectorOrden } from "@/components/SelectorOrden";
import { TarjetaResultado } from "@/components/TarjetaResultado";
import { TarjetaServicio } from "@/components/TarjetaServicio";
import { PromoProveedores } from "@/components/PromoProveedores";
import { cookies } from "next/headers";
import { contieneServicioProhibido } from "@las3b/shared";
import { LOTE_LISTADO, buscarProveedores, buscarServicios, categoriaDeTexto, conteosDeFiltros, filtrosDesdeParams, type PaginaResultados, type PaginaServicios } from "@/lib/busqueda";
import { TOTAL_DEMO, proveedoresDemo, serviciosDemo } from "@/lib/demo-listado";
import { COOKIE_SOLICITUD, obtenerSolicitud } from "@/lib/solicitudes";
import { ETIQUETA_INSIGNIA, ORDENES, aplicaNinos, etiquetaTope, paramsDesdeValores, valoresDesdeParams, type ConteosFiltros, type Orden } from "@/lib/filtros";
import { FAQ_BUSCAR } from "@/lib/faqs";
import { JsonLd } from "@/components/JsonLd";
import { jsonLdLista, jsonLdMigas, meta } from "@/lib/seo";
import { telefonosPorSlugs } from "@/lib/telefonos";
import { intercalarPromocion } from "@/lib/promocion-listado";
import { BuscadorProveedores } from "@/components/BuscadorProveedores";


/**
 * Proveedores (P2, CU-01): todos los proveedores aprobados en cuadrícula, con filtros y búsqueda. Reemplaza a /buscar y a la portada de /categorias.
 * Mockups: docs/mockups/Resultados_web.dc.html y Resultados_movil.dc.html.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const sp = await searchParams;
  // La lista completa se indexa; las búsquedas con parámetros no.
  if (Object.keys(sp).length === 0) {
    return meta({
      titulo: "Proveedores y servicios de confianza en Bogotá",
      descripcion: "Plomeros, electricistas, profesores, instaladores y más: compara servicios, precios y reseñas reales, y escríbeles directo por WhatsApp. Sin comisiones.",
      ruta: "/proveedores",
    });
  }
  // Resultados filtrados: solo `noindex, follow`, SIN canonical. Un noindex con canonical hacia otra URL manda señales
  // contradictorias (Google lo desaconseja) y, además, la landing del oficio puede no existir. Los enlaces siguen contando.
  return {
    title: "Proveedores: resultados de búsqueda",
    robots: { index: false, follow: true },
  };
}

type Params = Record<string, string | string[] | undefined>;

const CONTEOS_VACIOS: ConteosFiltros = {
  insignias: { verificado: 0, formalizado: 0, certificado: 0, apto_menores: 0 },
  hoy: 0, h24: 0, visita: {}, conResenas: 0, cal4: 0, cal45: 0,
};

const UUID =/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const varios = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

const ETIQUETA_ORDEN: Record<Orden, string> = {
  relevancia: "Relevancia",
  recientes: "Más recientes",
  calificacion: "Mejor calificados",
  resenas: "Más reseñas",
  precio: "Menor precio",
};

export default async function Buscar({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const q = uno(sp.q);
  const localidad = uno(sp.localidad);
  const categoria = uno(sp.categoria);
  const orden = ORDENES.find((o) => o === uno(sp.orden));
  const params = new URLSearchParams();
  for (const [k, val] of Object.entries(sp)) for (const x of varios(val)) params.append(k, x);
  const { insignias, cal, visita, hoy, h24, tambien } = valoresDesdeParams(params);
  // De a 12; «Ver más» suma otros 12 (?mostrar=24, 36…).
  const mostrar = Math.min(240, Math.max(LOTE_LISTADO, Math.ceil((Number(uno(sp.mostrar)) || LOTE_LISTADO) / LOTE_LISTADO) * LOTE_LISTADO));
  // Solo en desarrollo: ?demo=1 muestra tarjetas de muestra (no toca la base).
  const enDesarrollo = process.env.NODE_ENV !== "production";
  const demo = enDesarrollo && uno(sp.demo) !== "0" && (uno(sp.demo) === "1" || !process.env.DATABASE_URL);

  // Ubicación exacta (viene del buscador del inicio): se ordena del más cercano al más lejano, sin filtrar por localidad.
  const exacta = uno(sp.ubic) === "exacta";
  const idSolicitud = exacta ? (await cookies()).get(COOKIE_SOLICITUD)?.value : undefined;
  const solicitud = idSolicitud && UUID.test(idSolicitud) ? await obtenerSolicitud(idSolicitud) : null;
  const punto = solicitud?.punto ?? undefined;
  const enviada = uno(sp.solicitud) === "1";
  // Dos vistas del mismo listado: por proveedores (por defecto) o por servicios.
  // Con ubicación exacta se ordena por cercanía al proveedor: solo la vista por proveedores lo hace.
  // Vista por defecto: «Por proveedores» (evita tarjetas repetidas del mismo profesional).
  // «Por servicios» solo con toggle explícito (`vista=servicios`) o búsqueda puntual de un servicio; nunca con `ubic=exacta`.
  const porServicios = uno(sp.vista) === "servicios" && uno(sp.ubic) !== "exacta";

  // Si la base no responde (p. ej. en local sin el túnel) la página se muestra vacía en vez de caerse.
  let sinBase = false;
  const [resultado, conteos] = await (demo
    ? Promise.resolve([
        porServicios
          ? ({ items: serviciosDemo(mostrar), total: TOTAL_DEMO, pagina: 1, porPagina: mostrar, categoriaNombre: null } as PaginaServicios)
          : ({ items: proveedoresDemo(mostrar), total: TOTAL_DEMO, pagina: 1, porPagina: mostrar, categoriaNombre: null } as PaginaResultados),
        CONTEOS_VACIOS,
      ] as const)
    : Promise.all([
        porServicios ? buscarServicios({ ...filtrosDesdeParams(params), mostrar }) : buscarProveedores({ ...filtrosDesdeParams(params), mostrar, punto }),
        conteosDeFiltros(filtrosDesdeParams(params)),
      ])
  ).catch((e) => {
    // Aviso corto (no console.error): en desarrollo Next lo convertiría en una pantalla de error.
    console.warn("[proveedores] sin base de datos:", (e as { cause?: { code?: string } }).cause?.code ?? (e instanceof Error ? e.message.slice(0, 80) : e));
    sinBase = true;
    const vacio: PaginaResultados = { items: [], total: 0, pagina: 1, porPagina: LOTE_LISTADO, categoriaNombre: null };
    return [vacio, CONTEOS_VACIOS] as const;
  });
  // «Calificación» y «Mejor calificados» solo existen cuando hay proveedores con reseñas suficientes.
  const hayCalificados = conteos.conResenas > 0;

  const nombreLocalidad = localidad === "bogota" || localidad === "cartagena" ? CIUDADES[localidad].todo : [...LOCALIDADES_BOGOTA, ...ZONAS_CARTAGENA].find((l) => l.slug === localidad)?.nombre;
  const lugar = nombreLocalidad ? ` en ${nombreLocalidad}` : exacta ? " cerca de ti" : "";
  const tema = resultado.categoriaNombre ?? (q ? `«${q}»` : null);
  const palabra = porServicios ? "Servicios" : "Proveedores";
  const titulo = tema ? `${tema}${lugar}` : nombreLocalidad ? `${palabra} en ${nombreLocalidad}` : palabra;
  const hayMas = resultado.items.length < resultado.total;
  // Teléfonos públicos para el botón «Llamar»; nunca pasan por la API ni entran en el JSON-LD.
  const telefonos = demo ? {} : await telefonosPorSlugs(
    porServicios
      ? (resultado as PaginaServicios).items.map((s) => s.proveedor.slug)
      : (resultado as PaginaResultados).items.map((r) => r.slug),
  ).catch((): Record<string, string> => ({}));

  /** URL de /proveedores con los parámetros actuales y los cambios indicados (null = quitar). */
  const href = (cambios: Record<string, string | string[] | null>) => {
    const p = new URLSearchParams();
    const actual: Record<string, string | string[] | undefined> = {
      q, localidad, categoria, orden, vista: porServicios ? "servicios" : "proveedores", ubic: exacta ? "exacta" : undefined, solicitud: enviada ? "1" : undefined, cal: cal === "0" ? undefined : cal, visita: visita || undefined,
      hoy: hoy ? "1" : undefined, h24: h24 ? "1" : undefined,
      insignia: insignias, tambien, demo: demo ? "1" : undefined, mostrar: mostrar > LOTE_LISTADO ? String(mostrar) : undefined,
    };
    for (const [k, v] of Object.entries({ ...actual, ...cambios })) {
      if (v == null) continue;
      for (const x of Array.isArray(v) ? v : [v]) p.append(k, x);
    }
    return `/proveedores?${p}`;
  };
  const limpiar = href({ insignia: null, cal: null, visita: null, hoy: null, h24: null, tambien: null, mostrar: null });

  // Filtros activos como chips con «x» para quitarlos de uno en uno.
  const activos: { texto: string; quitar: string }[] = [
    // No se renderiza chip del término de búsqueda `q`: ya está en el input y en el H1. Solo filtros secundarios.
    ...(nombreLocalidad && !exacta ? [{ texto: `📍 ${nombreLocalidad}`, quitar: href({ localidad: null, tambien: null, mostrar: null }) }] : []),
    ...(categoria ? [{ texto: resultado.categoriaNombre ?? TODAS_LAS_SUBCATEGORIAS.find((x) => x.sub.slug === categoria)?.sub.nombre ?? categoria, quitar: href({ categoria: null, mostrar: null }) }] : []),
    ...insignias.map((i) => ({ texto: ETIQUETA_INSIGNIA[i], quitar: href({ insignia: insignias.filter((x) => x !== i), mostrar: null }) })),
    ...(cal !== "0" ? [{ texto: `★ ${cal.replace(".", ",")}+`, quitar: href({ cal: null, mostrar: null }) }] : []),
    ...(visita ? [{ texto: visita === "convenir" ? "Visita a convenir" : `Visita ${etiquetaTope(Number(visita)).toLowerCase()}`, quitar: href({ visita: null, mostrar: null }) }] : []),
    ...(hoy ? [{ texto: "Urgente hoy", quitar: href({ hoy: null, mostrar: null }) }] : []),
    ...(h24 ? [{ texto: "24 horas", quitar: href({ h24: null, mostrar: null }) }] : []),
    ...tambien.map((t) => ({ texto: `También ${LOCALIDADES_BOGOTA.find((l) => l.slug === t)?.nombre ?? t}`, quitar: href({ tambien: tambien.filter((x) => x !== t), mostrar: null }) })),
  ];
  // «hayFiltros» (los del panel) no cuenta la localidad ni el texto buscado, que sí se muestran como chips.
  const hayFiltros = insignias.length > 0 || cal !== "0" || !!visita || hoy || h24 || tambien.length > 0;
  /** Borra todo: filtros, localidad, texto y oficio. Deja solo la vista elegida. */
  const borrarTodo = href({ q: null, localidad: null, categoria: null, ubic: null, solicitud: null, orden: null, insignia: null, cal: null, visita: null, hoy: null, h24: null, tambien: null, mostrar: null });

  // Parámetros ajenos al panel y datos que este necesita.
  const base = new URLSearchParams();
  for (const [k, x] of [["q", q], ["localidad", localidad], ["categoria", categoria], ["orden", orden], ["vista", porServicios ? "servicios" : "proveedores"], ["ubic", exacta ? "exacta" : undefined], ["solicitud", enviada ? "1" : undefined]] as const) if (x) base.set(k, x);
  const inicial = { insignias, cal, visita, hoy, h24, tambien };
  const vecinas = (localidad && localidad in LOCALIDADES_VECINAS ? LOCALIDADES_VECINAS[localidad as LocalidadSlug] : []).map((s) => ({
    slug: s,
    nombre: LOCALIDADES_BOGOTA.find((l) => l.slug === s)?.nombre ?? s,
  }));
  const panel = { base: base.toString(), inicial, mostrarNinos: aplicaNinos(categoria), vecinas, conteos, mostrarCalificacion: hayCalificados, modo: "superior" };
  const ordenActual: Orden = orden === "calificacion" && !hayCalificados ? "relevancia" : (orden ?? "relevancia");
  const opcionesOrden = ORDENES.filter((o) => o !== "calificacion" || hayCalificados).map((o) => ({ valor: o, texto: ETIQUETA_ORDEN[o] }));

  // Sin resultados: ¿el texto corresponde a un oficio del catálogo? Si menciona un servicio no permitido no se ofrece el aviso.
  const sinResultados = resultado.items.length === 0;
  const prohibido = Boolean(q) && contieneServicioProhibido(q!);
  const oficio = sinResultados && !prohibido ? (resultado.categoriaNombre ?? (q && !sinBase ? (await categoriaDeTexto(q))?.nombre : null) ?? null) : null;
  const textoAviso = oficio ?? q ?? "";
  // Sin búsqueda ni filtros: se muestran los beneficios y el título del buscador.
  const listaCompleta = !["q", "localidad", "categoria", "ubic", "solicitud", "orden", "cal", "visita", "hoy", "h24", "insignia", "tambien"].some((k) => sp[k] !== undefined);

  // Una tarjeta promocional cada 9 fichas (CU-30). Solo aparece cuando hay al menos 9 resultados.
  const fichas = porServicios
    ? (resultado as PaginaServicios).items.map((s) => <TarjetaServicio key={s.id} s={s} telefono={telefonos[s.proveedor.slug]} origen="listado" />)
    : (resultado as PaginaResultados).items.map((r) => <TarjetaResultado key={r.slug} r={r} telefono={telefonos[r.slug]} origen="listado" />);
  const conPromocion = intercalarPromocion(fichas, (i) => <PromoProveedores key={`promo-${i}`} />);

  return (
    <>
      {/* Datos estructurados solo en la lista completa (las búsquedas con parámetros no se indexan). */}
      {Object.keys(sp).length === 0 && resultado.items.length > 0 && (
        <>
          <JsonLd datos={jsonLdMigas([{ nombre: "Inicio", ruta: "/" }, { nombre: "Proveedores", ruta: "/proveedores" }])} />
          <JsonLd
            datos={jsonLdLista(
              "Proveedores y servicios en Bogotá",
              porServicios
                ? (resultado as PaginaServicios).items.map((s) => ({ nombre: `${s.nombre} · ${s.proveedor.nombre}`, ruta: `/${s.proveedor.slug}` }))
                : (resultado as PaginaResultados).items.map((r) => ({ nombre: r.nombre, ruta: `/${r.slug}` })),
            )}
          />
        </>
      )}
      {/* Solo en la lista completa: con búsqueda o filtros la persona ya sabe qué hace el sitio. */}
      {listaCompleta && <BandaConfianza />}
      <main className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pb-10 pt-3 sm:gap-5 sm:px-6 sm:pt-5">
        {listaCompleta && (
          <h1 className="font-display text-[28px] font-extrabold leading-[1.1] tracking-[-0.8px] text-tinta sm:text-[40px] sm:tracking-[-1.2px]">
            Encuentra personas que te ayudan <span className="text-ladrillo">en tu día a día</span>
          </h1>
        )}
        {/* Barra de búsqueda arriba (autocomplete/typeahead real). */}
        <BuscadorProveedores
          inicialQ={q ?? ""}
          localidad={localidad ?? ""}
          localidades={LOCALIDADES_BOGOTA.map((l) => ({ slug: l.slug, nombre: l.nombre }))}
          localidadesCartagena={ZONAS_CARTAGENA.map((l) => ({ slug: l.slug, nombre: l.nombre }))}
          hidden={[
            ...inicial.insignias.map((insignia) => ({ name: "insignia", value: insignia })),
            ...(inicial.cal !== "0" ? [{ name: "cal", value: inicial.cal }] : []),
            ...(inicial.visita ? [{ name: "visita", value: inicial.visita }] : []),
            ...(inicial.hoy ? [{ name: "hoy", value: "1" }] : []),
            ...(inicial.h24 ? [{ name: "h24", value: "1" }] : []),
            ...inicial.tambien.map((vecina) => ({ name: "tambien", value: vecina })),
            ...(porServicios ? [{ name: "vista", value: "servicios" }] : [{ name: "vista", value: "proveedores" }]),
          ]}
        />

        {/* Layout Handypal adaptado: panel lateral izquierdo en escritorio; drawer en móvil. */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <aside aria-label="Filtros" className="flex flex-col gap-3">
            {/* Móvil: botón + drawer; escritorio: panel fijo a la izquierda. */}
            <div className="lg:hidden"><HojaFiltros {...panel} activos={activos.length} /></div>
            <div className="hidden lg:block rounded-[18px] border border-borde-suave bg-white p-4">
              <div className="mb-3 flex items-center justify-between"><b className="font-display text-lg text-tinta">Filtros</b>{(activos.length > 0 || categoria) && <Link href={borrarTodo} className="text-sm font-semibold text-verde hover:text-verde-oscuro">Limpiar</Link>}</div>

              {/* Categorías y servicios */}
              <div className="mb-3 border-b border-borde-suave pb-3">
                <span className="mb-2 block text-[15px] font-bold text-tinta">Categorías y servicios</span>
                <ul className="flex max-h-48 flex-col gap-0.5 overflow-y-auto pr-1 text-sm">
                  <li><Link href={href({ categoria: null, mostrar: null })} aria-current={!categoria ? "page" : undefined} className={`block rounded-lg px-2.5 py-1.5 ${!categoria ? "bg-verde-claro font-semibold text-verde-oscuro" : "text-tinta hover:bg-piedra"}`}>Todos</Link></li>
                  {CATEGORIAS.map((c) => (
                    <li key={c.slug}>
                      <Link href={href({ categoria: c.slug, mostrar: null })} className="block rounded-lg px-2.5 py-1.5 font-semibold text-tinta hover:bg-piedra">{c.nombre}</Link>
                      <ul className="flex flex-col gap-0.5 pl-2">
                        {c.subcategorias.slice(0, 8).map((s) => (
                          <li key={s.slug}><Link href={href({ categoria: s.slug, mostrar: null })} aria-current={categoria === s.slug ? "page" : undefined} className={`block rounded-lg px-2.5 py-1.5 text-[13px] ${categoria === s.slug ? "bg-verde-claro font-semibold text-verde-oscuro" : "text-tinta-2 hover:bg-piedra"}`}>{s.nombre}</Link></li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>

              <PanelFiltros {...panel} modo="escritorio" />
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-3">
          {enDesarrollo && (
            <p className="rounded-xl bg-amarillo-suave px-3.5 py-2.5 text-sm text-amarillo-oscuro">
              Solo en desarrollo: {demo ? "estás viendo tarjetas de muestra. " : "datos reales. "}
              <Link href={href({ demo: demo ? "0" : "1", mostrar: null })} className="font-semibold underline">{demo ? "Ver datos reales" : "Ver tarjetas de muestra"}</Link>
            </p>
          )}
          {activos.length > 0 && (
            <ul aria-label="Filtros activos" className="flex flex-wrap gap-2">
              {activos.map((a) => (
                <li key={a.texto}>
                  <Link href={a.quitar} aria-label={`Quitar filtro: ${a.texto}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-verde bg-verde-claro px-3.5 text-sm font-semibold text-verde-oscuro">
                    {a.texto}
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
                  </Link>
                </li>
              ))}
              <li>
                <Link href={borrarTodo} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-ladrillo-oscuro underline">Borrar filtros</Link>
              </li>
            </ul>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.8px] sm:text-[34px] sm:tracking-[-1px]">{titulo}</h1>
              <span role="status" aria-live="polite" aria-atomic="true" className="text-[15px] text-gris">
                {resultado.total} {porServicios ? (resultado.total === 1 ? "servicio" : "servicios") : resultado.total === 1 ? "proveedor" : "proveedores"}
              </span>
            </div>
            {resultado.items.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <nav aria-label="Tipo de vista" className="flex rounded-xl bg-piedra p-1">
                {([[true, "Por servicios", href({ vista: "servicios", mostrar: null })], [false, "Por proveedores", href({ vista: "proveedores", mostrar: null })]] as const).map(([activa, texto, destino]) => (
                  <Link key={texto} href={destino} aria-current={porServicios === activa ? "page" : undefined} className={`flex h-9 items-center rounded-lg px-3.5 text-sm font-semibold ${porServicios === activa ? "bg-white text-tinta shadow-sm" : "text-tinta-2 hover:text-tinta"}`}>{texto}</Link>
                ))}
              </nav>
              <SelectorOrden actual={ordenActual} opciones={opcionesOrden} base={paramsDesdeValores(inicial, base).toString()} />
            </div>
            )}
          </div>

          {resultado.items.length > 0 ? (
            <section aria-label="Resultados" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
              {conPromocion}
            </section>
          ) : null}

          {hayMas && (
            <div className="flex flex-col items-center gap-1 pt-2">
              <Link href={href({ mostrar: String(mostrar + LOTE_LISTADO) })} scroll={false} className="flex h-12 items-center rounded-[14px] border-[1.5px] border-tinta px-6 text-[15px] font-semibold text-tinta hover:bg-tinta hover:text-white">
                {porServicios ? "Ver más servicios" : "Ver más proveedores"}
              </Link>
              <span className="text-[13px] text-gris">Mostrando {resultado.items.length} de {resultado.total}</span>
            </div>
          )}

          {exacta && resultado.items.length > 0 && !punto && (
            <p className="rounded-xl bg-piedra px-3.5 py-3 text-sm text-tinta-2">No pudimos medir tu ubicación, así que los ordenamos por calificación. Igual compartimos tu dirección con el proveedor que contactes.</p>
          )}

          <section className="flex flex-col gap-3 rounded-[18px] bg-amarillo-suave p-4 text-amarillo-oscuro">
            {sinBase ? (
              <b className="text-[15px]">No pudimos cargar los proveedores en este momento. Intenta de nuevo en un rato.</b>
            ) : sinResultados ? (
              <>
                <b className="text-[15px]">
                  {hayFiltros ? "No hay proveedores con estos filtros. Prueba quitar alguno." : `Aún no tenemos proveedores para ${tema ?? "esta búsqueda"}.`}
                </b>
                {hayFiltros && <Link href={limpiar} className="inline-flex min-h-11 items-center self-start rounded-campo bg-tinta px-5 text-sm font-semibold text-white">Quitar filtros</Link>}
                {!prohibido && !hayFiltros && (oficio || enviada) && textoAviso && (
                  <AvisoWhatsApp texto={textoAviso} localidadInicial={localidad && localidad !== "bogota" && localidad !== "cartagena" ? localidad : "suba"} lugar={exacta ? "direccion" : "localidad"} existente={enviada} />
                )}
                <div className="flex flex-wrap gap-x-4">
                  {oficio && <Link href="/ingreso" className="inline-flex min-h-11 items-center text-sm font-semibold underline">¿Ofreces este servicio? Regístrate gratis</Link>}
                  <Link href="/#categorias" className="inline-flex min-h-11 items-center text-sm font-semibold underline">Ver categorías</Link>
                </div>
              </>
            ) : (
              <>
                <b className="text-[15px]">¿No encuentras lo que buscas?</b>
                <p className="text-sm leading-[1.45]">Prueba localidades vecinas o quita filtros.</p>
                <div className="flex flex-wrap gap-x-4">
                  {hayFiltros && <Link href={limpiar} className="inline-flex min-h-11 items-center text-sm font-semibold underline">Quitar filtros</Link>}
                  <Link href="/#categorias" className="inline-flex min-h-11 items-center text-sm font-semibold underline">Ver categorías</Link>
                  <Link href="/ingreso" className="inline-flex min-h-11 items-center text-sm font-semibold underline">Registrar mi servicio</Link>
                </div>
              </>
            )}
          </section>
          </div>
        </div>
      </main>
      <Faq preguntas={FAQ_BUSCAR} />
    </>
  );
}
