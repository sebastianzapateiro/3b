"use client";

/**
 * P2 · Buscador predictivo de `/proveedores` (autocomplete/typeahead con selección múltiple).
 * - En `focus` con input vacío: «Búsquedas populares» (5-6 oficios más buscados, `/api/v1/sugerencias?populares=1`).
 * - Al escribir (≥1 carácter, debounce 180 ms): sugerencias en dos niveles contra la base real
 *   (`/api/v1/sugerencias?q=`): Categoría/Oficio (badge) + Servicios específicos. Tolerante a tildes/mayúsculas.
 * - Selección múltiple: marcar/desmarcar como checkboxes (tope en lib/buscador-params.ts); los elegidos se ven como
 *   chips removibles bajo el campo. Varios servicios = OR en el filtro y orden por coincidencia (lib/busqueda.ts).
 * - La «x» del campo borra el texto y, si había una búsqueda aplicada, vuelve al listado general conservando
 *   localidad y filtros de la barra lateral. «Buscar» con el campo vacío hace lo mismo.
 * - Teclado: ↑/↓ navegar, Enter marcar/desmarcar (o buscar), Escape cerrar; clic fuera cierra. Coincidencia en `<strong>`.
 * - Paleta LasTresB: fondo #FBF7F0/#FFFFFF, texto #1B2623, bordes suaves, hover #0F6B5C al 8%.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { alternarServicio, debeLimpiarTexto, limpiarServicios, paramsBuscador, quitarServicio } from "@/lib/buscador-params";

/** Estilo común de los tres controles de la fila móvil: misma tipografía, altura y borde; solo «Buscar» lleva color. */
export const CONTROL_FILA = "flex h-12 w-full min-w-0 items-center justify-center whitespace-nowrap rounded-[14px] text-center text-[15px] font-medium leading-none";

const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function resaltar(texto: string, consulta: string) {
  const t = sinTildes(consulta).trim();
  if (!t) return <>{texto}</>;
  // Busca la coincidencia sin tildes pero preserva el texto original para resaltar.
  const normalizado = sinTildes(texto);
  const idx = normalizado.indexOf(t);
  if (idx < 0) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, idx)}
      <strong className="font-bold text-tinta">{texto.slice(idx, idx + t.length)}</strong>
      {texto.slice(idx + t.length)}
    </>
  );
}

type Cat = { nombre: string; slug: string; grupo: string | null; conteo: number };
type Serv = { nombre: string; oficio: string | null; oficioSlug: string | null };
type Sugerencia = { clave: string; nombre: string; etiqueta: string; grupo: "oficio" | "servicio"; categoria?: string | null; conteo?: number };

type Props = {
  inicialQ?: string;
  localidad?: string;
  /** Select de localidad. Si se pasa `localidades`, se renderiza. */
  localidades?: { slug: string; nombre: string }[];
  localidadesCartagena?: { slug: string; nombre: string }[];
  hidden?: { name: string; value: string }[];
  /** Parámetros base a conservar (p. ej. `insignia=...&cal=4`). */
  base?: string;
  /** Servicios u oficios ya elegidos (`servicio` repetido). */
  serviciosIniciales?: string[];
  /** Acciones previas al botón «Buscar» en la misma fila (p. ej. «Filtros» y «Ordenar» en móvil). */
  filtros?: React.ReactNode;
  ordenar?: React.ReactNode;
};

