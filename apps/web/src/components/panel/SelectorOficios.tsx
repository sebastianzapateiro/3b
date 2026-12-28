"use client";

/**
 * Oficios del proveedor con UX moderna: buscador, acordeones por categoría, chips seleccionados y límite.
 * Mantiene contrato: emite `name="categoria"` (id o slug si `porSlug`). Usado en /ingreso, /panel/alta y /panel/perfil.
 */
import { useMemo, useState } from "react";
import { AVISO_SERVICIOS_SALUD, CATEGORIAS, esOficioConAvisoSalud, SINONIMOS_POR_OFICIO } from "@las3b/shared";

type Oficio = { id: number | string; nombre: string; slug?: string; grupo?: string };

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function Pill({ activa, onClick, children, disabled }: { activa: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      disabled={disabled && !activa}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:text-sm ${
        activa ? "border-verde bg-verde text-white" : "border-borde-campo bg-white text-tinta-2 hover:border-verde/50 hover:bg-piedra"
      } ${disabled && !activa ? "cursor-not-allowed opacity-45" : ""}`}
    >
      <span aria-hidden="true" className={`flex size-4 flex-none items-center justify-center rounded border text-[10px] ${activa ? "border-white/60 bg-white/20 text-white" : "border-borde-campo text-transparent"}`}>✓</span>
      <span className="text-left">{children}</span>
    </button>
  );
}

export function SelectorOficios({ oficios, elegidos, maximo = 3, porSlug = false }: { oficios: Oficio[]; elegidos: (number | string)[]; maximo?: number; porSlug?: boolean }) {
  const [seleccion, setSeleccion] = useState<string[]>(elegidos.slice(0, maximo).map(String));
  const [busqueda, setBusqueda] = useState("");
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});

  const valorDe = (o: Oficio) => String(porSlug ? (o.slug ?? o.id) : o.id);
  const porValor = useMemo(() => new Map(oficios.map((o) => [valorDe(o), o])), [oficios, porSlug]);
  const grupos = useMemo(() => {
    const porSlug = new Map(oficios.map((o) => [o.slug ?? normalizar(o.nombre).replace(/\s+/g, "-"), o]));
    const usados = new Set<string>();
    const base = CATEGORIAS.map((padre) => {
      const items = padre.subcategorias.map((sub) => {
        const o = oficios.find((x) => x.slug === sub.slug) ?? porSlug.get(sub.slug);
        if (!o) return null;
        const valor = valorDe(o);
        usados.add(valor);
        const sinonimos = SINONIMOS_POR_OFICIO[sub.slug] ?? [];
        const haystack = normalizar([o.nombre, padre.nombre, o.grupo ?? "", sub.detalle ?? "", sub.claves, ...sub.seo.relacionadas, ...sinonimos].join(" "));
        return { o, valor, padre: padre.nombre, padreSlug: padre.slug, haystack };
      }).filter((x): x is NonNullable<typeof x> => Boolean(x));
      return { nombre: padre.nombre, slug: padre.slug, items };
    }).filter((g) => g.items.length > 0);
    const resto = oficios.filter((o) => !usados.has(valorDe(o)));
    if (resto.length > 0) {
      base.push({ nombre: "Otros oficios", slug: "otros", items: resto.map((o) => ({ o, valor: valorDe(o), padre: "Otros oficios", padreSlug: "otros", haystack: normalizar([o.nombre, o.grupo ?? ""].join(" ")) })) });
    }
    return base;
  }, [oficios, porSlug]);

  const q = normalizar(busqueda);
  const resultados = useMemo(() => {
    if (!q) return [];
    return grupos.flatMap((g) => g.items.filter((i) => i.haystack.includes(q)).map((i) => ({ ...i, grupo: g.nombre })));
  }, [grupos, q]);

  const tope = seleccion.length >= maximo;
  const alternar = (valor: string) => setSeleccion((prev) => prev.includes(valor) ? prev.filter((x) => x !== valor) : prev.length >= maximo ? prev : [...prev, valor]);
  const estaAbierto = (slug: string, tieneSeleccion: boolean) => abiertas[slug] ?? tieneSeleccion;
  const toggleGrupo = (slug: string, tieneSeleccion: boolean) => setAbiertas((a) => ({ ...a, [slug]: !(a[slug] ?? tieneSeleccion) }));

  const conAvisoSalud = seleccion.some((v) => {
    const o = porValor.get(v);
    return o?.slug ? esOficioConAvisoSalud(o.slug) : false;
  });

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-semibold">¿Qué oficios ofreces? <span className="font-normal text-gris">(hasta {maximo})</span></legend>
        <span className="rounded-full bg-piedra px-2.5 py-1 text-xs font-medium text-tinta-2">{seleccion.length} {seleccion.length === 1 ? "seleccionado" : "seleccionados"}</span>
      </div>

      {/* Contrato del formulario/autoguardado: name="categoria" por cada oficio elegido. */}
      {seleccion.map((v) => <input key={v} type="hidden" name="categoria" value={v} />)}

      <div className="flex flex-col gap-2 rounded-2xl border border-borde-suave bg-crema/30 p-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-gris">Seleccionados</span>
        {seleccion.length === 0 ? (
          <p className="text-sm text-gris">Aún no has elegido oficios. Busca o abre una categoría para seleccionar.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {seleccion.map((v) => {
              const o = porValor.get(v);
              if (!o) return null;
              return (
                <span key={v} className="inline-flex items-center gap-1 rounded-full bg-verde px-3 py-1 text-xs font-semibold text-white sm:text-sm">
                  {o.nombre}
                  <button type="button" onClick={() => alternar(v)} aria-label={`Quitar ${o.nombre}`} className="ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-white/80 hover:bg-white/20 hover:text-white">×</button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative">
        <label htmlFor="buscar-oficio-registro" className="sr-only">Buscar oficio o categoría</label>
        <input id="buscar-oficio-registro" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar oficio o categoría... ej. cursos, plomería, inglés" autoComplete="off" className="h-12 w-full rounded-campo border-[1.5px] border-borde-campo bg-white px-4 pr-10 text-base" />
        {busqueda && <button type="button" onClick={() => setBusqueda("")} aria-label="Limpiar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 text-gris hover:text-tinta">×</button>}
      </div>

      {q ? (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-gris">{resultados.length} {resultados.length === 1 ? "resultado" : "resultados"}</span>
          {resultados.length === 0 ? (
            <p className="rounded-xl bg-piedra px-3 py-3 text-sm text-tinta-2">No encontramos oficios con “{busqueda}”. Prueba con otro nombre, categoría o palabra clave.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {resultados.map((r) => (
                <Pill key={r.valor} activa={seleccion.includes(r.valor)} onClick={() => alternar(r.valor)} disabled={tope}>
                  {r.o.nombre} <span className={seleccion.includes(r.valor) ? "text-white/75" : "text-gris"}>· {r.grupo}</span>
                </Pill>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {grupos.map((g) => {
            const seleccionados = g.items.filter((i) => seleccion.includes(i.valor)).length;
            const abierto = estaAbierto(g.slug, seleccionados > 0);
            return (
              <div key={g.slug} className="overflow-hidden rounded-2xl border border-borde-suave bg-white">
                <button type="button" onClick={() => toggleGrupo(g.slug, seleccionados > 0)} aria-expanded={abierto} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-crema/40">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-semibold text-tinta">{g.nombre}</span>
                    <span className="flex-none text-xs text-gris">{g.items.length}</span>
                    {seleccionados > 0 && <span className="flex-none rounded-full bg-verde-suave px-2 py-0.5 text-[11px] font-semibold text-verde-oscuro">{seleccionados}</span>}
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={`size-5 flex-none text-gris transition ${abierto ? "rotate-180" : ""}`}><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" /></svg>
                </button>
                {abierto && (
                  <div className="flex flex-wrap gap-1.5 border-t border-borde-suave px-4 py-3">
                    {g.items.map((i) => <Pill key={i.valor} activa={seleccion.includes(i.valor)} onClick={() => alternar(i.valor)} disabled={tope}>{i.o.nombre}</Pill>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {conAvisoSalud && <p role="note" className="rounded-[14px] border-2 border-amarillo-oscuro bg-amarillo-suave p-3 text-sm leading-snug text-amarillo-oscuro"><b>Aviso importante.</b> {AVISO_SERVICIOS_SALUD} Al publicar tendrás que aceptarlo.</p>}
      <p className="text-sm text-gris">{porSlug ? "Cada servicio que ofrezcas va dentro de uno de estos oficios. Puedes cambiarlos después." : "Cada servicio que ofrezcas va dentro de uno de estos oficios. Si cambias de oficio más adelante, te preguntaremos si quieres ajustar tus opciones de «Cómo trabajas»."}</p>
    </fieldset>
  );
}