/** P2 / B5 · Catálogo: categorías de dos niveles, localidades y diccionario de búsqueda. */
import { user } from "./auth";
import { type AnyPgColumn, boolean, date, integer, jsonb, pgEnum, pgTable, real, serial, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const categorias = pgTable("categorias", {
  id: serial().primaryKey(),
  padreId: integer().references((): AnyPgColumn => categorias.id),
  nombre: text().notNull(),
  slug: text().notNull().unique(),
  icono: text(),
  orden: integer().notNull().default(0),
  exigeInsigniaMenores: boolean().notNull().default(false),
  exigeRutDesdeAlta: boolean().notNull().default(false),
  exigeMatricula: boolean().notNull().default(false),
  /** Oficio de los más buscados: va en «Lo más buscado» de /categorias. */
  popular: boolean().notNull().default(false),
  /** Sus proveedores suelen atender urgencias: habilita /servicios/[oficio]/urgente. */
  atiendeUrgencias: boolean().notNull().default(false),
  /** Subgrupo dentro de la categoría (solo Hogar). */
  subgrupo: text(),
  activa: boolean().notNull().default(true),
});

export const localidades = pgTable("localidades", {
  id: serial().primaryKey(),
  numero: integer(),
  nombre: text().notNull(),
  slug: text().notNull().unique(),
  /** false para municipios vecinos (Chía, Soacha…) que entran como S. */
  esBogota: boolean().notNull().default(true),
  /** Ciudad de la localidad o zona (`Ciudad` de @las3b/shared): bogota o cartagena. */
  ciudad: text().notNull().default("bogota"),
  activa: boolean().notNull().default(true),
});

/** CU-01: palabras clave y sinónimos por categoría (sección 5.7 de casos de uso). */
export const terminosBusqueda = pgTable(
  "terminos_busqueda",
  {
    id: serial().primaryKey(),
    termino: text().notNull(),
    categoriaId: integer().notNull().references(() => categorias.id, { onDelete: "cascade" }),
    peso: real().notNull().default(1),
  },
  (t) => [unique().on(t.termino, t.categoriaId)],
);

/** Barrio → localidad (Cedritos → Usaquén). */
export const barrios = pgTable("barrios", {
  id: serial().primaryKey(),
  nombre: text().notNull(),
  localidadId: integer().notNull().references(() => localidades.id),
});

/**
 * Seguimiento de la demanda: nueva → en_gestion (el equipo busca proveedor) → proveedor_contactado (se le pidió que escriba al cliente)
 * → avisada (se le contó al cliente) → atendida. Cierres: sin_proveedor (no se consiguió) o descartada (no aplica).
 */
export const estadoSolicitudServicioEnum = pgEnum("estado_solicitud_servicio", ["nueva", "avisada", "en_gestion", "proveedor_contactado", "atendida", "sin_proveedor", "descartada"]);

export const estadoAyudaInscripcionEnum = pgEnum("estado_ayuda_inscripcion", ["nueva", "contactada"]);

/**
 * Proveedores que piden ayuda para inscribirse («Que me llamen» del botón flotante, /ingreso y el menú). Es otra audiencia y otro flujo
 * que la demanda de clientes (`solicitudes_servicio`), por eso no comparten tabla. El celular es dato personal: solo se guarda con autorización.
 */
export const solicitudesAyudaInscripcion = pgTable("solicitudes_ayuda_inscripcion", {
  id: uuid().primaryKey().defaultRandom(),
  nombre: text().notNull(),
  oficio: text().notNull(),
  celular: text().notNull(),
  estado: estadoAyudaInscripcionEnum().notNull().default("nueva"),
  /** boton_flotante · ingreso · menu. */
  origen: text().notNull(),
  /** Ruta desde la que se envió. */
  pagina: text(),
  /** true si el oficio escrito menciona un servicio que LasTresB no ofrece: se guarda y se marca para revisión. */
  revisar: boolean().notNull().default(false),
  autorizaDatos: boolean().notNull().default(false),
  consentimientoVersion: text(),
  ip: text(),
  userAgent: text(),
  contactadaPor: text().references(() => user.id),
  contactadaEn: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Demanda sin cubrir: alguien pidió un servicio sin proveedores suficientes y dejó su WhatsApp (opcional)
 * para que le avisemos. Se muestra en el backoffice (B7). El WhatsApp es dato personal: solo se guarda con autorización.
 */
export const solicitudesServicio = pgTable("solicitudes_servicio", {
  id: uuid().primaryKey().defaultRandom(),
  /** Oficio elegido (slug) o null si escribió texto libre. */
  oficioSlug: text(),
  textoLibre: text(),
  localidadId: integer().references(() => localidades.id),
  whatsapp: text(),
  autorizaDatos: boolean().notNull().default(false),
  estado: estadoSolicitudServicioEnum().notNull().default("nueva"),
  /** false si el texto menciona un servicio que LasTresB no ofrece: se guarda pero no cuenta como demanda a cubrir. */
  cuentaComoDemanda: boolean().notNull().default(true),
  // Banner «¿Qué estás buscando?»: quién pide, dónde está y qué se le mostró. Datos del negocio: nunca se borran por contacto.
  nombre: text(),
  categoriaId: integer().references(() => categorias.id),
  /** Dirección que escribió el comprador (opcional); con ella o con su ubicación se ordenan los proveedores por cercanía. */
  direccion: text(),
  lat: real(),
  lng: real(),
  /** Banner desde el que llegó (home-hero, categorias, buscar-sin-resultados…). */
  origenBanner: text(),
  /** Cuántos proveedores se le mostraron; 0 = «te enviaremos tus proveedores por WhatsApp». */
  resultados: integer(),
  /** Los primeros proveedores que se le mostraron (foto del momento de la búsqueda), para el seguimiento. */
  proveedoresMostrados: jsonb().$type<{ slug: string; nombre: string }[]>(),
  /** Versión de la política de tratamiento de datos que autorizó, con IP y navegador. */
  consentimientoVersion: text(),
  ip: text(),
  userAgent: text(),
  /** Seguimiento (backoffice): quién lleva el caso y cuándo toca volver a mirarlo. */
  responsableId: text().references(() => user.id),
  proximaAccionEn: date(),
  actualizadaEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});