export function BuscadorProveedores({ inicialQ = "", localidad = "", localidades = [], localidadesCartagena = [], hidden = [], base = "", serviciosIniciales = [], filtros, ordenar }: Props) {
  const router = useRouter();
  const id = useId();
  const [texto, setTexto] = useState(inicialQ);
  const [zona, setZona] = useState(localidad);
  const [seleccion, setSeleccion] = useState<string[]>(() => limpiarServicios(serviciosIniciales));
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(-1);
  const [populares, setPopulares] = useState<Cat[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [servs, setServs] = useState<Serv[]>([]);
  const raiz = useRef<HTMLFormElement>(null);
  const control = useRef<AbortController | null>(null);

  // La URL manda: si cambia por otra acción (quitar chip, «Limpiar» del panel, «Borrar filtros»), el campo se actualiza.
  useEffect(() => setTexto(inicialQ), [inicialQ]);
  useEffect(() => setZona(localidad), [localidad]);
  const claveServicios = JSON.stringify(serviciosIniciales);
  useEffect(() => setSeleccion(JSON.parse(claveServicios) as string[]), [claveServicios]);

  // Cargar populares una vez.
  useEffect(() => {
    fetch("/api/v1/sugerencias?populares=1")
      .then((r) => r.json())
      .then((d: { categorias?: Cat[] }) => setPopulares(d.categorias ?? []))
      .catch(() => {});
  }, []);

  // Sugerencias con debounce 180 ms.
  useEffect(() => {
    const q = texto.trim();
    if (q.length < 1) {
      setCats([]);
      setServs([]);
      return;
    }
    const t = setTimeout(() => {
      control.current?.abort();
      const ac = new AbortController();
      control.current = ac;
      fetch(`/api/v1/sugerencias?q=${encodeURIComponent(q)}`, { signal: ac.signal })
        .then((r) => r.json())
        .then((d: { categorias?: Cat[]; servicios?: Serv[] }) => {
          setCats(d.categorias ?? []);
          setServs(d.servicios ?? []);
          setActiva(-1);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [texto]);

  // Cerrar al hacer clic fuera.
  useEffect(() => {
    function fuera(e: MouseEvent) {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  const q = texto.trim();
  const mostrarPopulares = abierto && q.length < 1;
  const sugerencias: Sugerencia[] =
    q.length < 1
      ? populares.map((c) => ({ clave: `oficio:${c.slug}`, nombre: c.nombre, etiqueta: c.nombre, grupo: "oficio", categoria: c.grupo, conteo: c.conteo }))
      : [
          ...cats.map((c) => ({ clave: `oficio:${c.slug}`, nombre: c.nombre, etiqueta: c.nombre, grupo: "oficio" as const, categoria: c.grupo, conteo: c.conteo })),
          ...servs.map((s, i) => ({ clave: `serv:${i}`, nombre: s.nombre, etiqueta: s.nombre, grupo: "servicio" as const, categoria: s.oficio })),
        ];
  const mostrar = abierto && (mostrarPopulares ? sugerencias.length > 0 : q.length >= 1 && sugerencias.length > 0);
  const nOficios = q.length < 1 ? sugerencias.length : cats.length;
  const elegido = (nombre: string) => seleccion.some((s) => s.toLowerCase() === nombre.trim().toLowerCase());

  /** Navega conservando localidad, filtros de la barra lateral y la vista; texto vacío quita `q`. */
  function ir(cambios: { q?: string; servicios?: string[] } = {}) {
    const p = paramsBuscador({ base: new URLSearchParams(base), q: cambios.q ?? texto, zona, servicios: cambios.servicios ?? seleccion, hidden });
    router.push(`/proveedores?${p}`, { scroll: false });
  }

  function alternar(nombre: string) {
    setSeleccion((s) => alternarServicio(s, nombre));
  }

  function quitar(nombre: string) {
    const siguiente = quitarServicio(seleccion, nombre);
    setSeleccion(siguiente);
    ir({ servicios: siguiente }); // se aplica de una vez, como los checkboxes del panel
  }

  function enviar() {
    setAbierto(false);
    setActiva(-1);
    ir();
  }

  function alCambiarTexto(valor: string) {
    setTexto(valor);
    setAbierto(true);
    // La «x» del campo (o borrar hasta dejarlo vacío) quita `q` de la URL y actualiza los resultados sin recargar.
    if (debeLimpiarTexto(valor, inicialQ)) ir({ q: "" });
  }

  function teclado(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") { setAbierto(false); setActiva(-1); return; }
    if (!mostrar) {
      if (e.key === "Enter") { e.preventDefault(); enviar(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiva((a) => (a + 1) % sugerencias.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiva((a) => (a <= 0 ? sugerencias.length - 1 : a - 1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const sel = activa >= 0 && activa < sugerencias.length ? sugerencias[activa] : null;
      if (sel) alternar(sel.nombre); else enviar();
    }
  }

  const campo = "h-12 w-full min-w-0 flex-1 bg-transparent text-base text-tinta outline-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 focus:shadow-none focus-visible:shadow-none rounded-none appearance-none";
  const fila = "flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left text-[15px] text-tinta transition-colors";

  return (
    <form
      id="buscar"
      ref={raiz}
      role="search"
      onSubmit={(e) => { e.preventDefault(); enviar(); }}
      className="relative flex w-full flex-col gap-2 sm:flex-row sm:items-start"
    >
      {/* Input + chips + dropdown predictivo */}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="relative flex h-12 min-w-0 items-center gap-2 rounded-[14px] border-[1.5px] border-borde-campo bg-white px-3 shadow-[0_2px_8px_rgba(27,38,35,0.05)] focus-within:border-[#0F6B5C]">
          <svg className="flex-none" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6663" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            name="q"
            type="search"
            role="combobox"
            aria-expanded={mostrar}
            aria-controls={`${id}-lista`}
            aria-autocomplete="list"
            aria-label="Servicio o clase"
            autoComplete="off"
            placeholder="Ej: plomero, clases de inglés"
            value={texto}
            onChange={(e) => alCambiarTexto(e.target.value)}
            onFocus={() => setAbierto(true)}
            onKeyDown={teclado}
            className={campo}
          />
          {mostrar && (
            <ul id={`${id}-lista`} role="listbox" aria-label="Sugerencias de búsqueda" aria-multiselectable="true" className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-y-auto rounded-[14px] border border-[#1B2623]/15 bg-[#FFFFFF] py-1.5 shadow-[0_12px_32px_rgba(27,38,35,0.16)]">
              {mostrarPopulares && <li className="px-3.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Búsquedas populares</li>}
              {!mostrarPopulares && nOficios > 0 && <li className="px-3.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Categorías y oficios</li>}
              {sugerencias.map((s, i) => {
                const inicioServicio = !mostrarPopulares && q.length >= 1 && i === nOficios && nOficios > 0;
                const indice = i;
                const marcado = elegido(s.nombre);
                return (
                  <div key={s.clave} role="presentation">
                    {inicioServicio && <div className="mt-1 border-t border-[#1B2623]/10 px-3.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Servicios específicos</div>}
                    <div
                      role="option"
                      aria-selected={marcado}
                      className={`${fila} cursor-pointer rounded-xl ${indice === activa ? "bg-[#FBF7F0]" : "hover:bg-[#0F6B5C]/8"}`}
                      onMouseEnter={() => setActiva(indice)}
                      onMouseDown={(e) => { e.preventDefault(); alternar(s.nombre); }}
                    >
                      <span aria-hidden="true" className={`flex size-[18px] flex-none items-center justify-center rounded-[5px] border-[1.5px] ${marcado ? "border-[#0F6B5C] bg-[#0F6B5C] text-white" : "border-borde-campo bg-white text-transparent"}`}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={`truncate ${marcado ? "font-semibold" : "font-medium"} text-[#1B2623]`} title={s.etiqueta}>{q.length >= 1 && !mostrarPopulares ? resaltar(s.etiqueta, q) : s.etiqueta}</span>
                        {s.categoria && (
                          <span className="truncate text-[12px] text-gris">{s.grupo === "servicio" ? `Servicio · ${s.categoria}` : s.categoria}</span>
                        )}
                      </span>
                      <span className={`flex-none rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${s.grupo === "servicio" ? "bg-[#0F6B5C]/10 text-[#0F6B5C]" : "bg-[#FBF7F0] text-gris"}`}>
                        {s.grupo === "servicio" ? "Servicio" : "Oficio"}
                      </span>
                      {s.grupo === "oficio" && typeof s.conteo === "number" && s.conteo > 0 && <span className="flex-none text-[12px] text-gris">{s.conteo}</span>}
                    </div>
                  </div>
                );
              })}
            </ul>
          )}
        </div>

        {/* Chips de lo elegido: cada uno se quita solo y actualiza los resultados. */}
        {seleccion.length > 0 && (
          <ul aria-label="Servicios seleccionados" className="flex flex-wrap gap-1.5">
            {seleccion.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => quitar(s)}
                  aria-label={`Quitar ${s}`}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-verde bg-verde-claro px-2.5 text-[12px] font-semibold text-verde-oscuro hover:bg-verde-suave"
                >
                  {s}
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Localidad: solo en escritorio; en móvil vive dentro del modal «Filtros» (el valor se conserva igual). */}
      <select name="localidad" aria-label="Localidad" value={zona} onChange={(e) => setZona(e.target.value)} className="hidden h-12 min-w-0 flex-none rounded-[14px] border-[1.5px] border-borde-campo bg-white px-3 text-base shadow-[0_2px_8px_rgba(27,38,35,0.05)] sm:block sm:flex-[1_1_140px]">
        <option value="">Todas las zonas</option>
        <optgroup label="Bogotá">
          <option value="bogota">Toda Bogotá</option>
          {localidades.map((l) => <option key={l.slug} value={l.slug}>{l.nombre}</option>)}
        </optgroup>
        {localidadesCartagena.length > 0 && (
          <optgroup label="Cartagena">
            <option value="cartagena">Toda Cartagena</option>
            {localidadesCartagena.map((l) => <option key={l.slug} value={l.slug}>{l.nombre}</option>)}
          </optgroup>
        )}
      </select>

      {hidden.map((h) => <input key={h.name + h.value} type="hidden" name={h.name} value={h.value} />)}
      {seleccion.map((s) => <input key={`servicio-${s}`} type="hidden" name="servicio" value={s} />)}

      {/* Móvil: «Filtros» + «Ordenar» + «Buscar» en una fila 30/30/40; escritorio: solo «Buscar» junto al resto del formulario. */}
      <div className="grid w-full min-w-0 grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,4fr)] items-center gap-2 sm:flex sm:w-auto">
        {filtros}
        {ordenar}
        <button type="submit" className={`${CONTROL_FILA} flex-1 border-[1.5px] border-transparent bg-ladrillo px-3 text-white hover:bg-ladrillo-oscuro`}>Buscar</button>
      </div>
    </form>
  );
}
