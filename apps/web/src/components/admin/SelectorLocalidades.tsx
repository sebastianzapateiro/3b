"use client";

/**
 * Localidades de un proveedor (CU-51, B1): Bogotá agrupada por zona (Norte, Sur…) y Cartagena aparte, con «Toda Bogotá»,
 * «Toda Cartagena», «Toda la zona», contador y chips compactos. Cada ciudad solo marca las suyas.
 * Envía cada localidad marcada como `localidad` (mismo contrato); los botones solo marcan.
 */
import { useMemo, useState } from "react";
import { CIUDADES, type Ciudad } from "@las3b/shared";

type Loc = { id: number; nombre: string; ciudad: string };

const ZONAS_BOGOTA: { nombre: string; slugs: string[] }[] = [
  { nombre: "Norte", slugs: ["usaquen", "chapinero"] },
  { nombre: "Noroccidente", slugs: ["suba", "barrios-unidos", "engativa"] },
  { nombre: "Centro y Oriente", slugs: ["santa-fe", "la-candelaria", "teusaquillo", "los-martires", "antonio-narino", "puente-aranda", "san-cristobal"] },
  { nombre: "Suroccidente", slugs: ["kennedy", "bosa", "fontibon"] },
  { nombre: "Sur", slugs: ["rafael-uribe-uribe", "ciudad-bolivar", "usme", "tunjuelito", "sumapaz"] },
];

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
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

type Zona = { clave: string; nombre: string; locs: Loc[] };

/** Zonas de una ciudad: Bogotá por sus 5 zonas (lo que no encaje va a «Otras zonas»); Cartagena en un solo grupo. */
function zonasDe(ciudad: Ciudad, locs: Loc[]): Zona[] {
  if (ciudad === "cartagena") return locs.length ? [{ clave: "cartagena", nombre: "Cartagena", locs }] : [];
  const porSlug = new Map(locs.map((l) => [normalizar(l.nombre), l]));
  const usados = new Set<number>();
  const zonas = ZONAS_BOGOTA.map((z) => {
    const items = z.slugs.map((s) => porSlug.get(s)).filter((l): l is Loc => Boolean(l));
    items.forEach((l) => usados.add(l.id));
    return { clave: `bogota-${z.nombre}`, nombre: z.nombre, locs: items };
  }).filter((z) => z.locs.length > 0);
  const resto = locs.filter((l) => !usados.has(l.id));
  if (resto.length > 0) zonas.push({ clave: "bogota-otras", nombre: "Otras zonas", locs: resto });
  return zonas;
}

export function SelectorLocalidades({ locs, inicial = [] }: { locs: Loc[]; inicial?: number[] }) {
  const [marcadas, setMarcadas] = useState<number[]>(inicial);

  const ciudades = useMemo(
    () =>
      (Object.keys(CIUDADES) as Ciudad[])
        .map((c) => {
          const deCiudad = locs.filter((l) => l.ciudad === c);
          return { ciudad: c, ids: deCiudad.map((l) => l.id), zonas: zonasDe(c, deCiudad) };
        })
        .filter((c) => c.ids.length > 0),
    [locs],
  );

  const alternar = (id: number) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const alternarVarias = (ids: number[]) => {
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
        {ciudades.map((c) => {
          const toda = c.ids.every((id) => marcadas.includes(id));
          return (
            <button
              key={c.ciudad}
              type="button"
              onClick={() => alternarVarias(c.ids)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${toda ? "border-verde bg-verde text-white" : "border-verde/40 bg-verde-suave text-verde-oscuro hover:bg-verde/10"}`}
            >
              <span aria-hidden="true" className={`flex size-4 items-center justify-center rounded border text-[10px] ${toda ? "border-white/60 bg-white/20" : "border-verde/40"}`}>{toda ? "✓" : ""}</span>
              {CIUDADES[c.ciudad].todo}
            </button>
          );
        })}
        {marcadas.length > 0 && (
          <button type="button" onClick={() => setMarcadas([])} className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-gris hover:text-tinta">
            Limpiar
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {ciudades.flatMap((c) => c.zonas).map((z) => {
          const ids = z.locs.map((l) => l.id);
          const n = ids.filter((id) => marcadas.includes(id)).length;
          const completa = n === ids.length && ids.length > 0;
          return (
            <div key={z.clave} className="rounded-2xl border border-borde-suave bg-crema/40 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-tinta">{z.nombre}</span>
                  {n > 0 && <span className="rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{n}</span>}
                </div>
                <button type="button" onClick={() => alternarVarias(ids)} className="text-xs font-semibold text-verde hover:text-verde-oscuro">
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
    </fieldset>
  );
}
