/**
 * P2 · Búsqueda de proveedores (CU-01) con filtros, orden y paginación (mockups Resultados_web / Resultados_movil).
 * Solo proveedores `aprobado` o `en_revision` (regla 6 de CLAUDE.md).
 * Nunca devuelve datos privados (regla 1): sin documento, dirección, RUT ni fecha de nacimiento.
 */
import { urlPublica } from "@/lib/almacenamiento";
import { fotoGenericaPara } from "@/lib/foto-generica";
import { and, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@las3b/db";
import { ordenarPorContexto } from "@/lib/contexto-proveedores";
import { expandirTokens, patronLike, tokensBase } from "@/lib/busqueda-texto";
import { serviciosDesdeParams } from "@/lib/buscador-params";
import { distanciaALocalidades, type Punto } from "@/lib/ubicacion";
import { nivelDePerfil } from "@/lib/nivel";
import { ordenarProveedoresPorCalidad, ordenarServiciosPorCalidad, prepararListadoServicios, type CalidadProveedor } from "@/lib/listado-calidad";
import type { NivelPerfil } from "@/lib/demo";

const {
  proveedores,
  proveedorCategorias,
  proveedorLocalidades,
  proveedorInsignias,
  categorias,
  localidades,
  terminosBusqueda,
  insignias,
  serviciosProveedor,
} = schema;

export { INSIGNIAS_FILTRO, ORDENES, type InsigniaFiltro, type Orden } from "@/lib/filtros";
import { ORDENES, RESENAS_MINIMAS, TOPES_VISITA, valoresDesdeParams, type ConteosFiltros, type InsigniaFiltro, type Orden } from "@/lib/filtros";

export const POR_PAGINA = 10;
/** /proveedores: lote inicial corto de 9 resultados; «Ver más resultados» suma otro lote sin saltos. */
export const LOTE_LISTADO = 9;

/** Convierte los parámetros de /proveedores (URL) en filtros; lo comparten la página y la API de conteo. */
export function filtrosDesdeParams(p: URLSearchParams): FiltrosBusqueda {
  const v = valoresDesdeParams(p);
  const orden = ORDENES.find((o) => o === p.get("orden"));
  return {
    q: p.get("q") || undefined,
    localidad: p.get("localidad") || undefined,
    categoria: p.get("categoria") || undefined,
    servicios: serviciosDesdeParams(p),
    tambien: v.tambien,
    insignias: v.insignias,
    calificacionMin: Number(v.cal) || undefined,
    visitaMax: v.visita && v.visita !== "convenir" ? Number(v.visita) : undefined,
    visitaConvenir: v.visita === "convenir",
    urgenteHoy: v.hoy,
    h24: v.h24,
    orden,
    pagina: Math.max(1, Number(p.get("pagina")) || 1),
  };
}

export type FiltrosBusqueda = {
  q?: string;
  localidad?: string;
  categoria?: string;
  /**
   * Servicios u oficios marcados en el buscador (`servicio` repetido). El cruce es OR (basta con uno) y el
   * orden de relevancia muestra primero a quien cumple más: 3/3, 2/3, 1/3.
   */
  servicios?: string[];
  /** Localidades vecinas adicionales (slugs). */
  tambien?: string[];
  insignias?: InsigniaFiltro[];
  /** Calificación mínima (4 o 4.5). */
  calificacionMin?: number;
  /** Precio máximo de la visita («desde») en COP. */
  precioMax?: number;
  /** Solo proveedores que declaran atender urgencias o 24 horas. */
  urgencias?: boolean;
  /** Solo proveedores con «precio desde» publicado. */
  conPrecio?: boolean;
  /** Tope del precio de visita publicado (servicios con unidad «visita»), en COP. */
  visitaMax?: number;
  /** Solo proveedores que marcaron «visita a convenir». */
  visitaConvenir?: boolean;
  /** Solo quienes declaran atender urgencias el mismo día. */
  urgenteHoy?: boolean;
  /** Solo quienes declaran atender 24 horas. */
  h24?: boolean;
  orden?: Orden;
  pagina?: number;
  /** Cuántos resultados traer desde el primero (listado con «Ver más»); sustituye a `pagina`. */
  mostrar?: number;
  /** Ubicación exacta del comprador: ordena por cercanía y no filtra por localidad. */
  punto?: Punto;
  /** Vista por defecto: una tarjeta representativa por proveedor, ordenada por calidad. */
  agruparPorProveedor?: boolean;
};

export type ResultadoBusqueda = {
  slug: string;
  nombre: string;
  servicios: string[];
  localidades: string[];
  promedio: number;
  totalResenas: number;
  nivel: NivelPerfil;
  insignias: { clave: string; nombre: string }[];
  precioDesde: number | null;
  atiendeUrgencias: boolean;
  disponible24h: boolean;
  /** Menor «precio desde» de un servicio con unidad visita; null si no publicó. */
  precioVisita: number | null;
  visitaAConvenir: boolean;
  /** Foto de perfil (opcional): URL pública. */
  fotoPerfil: string | null;
  /** Oficios del proveedor (`categorias.nombre`); `servicios` conserva el mismo contenido por compatibilidad. */
  serviciosOfrecidos: string[];
  /** Servicios específicos publicados (`servicios_proveedor.visible`), máx. para chips en la tarjeta. */
  serviciosEspecificos: string[];
  /** Servicio + descripción + oficio reales; permite descripción contextual match-first (no inventa contenido). */
  serviciosDetallados: { nombre: string; descripcion: string | null; oficio: string | null }[];
  /** Oficio principal (`proveedor_categorias.principal`) o primero; badge sutil en la tarjeta. */
  oficioPrincipal: string | null;
  /** Presentación breve del proveedor (`proveedores.presentacion`), recortada en UI con line-clamp-2. */
  descripcion: string | null;
};

/** Un servicio publicado por un proveedor visible (vista «por servicios» de /proveedores). */
export type ResultadoServicio = {
  id: number;
  nombre: string;
  descripcion: string | null;
  /** Oficio del servicio (categoría). */
  oficio: string | null;
  /** null = sin precio publicado («a convenir»). */
  precioDesde: number | null;
  unidad: string;
  /** Cuántos otros servicios del proveedor quedaron agrupados en esta tarjeta (vista por defecto). */
  serviciosMas?: number;
  proveedor: { slug: string; nombre: string; nivel: NivelPerfil; fotoPerfil: string | null } & CalidadProveedor;
};

export type PaginaServicios = {
  items: ResultadoServicio[];
  total: number;
  pagina: number;
  porPagina: number;
  categoriaNombre: string | null;
  /** Fallback automático antes de pantalla vacía: no hay servicio match, pero sí proveedor/categoría relacionada. */
  relacionadoCon?: string | null;
};
export type PaginaResultados = {
  items: ResultadoBusqueda[];
  total: number;
  pagina: number;
  porPagina: number;
  /** Nombre de la categoría filtrada, si hay una. */
  categoriaNombre: string | null;
};

const ESTADOS_VISIBLES = ["aprobado", "en_revision"] as const;

/**
 * La categoría puede ser una subcategoría, una categoría padre (incluye sus hijas) o varias separadas por coma
 * (p. ej. el grupo «Reparaciones» de Hogar: `plomero,electricista,…`).
 */
async function resolverCategoria(slug: string | undefined): Promise<{ ids: number[]; nombre: string } | null> {
  const slugs = [...new Set((slug ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 30);
  if (slugs.length === 0) return null;
  const cs = await db.select({ id: categorias.id, nombre: categorias.nombre }).from(categorias).where(inArray(categorias.slug, slugs));
  if (cs.length === 0) return null;
  const hijas = await db.select({ id: categorias.id }).from(categorias).where(inArray(categorias.padreId, cs.map((c) => c.id)));
  return { ids: [...cs.map((c) => c.id), ...hijas.map((h) => h.id)], nombre: cs.length === 1 ? cs[0]!.nombre : cs.map((c) => c.nombre).join(", ") };
}

/** Slugs de localidad a ids. «bogota» y «cartagena» valen por todas las localidades o zonas de esa ciudad. */
async function resolverLocalidadIds(slugs: string[]): Promise<number[]> {
  if (slugs.length === 0) return [];
  const ciudades = slugs.filter((s) => s === "bogota" || s === "cartagena");
  const filas = await db
    .select({ id: localidades.id })
    .from(localidades)
    .where(ciudades.length ? or(inArray(localidades.slug, slugs), inArray(localidades.ciudad, ciudades)) : inArray(localidades.slug, slugs));
  return filas.map((f) => f.id);
}

/** Minúsculas y sin tildes. Misma expresión que los índices trigram de la migración 0010 (así los usa). */
const sinTildes = (valor: SQL) => sql`f_unaccent(lower(${valor}))`;

/** IDs de categorías cuyos sinónimos (terminos_busqueda) coinciden con el término. */
async function categoriasPorTermino(termino: string): Promise<number[]> {
  if (!termino.trim()) return [];
  const hits = await db
    .select({ categoriaId: terminosBusqueda.categoriaId })
    .from(terminosBusqueda)
    .where(sql`${sinTildes(sql`${terminosBusqueda.termino}`)} LIKE '%' || ${sinTildes(sql`${termino}`)} || '%'`);
  return [...new Set(hits.map((h) => h.categoriaId))];
}

const lista = (ids: number[]) =>
  sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );

/** Precio «desde» más bajo entre los servicios visibles del proveedor. */
const precioMinimo = sql<string | null>`(SELECT MIN(s.precio_desde) FROM servicios_proveedor s WHERE s.proveedor_id = "proveedores"."id" AND s.visible AND s.precio_desde IS NOT NULL)`;

/** Precio «desde» más bajo entre los servicios visibles con unidad «visita»: el precio de la visita. */
const precioVisitaSql = sql<string | null>`(SELECT MIN(s.precio_desde) FROM servicios_proveedor s WHERE s.proveedor_id = "proveedores"."id" AND s.visible AND s.unidad = 'visita' AND s.precio_desde IS NOT NULL)`;

/** Insignia «verificado» vigente: primera señal del ranking por calidad. */
const verificadoSql = sql<boolean>`EXISTS (SELECT 1 FROM proveedor_insignias pi JOIN insignias i ON i.id = pi.insignia_id WHERE pi.proveedor_id = "proveedores"."id" AND i.clave = 'verificado' AND (pi.vence IS NULL OR pi.vence >= CURRENT_DATE))`;

/** Foto de perfil real o trabajo publicado (no la silueta genérica por oficio). */
const conFotoRealSql = sql<boolean>`("proveedores"."foto_perfil" IS NOT NULL OR EXISTS (SELECT 1 FROM portafolio_fotos pf WHERE pf.proveedor_id = "proveedores"."id" AND pf.estado = 'visible'))`;

/** Orden SQL previo al ranking en JS: prioriza perfiles verificados, con foto y con tarifa numérica. */
const ordenCalidadSql: SQL[] = [
  sql`${verificadoSql} DESC`,
  sql`${conFotoRealSql} DESC`,
  sql`${proveedores.promedio} DESC`,
  sql`${proveedores.totalResenas} DESC`,
];

const patronDe = (token: string) => patronLike(token); // `%token%`, token ya normalizado
const matchCampo = (col: SQL, token: string) => sql`${sinTildes(col)} like ${patronDe(token)}`;

function matchServicioToken(token: string): SQL {
  const p = patronDe(token);
  return sql`EXISTS (SELECT 1 FROM servicios_proveedor s WHERE s.proveedor_id = ${proveedores.id} AND s.visible AND (
      f_unaccent(lower(s.nombre)) like ${p}
      OR f_unaccent(lower(coalesce(s.descripcion, ''))) like ${p}
    ))`;
}

function matchServicioNombreToken(token: string): SQL {
  const p = patronDe(token);
  return sql`EXISTS (SELECT 1 FROM servicios_proveedor s WHERE s.proveedor_id = ${proveedores.id} AND s.visible AND f_unaccent(lower(s.nombre)) like ${p})`;
}

function matchServicioDescripcionToken(token: string): SQL {
  const p = patronDe(token);
  return sql`EXISTS (SELECT 1 FROM servicios_proveedor s WHERE s.proveedor_id = ${proveedores.id} AND s.visible AND f_unaccent(lower(coalesce(s.descripcion, ''))) like ${p})`;
}

function matchCategoriaToken(token: string): SQL {
  const p = patronDe(token);
  return sql`EXISTS (
      SELECT 1 FROM proveedor_categorias pc
      JOIN categorias c ON c.id = pc.categoria_id
      LEFT JOIN categorias padre ON padre.id = c.padre_id
      LEFT JOIN terminos_busqueda tb ON tb.categoria_id = c.id
      WHERE pc.proveedor_id = ${proveedores.id} AND (
        f_unaccent(lower(c.nombre)) like ${p}
        OR f_unaccent(lower(coalesce(padre.nombre, ''))) like ${p}
        OR f_unaccent(lower(coalesce(tb.termino, ''))) like ${p}
      )
    )`;
}

function condicionMatchToken(token: string): SQL {
  return sql`(
      ${matchCampo(sql`${proveedores.nombrePublico}`, token)}
      OR ${matchCampo(sql`coalesce(${proveedores.presentacion}, '')`, token)}
      OR ${matchServicioToken(token)}
      OR ${matchCategoriaToken(token)}
    )`;
}

function puntuacionToken(token: string): SQL {
  return sql`(
      CASE WHEN ${matchCampo(sql`${proveedores.nombrePublico}`, token)} THEN 4 ELSE 0 END
      + CASE WHEN ${matchCampo(sql`coalesce(${proveedores.presentacion}, '')`, token)} THEN 1 ELSE 0 END
      + CASE WHEN ${matchServicioNombreToken(token)} THEN 8 ELSE 0 END
      + CASE WHEN ${matchServicioDescripcionToken(token)} THEN 3 ELSE 0 END
      + CASE WHEN ${matchCategoriaToken(token)} THEN 5 ELSE 0 END
    )`;
}

function puntuacionBusqueda(tokens: string[]): SQL {
  if (tokens.length === 0) return sql`0`;
  return sql.join(tokens.map(puntuacionToken), sql` + `);
}

/**
 * Servicios u oficios elegidos en el buscador: un solo concepto = TODAS sus palabras (AND dentro del mismo),
 * varios elegidos = OR entre ellos, para no dejar la pantalla vacía. El orden los prioriza por coincidencia.
 */
function serviciosElegidos(f: FiltrosBusqueda): string[] {
  return [...new Set((f.servicios ?? []).map((s) => s.trim()).filter(Boolean))].slice(0, 8);
}

function condicionServicioElegido(nombre: string): SQL {
  const tokens = tokensBase(nombre);
  if (tokens.length === 0) return sql`FALSE`;
  return sql`(${sql.join(tokens.map(condicionMatchToken), sql` AND `)})`;
}

/** Cuántos de los servicios elegidos cumple el proveedor (3/3, 2/3, 1/3), para ordenar por coincidencia. */
function puntuacionServiciosElegidos(nombres: string[]): SQL {
  if (nombres.length === 0) return sql`0`;
  return sql.join(nombres.map((n) => sql`(CASE WHEN ${condicionServicioElegido(n)} THEN 1 ELSE 0 END)`), sql` + `);
}

function puntuacionServicioToken(token: string): SQL {
  const p = patronDe(token);
  return sql`(
      CASE WHEN f_unaccent(lower(s.nombre)) like ${p} THEN 8 ELSE 0 END
      + CASE WHEN f_unaccent(lower(coalesce(s.descripcion, ''))) like ${p} THEN 3 ELSE 0 END
      + CASE WHEN ${matchCategoriaToken(token)} THEN 5 ELSE 0 END
      + CASE WHEN ${matchCampo(sql`${proveedores.nombrePublico}`, token)} THEN 1 ELSE 0 END
      + CASE WHEN ${matchCampo(sql`coalesce(${proveedores.presentacion}, '')`, token)} THEN 1 ELSE 0 END
    )`;
}

function puntuacionServicio(tokens: string[]): SQL {
  if (tokens.length === 0) return sql`0`;
  return sql.join(tokens.map(puntuacionServicioToken), sql` + `);
}

async function condicionesDe(f: FiltrosBusqueda) {
  const q = f.q?.trim();
  const terminosQ = q ? expandirTokens(q) : [];
  const elegidos = serviciosElegidos(f);

  const categoria = await resolverCategoria(f.categoria);
  const slugsLocalidad = [f.localidad, ...(f.tambien ?? [])].filter((s): s is string => Boolean(s));
  const localidadIds = await resolverLocalidadIds(slugsLocalidad);

  const condiciones: SQL[] = [inArray(proveedores.estado, [...ESTADOS_VISIBLES])];

  if (localidadIds.length > 0) {
    condiciones.push(
      sql`${proveedores.id} IN (SELECT proveedor_id FROM ${proveedorLocalidades} WHERE localidad_id IN (${lista(localidadIds)}))`,
    );
  }

  if (categoria) {
    condiciones.push(
      sql`${proveedores.id} IN (SELECT proveedor_id FROM ${proveedorCategorias} WHERE categoria_id IN (${lista(categoria.ids)}))`,
    );
  } else if (q) {
    // Búsqueda en lenguaje natural: tokens + sinónimos; OR entre tokens; match multi-campo; scoring en ORDER BY.
    if (terminosQ.length > 0) condiciones.push(sql`(${sql.join(terminosQ.map(condicionMatchToken), sql` OR `)})`);
  }

  // Servicios marcados en el buscador: OR entre ellos (no deja la pantalla vacía) y el orden prioriza a quien más cumple.
  if (elegidos.length > 0) {
    condiciones.push(sql`(${sql.join(elegidos.map(condicionServicioElegido), sql` OR `)})`);
  }

  // Si hay filtro de localidad y no hay categoría ni término libre,
  // también lo aplicamos a los servicios (para que las páginas /servicios/[oficio]
  // respeten la localidad del usuario, no solo el listado general).
  if (localidadIds.length > 0 && !categoria && !q) {
    // Este bloque se usará en buscarServicios para filtrar por proveedor_localidades
    // cuando la búsqueda es por servicio sin término libre ni categoría explícita.
  }

  for (const clave of f.insignias ?? []) {
    condiciones.push(
      sql`${proveedores.id} IN (SELECT pi.proveedor_id FROM ${proveedorInsignias} pi JOIN ${insignias} i ON i.id = pi.insignia_id WHERE i.clave = ${clave} AND (pi.vence IS NULL OR pi.vence >= CURRENT_DATE))`,
    );
  }

  if (f.calificacionMin) condiciones.push(sql`${proveedores.promedio} >= ${f.calificacionMin}`);
  if (f.precioMax) condiciones.push(sql`${precioMinimo} <= ${f.precioMax}`);
  if (f.urgencias) condiciones.push(sql`(${proveedores.atiendeUrgencias} OR ${proveedores.disponible24h})`);
  if (f.conPrecio) condiciones.push(sql`${precioMinimo} IS NOT NULL`);
  if (f.visitaMax) condiciones.push(sql`${precioVisitaSql} <= ${f.visitaMax}`);
  if (f.visitaConvenir) condiciones.push(sql`${proveedores.visitaAConvenir}`);
  if (f.urgenteHoy) condiciones.push(sql`${proveedores.atiendeUrgencias}`);
  if (f.h24) condiciones.push(sql`${proveedores.disponible24h}`);

  return { donde: and(...condiciones), categoria };
}

/** Conteo por opción del panel dentro de la búsqueda (q, localidad, categoría, vecinas), en una sola consulta. */
export async function conteosDeFiltros(f: FiltrosBusqueda): Promise<ConteosFiltros> {
  const { donde } = await condicionesDe({ q: f.q, localidad: f.localidad, categoria: f.categoria, servicios: f.servicios, tambien: f.tambien });
  const conInsignia = (clave: InsigniaFiltro) =>
    sql`count(*) FILTER (WHERE ${proveedores.id} IN (SELECT pi.proveedor_id FROM ${proveedorInsignias} pi JOIN ${insignias} i ON i.id = pi.insignia_id WHERE i.clave = ${clave} AND (pi.vence IS NULL OR pi.vence >= CURRENT_DATE)))::int`;
  const [c] = await db
    .select({
      verificado: conInsignia("verificado"),
      formalizado: conInsignia("formalizado"),
      certificado: conInsignia("certificado"),
      apto_menores: conInsignia("apto_menores"),
      hoy: sql<number>`count(*) FILTER (WHERE ${proveedores.atiendeUrgencias})::int`,
      h24: sql<number>`count(*) FILTER (WHERE ${proveedores.disponible24h})::int`,
      convenir: sql<number>`count(*) FILTER (WHERE ${proveedores.visitaAConvenir})::int`,
      ...Object.fromEntries(TOPES_VISITA.map((t) => [`v${t}`, sql<number>`count(*) FILTER (WHERE ${precioVisitaSql} <= ${t})::int`])),
      conResenas: sql<number>`count(*) FILTER (WHERE ${proveedores.totalResenas} >= ${RESENAS_MINIMAS})::int`,
      cal4: sql<number>`count(*) FILTER (WHERE ${proveedores.promedio} >= 4)::int`,
      cal45: sql<number>`count(*) FILTER (WHERE ${proveedores.promedio} >= 4.5)::int`,
    })
    .from(proveedores)
    .where(donde);
  const r = (c ?? {}) as Record<string, number>;
  return {
    insignias: { verificado: r.verificado ?? 0, formalizado: r.formalizado ?? 0, certificado: r.certificado ?? 0, apto_menores: r.apto_menores ?? 0 },
    hoy: r.hoy ?? 0,
    h24: r.h24 ?? 0,
    visita: { convenir: r.convenir ?? 0, ...Object.fromEntries(TOPES_VISITA.map((t) => [String(t), r[`v${t}`] ?? 0])) },
    conResenas: r.conResenas ?? 0,
    cal4: r.cal4 ?? 0,
    cal45: r.cal45 ?? 0,
  };
}

/** Cuántos proveedores cumplen los filtros (para «Ver N proveedores» en vivo y «Proveedores · N»). */
export async function contarProveedores(f: FiltrosBusqueda): Promise<number> {
  const { donde } = await condicionesDe(f);
  const [c] = await db.select({ total: sql<number>`count(*)::int` }).from(proveedores).where(donde);
  return c?.total ?? 0;
}

/** Cuántos servicios visibles cumplen los filtros (para «Servicios · N»). */
export async function contarServicios(f: FiltrosBusqueda): Promise<number> {
  const { donde, categoria } = await condicionesDe(f);
  const where = and(eq(serviciosProveedor.visible, true), donde, categoria ? inArray(serviciosProveedor.categoriaId, categoria.ids) : undefined);
  const [c] = await db.select({ total: sql<number>`count(*)::int` }).from(serviciosProveedor).innerJoin(proveedores, eq(proveedores.id, serviciosProveedor.proveedorId)).where(where);
  return c?.total ?? 0;
}

/** Categoría que mejor corresponde a un texto libre («se me dañó la nevera») según los sinónimos; null si no hay. */
export async function categoriaDeTexto(q: string): Promise<{ id: number; nombre: string; slug: string } | null> {
  const ids = await categoriasPorTermino(q);
  if (ids.length === 0) return null;
  const [c] = await db.select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug }).from(categorias).where(inArray(categorias.id, ids)).limit(1);
  return c ?? null;
}

