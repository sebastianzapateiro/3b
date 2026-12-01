"use client";

/**
<<<<<<< HEAD
 * Localidades de un proveedor (CU-51, B1): agrupadas por zona, con «Toda Bogotá», «Toda la zona»,
 * contador y chips compactos. Envía cada localidad marcada como `localidad` (mismo contrato); los botones solo marcan.
 */
import { useMemo, useState } from "react";
=======
 * Localidades de un proveedor para el equipo (CU-51, B1): casillas en 3 columnas agrupadas por ciudad, con «Todo Bogotá»
 * y «Toda Cartagena» primero en su grupo, que marcan o desmarcan las de esa ciudad.
 * Envía cada localidad marcada como `localidad` (el servidor no cambia); los «Todo…» solo ayudan a marcar y no se envían.
 */
import { useState } from "react";
import { CIUDADES, type Ciudad } from "@las3b/shared";
>>>>>>> 3f9124c0d2395acab3bc5189e8fddd86f53d4aa4

type Loc = { id: number; nombre: string };

<<<<<<< HEAD
const ZONAS: { nombre: string; slugs: string[] }[] = [
  { nombre: "Norte", slugs: ["usaquen", "chapinero"] },
  { nombre: "Noroccidente", slugs: ["suba", "barrios-unidos", "engativa"] },
  { nombre: "Centro y Oriente", slugs: ["santa-fe", "la-candelaria", "teusaquillo", "los-martires", "antonio-narino", "puente-aranda", "san-cristobal"] },
  { nombre: "Suroccidente", slugs: ["kennedy", "bosa", "fontibon"] },
  { nombre: "Sur", slugs: ["rafael-uribe-uribe", "ciudad-bolivar", "usme", "tunjuelito", "sumapaz"] },
];

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function ChipLoc({ loc, marcada, alCambiar }: { loc: Loc; marcada: boolean; alCambiar: () => void }) {
  return (
    <label className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:text-sm ${marcada ? "border-verde bg-verde text-white" : "border-borde-campo bg-white text-tinta-2 hover:border-verde/50 hover:bg-piedra"}`}>
      <input type="checkbox" name="localidad" value={loc.id} checked={marcada} onChange={alCambiar} className="sr-only" />
      <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${marcada ? "border-white/60 bg-white/20 text-white" : "border-borde-campo text-transparent"}`}>✓</span>
      {loc.nombre}
    </label>
  );
}

export function SelectorLocalidades({ locs, inicial = [] }: { locs: Loc[]; inicial?: number[] }) {
  const [marcadas, setMarcadas] = useState<number[]>(inicial);

  const grupos = useMemo(() => {
    const porSlug = new Map(locs.map((l) => [normalizar(l.nombre), l]));
    const usados = new Set<number>();
    const zonas = ZONAS.map((z) => {
      const items = z.slugs.map((s) => porSlug.get(s)).filter((l): l is Loc => Boolean(l));
      items.forEach((l) => usados.add(l.id));
      return { nombre: z.nombre, locs: items };
    }).filter((z) => z.locs.length > 0);
    const resto = locs.filter((l) => !usados.has(l.id));
    if (resto.length > 0) zonas.push({ nombre: "Otras zonas", locs: resto });
    return zonas;
  }, [locs]);

  const idsTodas = useMemo(() => locs.map((l) => l.id), [locs]);
  const todoBogota = locs.length > 0 && marcadas.length === locs.length;

  const alternar = (id: number) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const alternarZona = (ids: number[]) => {
    const completa = ids.every((id) => marcadas.includes(id));
    setMarcadas((m) => (completa ? m.filter((id) => !ids.includes(id)) : [...new Set([...m, ...ids])]));
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-semibold">Localidades donde trabaja</legend>
        <span className="rounded-full bg-piedra px-2.5 py-1 text-xs font-medium text-tinta-2">
          {marcadas.length} de {locs.length} seleccionadas
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMarcadas(todoBogota ? [] : idsTodas)}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${todoBogota ? "border-verde bg-verde text-white" : "border-verde/40 bg-verde-suave text-verde-oscuro hover:bg-verde/10"}`}
        >
          <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${todoBogota ? "border-white/60 bg-white/20" : "border-verde/40"}`}>{todoBogota ? "✓" : ""}</span>
          Toda Bogotá
        </button>
        {marcadas.length > 0 && (
          <button type="button" onClick={() => setMarcadas([])} className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-gris hover:text-tinta">
            Limpiar
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {grupos.map((z) => {
          const ids = z.locs.map((l) => l.id);
          const n = ids.filter((id) => marcadas.includes(id)).length;
          const completa = n === ids.length && ids.length > 0;
          return (
            <div key={z.nombre} className="rounded-2xl border border-borde-suave bg-crema/40 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-tinta">{z.nombre}</span>
                  {n > 0 && <span className="rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{n}</span>}
                </div>
                <button type="button" onClick={() => alternarZona(ids)} className="text-xs font-semibold text-verde hover:text-verde-oscuro">
                  {completa ? "Quitar zona" : "Toda la zona"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {z.locs.map((l) => <ChipLoc key={l.id} loc={l} marcada={marcadas.includes(l.id)} alCambiar={() => alternar(l.id)} />)}
              </div>
            </div>
          );
        })}
      </div>
=======
export function SelectorLocalidades({ locs, inicial = [] }: { locs: { id: number; nombre: string; ciudad: string }[]; inicial?: number[] }) {
  const [marcadas, setMarcadas] = useState<number[]>(inicial);
  const grupos = (Object.keys(CIUDADES) as Ciudad[]).map((c) => ({ ciudad: c, locs: locs.filter((l) => l.ciudad === c) })).filter((g) => g.locs.length > 0);
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-2 text-sm font-semibold">Localidades donde trabaja</legend>
      {grupos.map((g) => {
        const ids = g.locs.map((l) => l.id);
        const todas = ids.every((id) => marcadas.includes(id));
        return (
          <div key={g.ciudad} className="flex flex-col gap-0.5">
            {grupos.length > 1 && <span className="px-2 pt-2 text-[13px] font-bold uppercase tracking-[0.6px] text-gris">{CIUDADES[g.ciudad].nombre}</span>}
            <div className="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
              <label className={`${casilla} font-semibold`}>
                <input type="checkbox" checked={todas} onChange={() => setMarcadas((m) => (todas ? m.filter((id) => !ids.includes(id)) : [...new Set([...m, ...ids])]))} className="size-[18px] accent-verde" />
                {CIUDADES[g.ciudad].todo}
              </label>
              {g.locs.map((l) => (
                <label key={l.id} className={casilla}>
                  <input type="checkbox" name="localidad" value={l.id} checked={marcadas.includes(l.id)} onChange={() => setMarcadas((m) => (m.includes(l.id) ? m.filter((x) => x !== l.id) : [...m, l.id]))} className="size-[18px] accent-verde" />
                  {l.nombre}
                </label>
              ))}
            </div>
          </div>
        );
      })}
>>>>>>> 3f9124c0d2395acab3bc5189e8fddd86f53d4aa4
    </fieldset>
  );
}