"use client";

/**
<<<<<<< HEAD
 * Alta asistida (CU-51) · "Qué ofrece y dónde": oficios buscables y agrupados por categoría, localidades por zona,
 * y primer servicio. Mantiene el contrato del formulario: `categoria`, `localidad`, `servicioCategoria`, `servicio`.
=======
 * Alta asistida (CU-51) · «Qué ofrece y dónde»: oficios, localidades y el primer servicio, con estado propio
 * (el servicio depende de los oficios marcados). Las localidades están en SelectorLocalidades (3 columnas, «Toda Bogotá» y «Toda Cartagena»). Envía los mismos campos de siempre: `categoria`, `localidad`, `servicioCategoria`, `servicio`.
>>>>>>> 3f9124c0d2395acab3bc5189e8fddd86f53d4aa4
 */
import { useMemo, useState } from "react";
import { CATEGORIAS, SINONIMOS_POR_OFICIO } from "@las3b/shared";
import { SelectorLocalidades } from "@/components/admin/SelectorLocalidades";
import { SelectorServicio, type OficioServicio } from "@/components/panel/SelectorServicio";

type Cat = OficioServicio; // { id, nombre, slug }

<<<<<<< HEAD
function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function Pill({
  activa,
  onClick,
  children,
  className = "",
}: {
  activa: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:text-sm ${
        activa
          ? "border-verde bg-verde text-white"
          : "border-borde-campo bg-white text-tinta-2 hover:border-verde/50 hover:bg-piedra"
      } ${className}`}
    >
      <span aria-hidden="true" className={`flex size-4 flex-none items-center justify-center rounded border text-[10px] ${activa ? "border-white/60 bg-white/20 text-white" : "border-borde-campo text-transparent"}`}>✓</span>
      <span className="text-left">{children}</span>
    </button>
  );
}

export function OfreceYDonde({
  cats,
  locs,
  sugeridos,
  claseCampo,
}: {
  cats: Cat[];
  locs: { id: number; nombre: string }[];
  sugeridos: Record<number, string[]>;
  claseCampo: string;
}) {
=======
export function OfreceYDonde({ cats, locs, sugeridos, claseCampo }: { cats: OficioServicio[]; locs: { id: number; nombre: string; ciudad: string }[]; sugeridos: Record<number, string[]>; claseCampo: string }) {
>>>>>>> 3f9124c0d2395acab3bc5189e8fddd86f53d4aa4
  const [oficios, setOficios] = useState<number[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});

  const porId = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats]);

  const grupos = useMemo(() => {
    const porSlug = new Map(cats.map((c) => [c.slug, c]));
    return CATEGORIAS.map((padre) => {
      const items = padre.subcategorias
        .map((sub) => {
          const db = porSlug.get(sub.slug);
          if (!db) return null;
          const sinonimos = SINONIMOS_POR_OFICIO[sub.slug] ?? [];
          const haystack = normalizar(
            [db.nombre, padre.nombre, sub.detalle ?? "", sub.claves, sub.seo.principal, ...sub.seo.relacionadas, ...sub.seo.problemas, ...sinonimos].join(" "),
          );
          return { db, padre: padre.nombre, padreSlug: padre.slug, detalle: sub.detalle, haystack };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      return { nombre: padre.nombre, slug: padre.slug, items };
    }).filter((g) => g.items.length > 0);
  }, [cats]);

  const q = normalizar(busqueda);
  const resultados = useMemo(() => {
    if (!q) return [];
    return grupos.flatMap((g) => g.items.filter((i) => i.haystack.includes(q)).map((i) => ({ ...i, grupo: g.nombre })));
  }, [grupos, q]);

  const alternar = (id: number) => setOficios((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleGrupo = (slug: string, tieneSeleccion: boolean) => setAbiertas((a) => ({ ...a, [slug]: !(a[slug] ?? tieneSeleccion) }));
  const estaAbierto = (slug: string, tieneSeleccion: boolean) => abiertas[slug] ?? tieneSeleccion;

  return (
    <>
      <fieldset className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-semibold">Oficios <span className="font-normal text-gris">(puede tener varios)</span></legend>
          <span className="rounded-full bg-piedra px-2.5 py-1 text-xs font-medium text-tinta-2">
            {oficios.length} {oficios.length === 1 ? "seleccionado" : "seleccionados"}
          </span>
        </div>

        {/* Envío del formulario: mismo nombre/campo que antes. */}
        {oficios.map((id) => <input key={id} type="hidden" name="categoria" value={id} />)}

        <div className="flex flex-col gap-2 rounded-2xl border border-borde-suave bg-crema/30 p-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-gris">Seleccionados</span>
          {oficios.length === 0 ? (
            <p className="text-sm text-gris">Aún no has elegido oficios. Busca o abre una categoría para seleccionar.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {oficios.map((id) => {
                const c = porId.get(id);
                if (!c) return null;
                return (
                  <span key={id} className="inline-flex items-center gap-1 rounded-full bg-verde px-3 py-1 text-xs font-semibold text-white sm:text-sm">
                    {c.nombre}
                    <button type="button" onClick={() => alternar(id)} aria-label={`Quitar ${c.nombre}`} className="ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-white/80 hover:bg-white/20 hover:text-white">×</button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative">
          <label htmlFor="buscar-oficio" className="sr-only">Buscar oficio o categoría</label>
          <input
            id="buscar-oficio"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar oficio o categoría... ej. cursos, plomería, inglés"
            className={`${claseCampo} pr-10`}
            autoComplete="off"
          />
          {busqueda && (
            <button type="button" onClick={() => setBusqueda("")} aria-label="Limpiar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 text-gris hover:text-tinta">×</button>
          )}
        </div>

        {q ? (
          <div className="flex flex-col gap-2">
            <span className="text-xs text-gris">{resultados.length} {resultados.length === 1 ? "resultado" : "resultados"}</span>
            {resultados.length === 0 ? (
              <p className="rounded-xl bg-piedra px-3 py-3 text-sm text-tinta-2">No encontramos oficios con “{busqueda}”. Prueba con otro nombre, categoría o palabra clave.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {resultados.map((r) => (
                  <Pill key={r.db.id} activa={oficios.includes(r.db.id)} onClick={() => alternar(r.db.id)}>
                    {r.db.nombre} <span className={oficios.includes(r.db.id) ? "text-white/75" : "text-gris"}>· {r.grupo}</span>
                  </Pill>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {grupos.map((g) => {
              const seleccionados = g.items.filter((i) => oficios.includes(i.db.id)).length;
              const abierto = estaAbierto(g.slug, seleccionados > 0);
              return (
                <div key={g.slug} className="overflow-hidden rounded-2xl border border-borde-suave bg-white">
                  <button
                    type="button"
                    onClick={() => toggleGrupo(g.slug, seleccionados > 0)}
                    aria-expanded={abierto}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-crema/40"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-semibold text-tinta">{g.nombre}</span>
                      <span className="flex-none text-xs text-gris">{g.items.length}</span>
                      {seleccionados > 0 && <span className="flex-none rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{seleccionados}</span>}
                    </span>
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={`size-5 flex-none text-gris transition ${abierto ? "rotate-180" : ""}`}><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
                  </button>
                  {abierto && (
                    <div className="flex flex-wrap gap-1.5 border-t border-borde-suave px-4 py-3">
                      {g.items.map((i) => (
                        <Pill key={i.db.id} activa={oficios.includes(i.db.id)} onClick={() => alternar(i.db.id)}>
                          {i.db.nombre}
                        </Pill>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </fieldset>

      <SelectorLocalidades locs={locs} />

      <div className="flex flex-wrap gap-3.5">
        <SelectorServicio
          oficios={cats}
          sugeridos={sugeridos}
          mostrarOficio
          soloEstos={oficios}
          opcional
          oficioCampo="servicioCategoria"
          nombreCampo="servicio"
          etiquetaOficio="Oficio del primer servicio"
          etiquetaServicio="Primer servicio"
          claseCampo={claseCampo}
          claseGrupo="flex flex-col gap-1.5 flex-[1_1_100%]"
        />
        <span className="text-xs text-gris">Cada servicio va atado a un oficio marcado arriba. Más servicios se agregan después, en el perfil del proveedor.</span>
      </div>
    </>
  );
}