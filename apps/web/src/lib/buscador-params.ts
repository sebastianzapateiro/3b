/**
 * P2 · Parámetros del buscador de /proveedores (CU-01): texto libre `q`, localidad y selección múltiple de
 * servicios u oficios en `servicio` (repetido). Funciones puras para poder probarlas sin navegador.
 *
 * Semántica de la selección (documentada también en lib/busqueda.ts):
 * - varios servicios elegidos se combinan con OR (basta con uno para no dejar la pantalla vacía),
 * - el orden muestra primero a quien cumple más: 3/3, 2/3, 1/3.
 */
export const MAX_SERVICIOS = 8;

/** Lista de servicios seleccionados sin vacíos, sin repetidos (sin distinguir mayúsculas) y con tope. */
export function limpiarServicios(lista: readonly (string | null | undefined)[]): string[] {
  const vistos = new Set<string>();
  const salida: string[] = [];
  for (const crudo of lista) {
    const valor = (crudo ?? "").trim().replace(/\s+/g, " ");
    const clave = valor.toLowerCase();
    if (!valor || vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push(valor);
    if (salida.length >= MAX_SERVICIOS) break;
  }
  return salida;
}

/** Selección de servicios guardada en la URL (`?servicio=Plomería&servicio=Electricidad`). */
export function serviciosDesdeParams(p: URLSearchParams): string[] {
  return limpiarServicios(p.getAll("servicio"));
}

/** Marca o desmarca un servicio, como un checkbox: devuelve la selección nueva. */
export function alternarServicio(seleccion: readonly string[], nombre: string): string[] {
  const clave = nombre.trim().toLowerCase();
  const ya = seleccion.some((s) => s.toLowerCase() === clave);
  return limpiarServicios(ya ? seleccion.filter((s) => s.toLowerCase() !== clave) : [...seleccion, nombre]);
}

/** Quita uno solo y conserva el resto de la selección. */
export function quitarServicio(seleccion: readonly string[], nombre: string): string[] {
  const clave = nombre.trim().toLowerCase();
  return seleccion.filter((s) => s.toLowerCase() !== clave);
}

/**
 * Query de una acción del buscador (buscar, quitar un chip o limpiar el texto con la «x»):
 * conserva localidad y los filtros de la barra lateral (`hidden`), escribe `q` y los `servicio` elegidos,
 * y borra `mostrar` para volver al primer lote. Un texto vacío quita `q` de la URL.
 * `vista`, si se indica, manda sobre la de `hidden`.
 */
export function paramsBuscador(o: {
  base?: URLSearchParams;
  q?: string;
  zona?: string;
  servicios?: readonly string[];
  vista?: string;
  hidden?: { name: string; value: string }[];
}): URLSearchParams {
  const p = new URLSearchParams(o.base ?? "");
  const administrados = new Set(["q", "servicio", "localidad", "vista", "mostrar"]);
  for (const k of administrados) p.delete(k);
  for (const h of o.hidden ?? []) if (!administrados.has(h.name)) p.append(h.name, h.value);
  const q = (o.q ?? "").trim();
  if (q) p.set("q", q);
  if (o.zona) p.set("localidad", o.zona);
  for (const s of limpiarServicios(o.servicios ?? [])) p.append("servicio", s);
  const vista = o.vista ?? (o.hidden ?? []).find((h) => h.name === "vista")?.value;
  if (vista) p.set("vista", vista);
  return p;
}

/** ¿Al borrar el texto hay que volver al listado? Sí si había una búsqueda aplicada en la URL. */
export function debeLimpiarTexto(textoNuevo: string, textoAplicado: string): boolean {
  return textoNuevo === "" && textoAplicado.trim() !== "";
}