/** Ids de todos los proveedores que cumplen los filtros, del más cercano al más lejano al punto (los que no se pueden medir, al final). */
async function idsPorCercania(donde: SQL | undefined, punto: Punto): Promise<string[]> {
  const filas = await db
    .select({ id: proveedores.id })
    .from(proveedores)
    .where(donde)
    .orderBy(sql`${proveedores.promedio} DESC`, sql`${proveedores.totalResenas} DESC`)
    .limit(300);
  if (filas.length === 0) return [];
  const zonas = await db
    .select({ proveedorId: proveedorLocalidades.proveedorId, slug: localidades.slug })
    .from(proveedorLocalidades)
    .innerJoin(localidades, eq(localidades.id, proveedorLocalidades.localidadId))
    .where(inArray(proveedorLocalidades.proveedorId, filas.map((r) => r.id)));
  const km = (id: string) => distanciaALocalidades(punto, zonas.filter((z) => z.proveedorId === id).map((z) => z.slug)) ?? Infinity;
  // sort es estable: a igual distancia queda primero el mejor calificado.
  return filas.map((r) => r.id).sort((a, b) => km(a) - km(b));
}

export async function buscarProveedores(f: FiltrosBusqueda): Promise<PaginaResultados> {
  const pagina = Math.max(1, Math.floor(f.pagina ?? 1));
  const limite = f.mostrar ? Math.min(Math.max(1, Math.floor(f.mostrar)), 240) : POR_PAGINA;
  const desde = f.mostrar ? 0 : (pagina - 1) * POR_PAGINA;
  // En la lista progresiva por defecto se trae un poco más y se ordena por calidad en JS (calidad antes que volumen).
  const porCalidad = Boolean(f.mostrar) && (f.orden ?? "relevancia") === "relevancia" && !f.punto;
  const limiteConsulta = porCalidad ? Math.min(240, Math.max(limite * 6, 60)) : limite;
  const { donde, categoria } = await condicionesDe(f);
  const total = await contarProveedores(f);

  const orden: SQL[] =
    f.orden === "recientes"
      ? [sql`${proveedores.createdAt} DESC`, sql`${proveedores.promedio} DESC`]
      : f.orden === "resenas"
        ? [sql`${proveedores.totalResenas} DESC`, sql`${proveedores.promedio} DESC`]
        : f.orden === "precio"
          ? [sql`${precioMinimo} ASC NULLS LAST`, sql`${proveedores.promedio} DESC`]
          : f.orden === "calificacion"
            ? [sql`${proveedores.promedio} DESC`, sql`${proveedores.totalResenas} DESC`]
            : [...ordenCalidadSql, sql`${proveedores.createdAt} DESC`];

  const terminosQ = f.q?.trim() ? expandirTokens(f.q.trim()) : [];
  const elegidosOrden = serviciosElegidos(f);
  if ((f.orden ?? "relevancia") === "relevancia") {
    if (terminosQ.length > 0) orden.unshift(sql`${puntuacionBusqueda(terminosQ)} DESC`);
    // Al final queda primero: quien cumple más servicios elegidos (3/3, 2/3, 1/3).
    if (elegidosOrden.length > 0) orden.unshift(sql`${puntuacionServiciosElegidos(elegidosOrden)} DESC`);
  }

  const columnas = {
    id: proveedores.id,
    slug: proveedores.slug,
    nombre: proveedores.nombrePublico,
    promedio: proveedores.promedio,
    totalResenas: proveedores.totalResenas,
    completitud: proveedores.completitud,
    precio: precioMinimo,
    precioVisita: precioVisitaSql,
    convenir: proveedores.visitaAConvenir,
    urgencias: proveedores.atiendeUrgencias,
    h24: proveedores.disponible24h,
    fotoPerfil: proveedores.fotoPerfil,
    presentacion: proveedores.presentacion,
    verificado: verificadoSql,
    conFotoReal: conFotoRealSql,
  };
  let filas;
  if (f.punto) {
    // Por ubicación exacta: todos los del servicio, del más cercano al más lejano (sin filtrar por localidad).
    const ordenados = await idsPorCercania(donde, f.punto);
    const pagina_ids = ordenados.slice(desde, desde + limite);
    const datos = pagina_ids.length ? await db.select(columnas).from(proveedores).where(inArray(proveedores.id, pagina_ids)) : [];
    filas = pagina_ids.flatMap((id) => datos.filter((d) => d.id === id));
  } else {
    filas = await db
      .select(columnas)
      .from(proveedores)
      .where(donde)
      .orderBy(...orden, sql`${proveedores.createdAt} DESC`)
      .limit(limiteConsulta)
      .offset(desde);
  }

  if (filas.length === 0) {
    return { items: [], total, pagina, porPagina: limite, categoriaNombre: categoria?.nombre ?? null };
  }

  const ids = filas.map((r) => r.id);

  const [servicios, zonas, distintivos, serviciosEspecificos] = await Promise.all([
    db
      .select({ proveedorId: proveedorCategorias.proveedorId, nombre: categorias.nombre, principal: proveedorCategorias.principal })
      .from(proveedorCategorias)
      .innerJoin(categorias, eq(categorias.id, proveedorCategorias.categoriaId))
      .where(inArray(proveedorCategorias.proveedorId, ids)),
    db
      .select({ proveedorId: proveedorLocalidades.proveedorId, nombre: localidades.nombre })
      .from(proveedorLocalidades)
      .innerJoin(localidades, eq(localidades.id, proveedorLocalidades.localidadId))
      .where(inArray(proveedorLocalidades.proveedorId, ids)),
    db
      .select({ proveedorId: proveedorInsignias.proveedorId, clave: insignias.clave, nombre: insignias.nombre, vence: proveedorInsignias.vence })
      .from(proveedorInsignias)
      .innerJoin(insignias, eq(insignias.id, proveedorInsignias.insigniaId))
      .where(inArray(proveedorInsignias.proveedorId, ids)),
    db
      .select({ proveedorId: serviciosProveedor.proveedorId, nombre: serviciosProveedor.nombre, descripcion: serviciosProveedor.descripcion, oficio: categorias.nombre })
      .from(serviciosProveedor)
      .leftJoin(categorias, eq(categorias.id, serviciosProveedor.categoriaId))
      .where(and(eq(serviciosProveedor.visible, true), inArray(serviciosProveedor.proveedorId, ids)))
      .orderBy(serviciosProveedor.orden, serviciosProveedor.id),
  ]);

  const agrupar = <T extends { proveedorId: string }, V>(filasT: T[], valor: (t: T) => V) => {
    const mapa = new Map<string, V[]>();
    for (const t of filasT) mapa.set(t.proveedorId, [...(mapa.get(t.proveedorId) ?? []), valor(t)]);
    return mapa;
  };
  const hoy = new Date().toISOString().slice(0, 10);
  const serviciosMapa = agrupar(servicios, (s) => s.nombre);
  const zonasMapa = agrupar(zonas, (z) => z.nombre);
  const insigniasMapa = agrupar(
    distintivos.filter((d) => !d.vence || d.vence >= hoy),
    (d) => ({ clave: d.clave, nombre: d.nombre }),
  );

  const items: ResultadoBusqueda[] = filas.map((r) => ({
      slug: r.slug,
      nombre: r.nombre,
      servicios: serviciosMapa.get(r.id) ?? [],
      localidades: zonasMapa.get(r.id) ?? [],
      promedio: Number(r.promedio ?? 0),
      totalResenas: r.totalResenas,
      nivel: nivelDePerfil(r.completitud),
      insignias: insigniasMapa.get(r.id) ?? [],
      precioDesde: r.precio != null ? Number(r.precio) : null,
      atiendeUrgencias: r.urgencias,
      disponible24h: r.h24,
      precioVisita: r.precioVisita != null ? Number(r.precioVisita) : null,
      visitaAConvenir: r.convenir,
      fotoPerfil: r.fotoPerfil ? urlPublica(r.fotoPerfil) : fotoGenericaPara(serviciosMapa.get(r.id) ?? []),
      serviciosOfrecidos: serviciosMapa.get(r.id) ?? [],
      serviciosEspecificos: serviciosEspecificos.filter((s) => s.proveedorId === r.id).map((s) => s.nombre),
      serviciosDetallados: serviciosEspecificos.filter((s) => s.proveedorId === r.id).map((s) => ({ nombre: s.nombre, descripcion: s.descripcion ?? null, oficio: s.oficio ?? null })),
      oficioPrincipal: servicios.find((s) => s.proveedorId === r.id && s.principal)?.nombre ?? serviciosMapa.get(r.id)?.[0] ?? null,
      descripcion: (r.presentacion ?? null) as string | null,
    }));

  // Contextual match-first + puntaje de especialización. `Relevancia`; no altera `precio`,`resenas`,`recientes`,`calificacion`.
  const itemsConContexto = ordenarPorContexto(
    items,
    (p) => ({ servicios: p.servicios, serviciosEspecificos: p.serviciosEspecificos, serviciosDetallados: p.serviciosDetallados, oficioPrincipal: p.oficioPrincipal }),
    { q: f.q ?? null, categoria: f.categoria ?? null, categoriaNombre: categoria?.nombre ?? null, servicios: elegidosOrden },
    f.orden ?? "relevancia",
  );

  const calidadPorSlug = new Map(filas.map((r) => [r.slug, {
    verificado: Boolean(r.verificado),
    conFotoReal: Boolean(r.conFotoReal),
    promedio: Number(r.promedio ?? 0),
    totalResenas: r.totalResenas,
    descripcion: (r.presentacion ?? null) as string | null,
    completitud: r.completitud,
  }]));
  const itemsOrdenados = porCalidad
    ? ordenarProveedoresPorCalidad(itemsConContexto, (i) => calidadPorSlug.get(i.slug)!).slice(0, limite)
    : itemsConContexto;

  return {
    items: itemsOrdenados,
    total,
    pagina,
    porPagina: limite,
    categoriaNombre: categoria?.nombre ?? null,
  };
}

