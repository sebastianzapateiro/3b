"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SINONIMOS_POR_OFICIO, TODAS_LAS_SUBCATEGORIAS } from "@las3b/shared";

type Oficio = { id: number | string; nombre: string; slug?: string; grupo?: string };

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function preparar(oficios: Oficio[], porSlug: boolean) {
  const mapa = new Map(TODAS_LAS_SUBCATEGORIAS.map(({ sub }) => [sub.slug, sub]));
  return oficios
    .map((o) => {
      const slug = o.slug ?? String(o.id);
      const sub = mapa.get(slug);
      const sinonimos = SINONIMOS_POR_OFICIO[slug] ?? [];
      const haystack = normalizar([o.nombre, o.grupo ?? "", sub?.claves ?? "", ...(sub?.seo.relacionadas ?? []), ...sinonimos].join(" "));
      return { valor: String(porSlug ? (o.slug ?? o.id) : o.id), nombre: o.nombre, slug, haystack };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));
}

type Opcion = ReturnType<typeof preparar>[number];

function ComboboxOficio({
  indice,
  etiqueta,
  opciones,
  valor,
  excluidos,
  onChange,
  onQuitar,
  obligatorio,
}: {
  indice: number;
  etiqueta: string;
  opciones: Opcion[];
  valor: string;
  excluidos: Set<string>;
  onChange: (v: string) => void;
  onQuitar?: () => void;
  obligatorio: boolean;
}) {
  const seleccionada = opciones.find((o) => o.valor === valor);
  const [texto, setTexto] = useState(seleccionada?.nombre ?? "");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const raizRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listaId = `oficio-lista-${indice}`;

  useEffect(() => { setTexto(seleccionada?.nombre ?? ""); }, [seleccionada?.nombre, valor]);

  useEffect(() => {
    function fuera(e: MouseEvent) { if (!raizRef.current?.contains(e.target as Node)) { setAbierto(false); setActivo(-1); setTexto(seleccionada?.nombre ?? ""); } }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [seleccionada?.nombre]);

  const q = normalizar(texto);
  const filtradas = useMemo(() => {
    const disponibles = opciones.filter((o) => !excluidos.has(o.valor) || o.valor === valor);
    if (!abierto) return disponibles;
    if (!q) return disponibles;
    // Si el texto es exactamente el seleccionado, mostrar toda la lista al abrir por flecha/click.
    if (seleccionada && normalizar(seleccionada.nombre) === q) return disponibles;
    return disponibles.filter((o) => o.haystack.includes(q));
  }, [opciones, excluidos, valor, q, abierto, seleccionada]);

  function elegir(o: Opcion) {
    onChange(o.valor);
    setTexto(o.nombre);
    setAbierto(false);
    setActivo(-1);
  }

  function alEscribir(v: string) {
    setTexto(v);
    setAbierto(true);
    setActivo(-1);
    if (valor) onChange("");
  }

  function alTecla(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAbierto(true); setActivo((i) => Math.min(i + 1, filtradas.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActivo((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (abierto && activo >= 0 && filtradas[activo]) elegir(filtradas[activo]); }
    else if (e.key === "Escape") { setAbierto(false); setActivo(-1); setTexto(seleccionada?.nombre ?? ""); }
  }

  return (
    <div ref={raizRef} className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`oficio-${indice}`} className="text-sm font-semibold">{etiqueta}</label>
        {onQuitar && <button type="button" onClick={onQuitar} className="text-sm font-semibold text-gris hover:text-ladrillo">Quitar</button>}
      </div>
      <div className="relative">
        <input
          ref={inputRef}
          id={`oficio-${indice}`}
          role="combobox"
          aria-expanded={abierto}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-activedescendant={abierto && activo >= 0 ? `oficio-op-${indice}-${activo}` : undefined}
          autoComplete="off"
          value={texto}
          placeholder="Escribe o elige un oficio"
          onChange={(e) => alEscribir(e.target.value)}
          onFocus={() => setAbierto(true)}
          onKeyDown={alTecla}
          className="h-12 w-full rounded-campo border-[1.5px] border-borde-campo bg-white px-4 pr-11 text-base"
        />
        {obligatorio && <input tabIndex={-1} aria-hidden="true" className="absolute h-0 w-0 opacity-0" value={valor} onChange={() => {}} required />}
        <button
          type="button"
          aria-label={abierto ? "Cerrar lista de oficios" : "Abrir lista de oficios"}
          onClick={() => { setAbierto((a) => !a); setActivo(-1); inputRef.current?.focus(); }}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gris hover:text-tinta"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={`size-5 transition ${abierto ? "rotate-180" : ""}`}><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
        </button>

        {abierto && (
          <ul id={listaId} role="listbox" className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-borde-suave bg-white py-1 shadow-lg">
            {filtradas.length === 0 ? (
              <li className="px-4 py-3 text-sm text-gris">No encontramos oficios con “{texto}”.</li>
            ) : filtradas.map((o, i) => (
              <li
                key={o.valor}
                id={`oficio-op-${indice}-${i}`}
                role="option"
                aria-selected={o.valor === valor}
                onMouseDown={(e) => { e.preventDefault(); elegir(o); }}
                onMouseEnter={() => setActivo(i)}
                className={`cursor-pointer px-4 py-2.5 text-sm ${i === activo ? "bg-verde-suave text-verde-oscuro" : "text-tinta"} ${o.valor === valor ? "font-semibold" : ""}`}
              >
                {o.nombre}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function SelectorOficiosIngreso({ oficios, elegidos = [], maximo = 3, porSlug = false }: { oficios: Oficio[]; elegidos?: (number | string)[]; maximo?: number; porSlug?: boolean }) {
  const opciones = useMemo(() => preparar(oficios, porSlug), [oficios, porSlug]);
  const inicial = elegidos.slice(0, maximo).map(String);
  const [seleccion, setSeleccion] = useState<string[]>(inicial.length > 0 ? inicial : [""]);

  const valores = seleccion.filter(Boolean);
  const setEn = (i: number, v: string) => setSeleccion((prev) => prev.map((x, idx) => (idx === i ? v : x)));
  const quitar = (i: number) => setSeleccion((prev) => prev.filter((_, idx) => idx !== i));
  const agregar = () => setSeleccion((prev) => (prev.length >= maximo ? prev : [...prev, ""]));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-semibold">¿Qué oficios ofreces?</legend>
      {valores.map((v) => <input key={v} type="hidden" name="categoria" value={v} />)}

      <div className="flex flex-col gap-4">
        {seleccion.map((valor, i) => {
          const excluidos = new Set(valores.filter((v) => v !== valor));
          return (
            <ComboboxOficio
              key={i}
              indice={i}
              etiqueta={i === 0 ? "Oficio principal" : `Oficio adicional ${i}`}
              opciones={opciones}
              valor={valor}
              excluidos={excluidos}
              onChange={(v) => setEn(i, v)}
              onQuitar={i > 0 ? () => quitar(i) : undefined}
              obligatorio={i === 0}
            />
          );
        })}
      </div>

      {seleccion.length < maximo && seleccion.every(Boolean) && (
        <button type="button" onClick={agregar} className="self-start text-sm font-semibold text-verde hover:text-verde-oscuro">
          + Agregar otro oficio
        </button>
      )}
      <p className="text-sm text-gris">Puedes elegir hasta {maximo} oficios. Cada servicio que ofrezcas va dentro de uno de estos oficios.</p>
    </fieldset>
  );
}
