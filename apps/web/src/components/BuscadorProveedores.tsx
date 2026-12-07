"use client";

/**
 * P2 · Buscador predictivo de `/proveedores` (autocomplete/typeahead).
 * - En `focus` con input vacío: «Búsquedas populares» (5-6 oficios más buscados, `/api/v1/sugerencias?populares=1`).
 * - Al escribir (≥1 carácter, debounce 180 ms): sugerencias en dos niveles contra la base real
 *   (`/api/v1/sugerencias?q=`): Categoría/Oficio (badge) + Servicios específicos. Tolerante a tildes/mayúsculas.
 * - Teclado: ↑/↓ navegar, Enter seleccionar/disparar búsqueda, Escape cerrar; clic fuera cierra. Coincidencia en `<strong>`.
 * - Paleta LasTresB: fondo #FBF7F0/#FFFFFF, texto #1B2623, bordes suaves, hover #0F6B5C al 8%.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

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
};

export function BuscadorProveedores({ inicialQ = "", localidad = "", localidades = [], localidadesCartagena = [], hidden = [], base = "" }: Props) {
  const router = useRouter();
  const id = useId();
  const [texto, setTexto] = useState(inicialQ);
  const [zona, setZona] = useState(localidad);
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(-1);
  const [populares, setPopulares] = useState<Cat[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [servs, setServs] = useState<Serv[]>([]);
  const raiz = useRef<HTMLFormElement>(null);
  const control = useRef<AbortController | null>(null);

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

  function construirUrl(qv: string, servicioPuntual = false) {
    const p = new URLSearchParams(base);
    p.set("q", qv);
    if (zona) p.set("localidad", zona); else p.delete("localidad");
    for (const h of hidden) p.set(h.name, h.value);
    // Vista por defecto «Por proveedores»; «Por servicios» solo con toggle o búsqueda puntual de un servicio.
    p.set("vista", servicioPuntual ? "servicios" : "proveedores");
    p.delete("mostrar");
    return `/proveedores?${p}`;
  }

  function enviar(qv: string, servicioPuntual = false) {
    const v = qv.trim();
    if (v.length < 1) return;
    setAbierto(false);
    setActiva(-1);
    router.push(construirUrl(v, servicioPuntual));
  }

  function elegir(s: Sugerencia) {
    setTexto(s.nombre);
    enviar(s.nombre, s.grupo === "servicio");
  }

  function teclado(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") { setAbierto(false); setActiva(-1); return; }
    if (!mostrar) {
      if (e.key === "Enter") { /* nativo desactivado; enviamos */ e.preventDefault(); enviar(texto); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActiva((a) => (a + 1) % sugerencias.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiva((a) => (a <= 0 ? sugerencias.length - 1 : a - 1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const sel = activa >= 0 && activa < sugerencias.length ? sugerencias[activa] : null;
      if (sel) elegir(sel); else enviar(texto);
    }
  }

  const campo = "h-12 w-full min-w-0 flex-1 bg-transparent text-base text-tinta outline-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 focus:shadow-none focus-visible:shadow-none rounded-none appearance-none";
  const fila = "flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left text-[15px] text-tinta transition-colors";

  return (
    <form
      id="buscar"
      ref={raiz}
      role="search"
      onSubmit={(e) => { e.preventDefault(); enviar(texto); }}
      className="relative flex w-full flex-col gap-2 sm:flex-row"
    >
      {/* Input + dropdown predictivo */}
      <div className="relative flex h-12 min-w-0 items-center gap-2 rounded-[14px] border-[1.5px] border-borde-campo bg-white px-3 shadow-[0_2px_8px_rgba(27,38,35,0.05)] sm:flex-[2_1_200px] focus-within:border-[#0F6B5C] focus-within:outline-none">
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
          onChange={(e) => { setTexto(e.target.value); setAbierto(true); }}
          onFocus={() => setAbierto(true)}
          onKeyDown={teclado}
          className={campo}
        />
        {mostrar && (
          <ul id={`${id}-lista`} role="listbox" aria-label="Sugerencias de búsqueda" className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-y-auto rounded-[14px] border border-[#1B2623]/15 bg-[#FFFFFF] py-1.5 shadow-[0_12px_32px_rgba(27,38,35,0.16)]">
            {mostrarPopulares && <li className="px-3.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Búsquedas populares</li>}
            {!mostrarPopulares && (
              <>
                {nOficios > 0 && <li className="px-3.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Categorías y oficios</li>}
              </>
            )}
            {sugerencias.map((s, i) => {
              const inicioServicio = !mostrarPopulares && q.length >= 1 && i === nOficios && nOficios > 0;
              const indice = i;
              return (
                <div key={s.clave} role="presentation">
                  {inicioServicio && <div className="mt-1 border-t border-[#1B2623]/10 px-3.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[.08em] text-gris" aria-hidden="true">Servicios específicos</div>}
                  <div
                    role="option"
                    aria-selected={indice === activa}
                    className={`${fila} rounded-xl ${indice === activa ? "bg-[#FBF7F0]" : "hover:bg-[#0F6B5C]/8"}`}
                    onMouseEnter={() => setActiva(indice)}
                    onMouseDown={(e) => { e.preventDefault(); elegir(s); }}
                  >
                    <span aria-hidden="true" className="inline-block w-7 text-center text-[12px] text-[#0F6B5C]">•</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium text-[#1B2623]" title={s.etiqueta}>{q.length >= 1 && !mostrarPopulares ? resaltar(s.etiqueta, q) : s.etiqueta}</span>
                      {(s.grupo === "servicio" ? s.categoria : s.categoria) && (
                        <span className="truncate text-[12px] text-gris">{s.grupo === "servicio" ? `Servicio${s.categoria ? ` · ${s.categoria}` : ""}` : s.categoria}</span>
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

      {/* Localidad */}
      <select name="localidad" aria-label="Localidad" value={zona} onChange={(e) => setZona(e.target.value)} className="h-12 min-w-0 flex-none rounded-[14px] border-[1.5px] border-borde-campo bg-white px-3 text-base shadow-[0_2px_8px_rgba(27,38,35,0.05)] sm:flex-[1_1_140px]">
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

      <button type="submit" className="h-12 rounded-[14px] bg-ladrillo px-6 text-[15px] font-semibold text-white hover:bg-ladrillo-oscuro">Buscar</button>
    </form>
  );
}