async function categoriaRelacionada(q: string): Promise<{ id: number; nombre: string; slug: string } | null> {
  const tokens = expandirTokens(q);
  if (tokens.length === 0) return null;
  const idsPorTermino = [...new Set((await Promise.all(tokens.map((t) => categoriasPorTermino(t)))).flat())];
  const porTermino = idsPorTermino.length ? inArray(categorias.id, idsPorTermino) : undefined;
  const porNombre = sql`(${sql.join(tokens.map((t) => matchCampo(sql`${categorias.nombre}`, t)), sql` OR `)})`;
  const [c] = await db
    .select({ id: categorias.id, nombre: categorias.nombre, slug: categorias.slug })
    .from(categorias)
    .where(and(sql`${categorias.padreId} IS NOT NULL`, porTermino ? or(porTermino, porNombre)! : porNombre))
    .orderBy(categorias.nombre)
    .limit(1);
  return c ?? null;
}

/**
 * Vista «por servicios»: cada servicio visible de los proveedores que cumplen los filtros (aprobados o en revisión, regla 6).
 * Con un oficio elegido solo salen los servicios de ese oficio. Sin datos privados (regla 1).
 */
export async function buscarServicios(f: FiltrosBusqueda): Promise<PaginaServicios> {
  const pagina = Math.max(1, Math.floor(f.pagina ?? 1));
  const limite = f.mostrar ? Math.min(Math.max(1, Math.floor(f.mostrar)), 240) : POR_PAGINA;
  const desde = f.mostrar ? 0 : (pagina - 1) * POR_PAGINA;
  const agrupado = Boolean(f.agruparPorProveedor) && (f.orden ?? "relevancia") === "relevancia" && !f.punto;
  // Para agrupar por proveedor se traen más filas y se elige la mejor tarjeta de cada uno en JS.
  const limiteConsulta = agrupado ? Math.min(240, Math.max(limite * 10, 90)) : limite;
  const { donde, categoria } = await condicionesDe(f);
  const where = and(eq(serviciosProveedor.visible, true), donde, categoria ? inArray(serviciosProveedor.categoriaId, categoria.ids) : undefined);

  const [c] = await db
    .select({ total: agrupado ? sql<number>`count(distinct ${serviciosProveedor.proveedorId})::int` : sql<number>`count(*)::int` })
    .from(serviciosProveedor)
    .innerJoin(proveedores, eq(proveedores.id, serviciosProveedor.proveedorId))
    .where(where);
  const total = c?.total ?? 0;

  // Fallback automático antes de pantalla vacía: no hay servicio con ese match, pero sí categoría/oficio + proveedores/servicios asociados.
  const qFallback = f.q?.trim();
  const limiteFallback = f.mostrar ? Math.min(Math.max(1, Math.floor(f.mostrar)), 240) : POR_PAGINA;
  if (total === 0 && qFallback && !f.categoria) {
    const rel = await categoriaRelacionada(qFallback);
    if (rel) {
      const relacionados = await buscarServicios({ ...f, q: "", categoria: rel.slug, pagina: 1, mostrar: limiteFallback });
      if (relacionados.items.length > 0 || relacionados.total > 0) return { ...relacionados, relacionadoCon: rel.nombre };
    }
  }

  const orden: SQL[] =
    f.orden === "recientes"
      ? [sql`${serviciosProveedor.id} DESC`, sql`${proveedores.createdAt} DESC`]
      : f.orden === "precio"
        ? [sql`${serviciosProveedor.precioDesde} ASC NULLS LAST`, sql`${proveedores.promedio} DESC`]
        : f.orden === "resenas"
          ? [sql`${proveedores.totalResenas} DESC`, sql`${proveedores.promedio} DESC`]
          : [...ordenCalidadSql, sql`${serviciosProveedor.precioDesde} IS NOT NULL DESC`, sql`${proveedores.createdAt} DESC`];

  const terminosQServicio = f.q?.trim() ? expandirTokens(f.q.trim()) : [];
  const elegidosServicio = serviciosElegidos(f);
  if ((f.orden ?? "relevancia") === "relevancia") {
    if (terminosQServicio.length > 0) orden.unshift(sql`${puntuacionServicio(terminosQServicio)} DESC`);
    // Primero quien cumple más servicios elegidos en el buscador (3/3, 2/3, 1/3).
    if (elegidosServicio.length > 0) orden.unshift(sql`${puntuacionServiciosElegidos(elegidosServicio)} DESC`);
  }

  const filas = await db
    .select({
      id: serviciosProveedor.id,
      nombre: serviciosProveedor.nombre,
      descripcion: serviciosProveedor.descripcion,
      oficio: categorias.nombre,
      precio: serviciosProveedor.precioDesde,
      unidad: serviciosProveedor.unidad,
      slug: proveedores.slug,
      proveedor: proveedores.nombrePublico,
      completitud: proveedores.completitud,
      fotoPerfil: proveedores.fotoPerfil,
      promedio: proveedores.promedio,
      totalResenas: proveedores.totalResenas,
      presentacion: proveedores.presentacion,
      verificado: verificadoSql,
      conFotoReal: conFotoRealSql,
    })
    .from(serviciosProveedor)
    .innerJoin(proveedores, eq(proveedores.id, serviciosProveedor.proveedorId))
    .leftJoin(categorias, eq(categorias.id, serviciosProveedor.categoriaId))
    .where(where)
    .orderBy(...orden, serviciosProveedor.orden, serviciosProveedor.id)
    .limit(limiteConsulta)
    .offset(desde);

  const mapeados: ResultadoServicio[] = filas.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    descripcion: r.descripcion,
    oficio: r.oficio,
    precioDesde: r.precio != null ? Number(r.precio) : null,
    unidad: r.unidad,
    proveedor: {
      slug: r.slug,
      nombre: r.proveedor,
      nivel: nivelDePerfil(r.completitud),
      fotoPerfil: r.fotoPerfil ? urlPublica(r.fotoPerfil) : fotoGenericaPara(r.oficio ? [r.oficio] : []),
      verificado: Boolean(r.verificado),
      conFotoReal: Boolean(r.conFotoReal),
      promedio: Number(r.promedio ?? 0),
      totalResenas: r.totalResenas,
      descripcion: (r.presentacion ?? null) as string | null,
      completitud: r.completitud,
    },
  }));

  const contexto = { q: f.q ?? null, categoria: f.categoria ?? null, categoriaNombre: categoria?.nombre ?? null, servicios: elegidosServicio };
  const items = agrupado
    ? prepararListadoServicios(mapeados, contexto).slice(0, limite)
    : (f.orden ?? "relevancia") === "relevancia" ? ordenarServiciosPorCalidad(mapeados, contexto).slice(0, limite) : mapeados;

  return {
    items,
    total,
    pagina,
    porPagina: limite,
    categoriaNombre: categoria?.nombre ?? null,
  };
}
