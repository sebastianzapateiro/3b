"use client";

/**
 * A0 / P3 · Chat guiado paso a paso para registrar proveedores (CU-30).
 * Determinístico (sin LLM): un asesor virtual de LasTresB guía 7 pasos y crea la cuenta por API.
 * El progreso se guarda en sessionStorage; los archivos de foto solo viven en memoria durante la sesión.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORIAS, ciudadDeLocalidad, LOCALIDADES_BOGOTA, normalizarWhatsapp, ZONAS_CARTAGENA } from "@las3b/shared";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { enviarEvento } from "@/lib/analitica-eventos";

const CLAVE = "ayuda_registro_asistente_v1";
const MAX_FOTOS = 3;
const PASOS_TOTAL = 7;

type Datos = {
  paso: number;
  nombre: string;
  whatsapp: string;
  correo: string;
  oficios: string[];
  otroOficio: string;
  localidades: string[];
  todaBogota: boolean;
  declaraAutoriaFotos: boolean;
  mayorDeEdad: boolean;
  aceptaTerminos: boolean;
  completado: boolean;
};

const VACIO: Datos = {
  paso: 1, nombre: "", whatsapp: "", correo: "", oficios: [], otroOficio: "", localidades: [], todaBogota: false,
  declaraAutoriaFotos: false, mayorDeEdad: false, aceptaTerminos: false, completado: false,
};

function cargar(): Datos {
  try {
    const raw = sessionStorage.getItem(CLAVE);
    if (!raw) return VACIO;
    const p = JSON.parse(raw) as Partial<Datos>;
    return { ...VACIO, ...p, oficios: Array.isArray(p.oficios) ? p.oficios.filter((s): s is string => typeof s === "string") : [], localidades: Array.isArray(p.localidades) ? p.localidades.filter((s): s is string => typeof s === "string") : [] };
  } catch { return VACIO; }
}
function guardar(d: Datos) { try { sessionStorage.setItem(CLAVE, JSON.stringify(d)); } catch {} }
function limpiar() { try { sessionStorage.removeItem(CLAVE); } catch {} }

const OFICIOS = CATEGORIAS.flatMap((c) => c.subcategorias.map((s) => ({ slug: s.slug, nombre: s.nombre, categoria: c.nombre, categoriaSlug: c.slug })));
const NOMBRE_OFICIO = new Map(OFICIOS.map((o) => [o.slug, o.nombre]));
const NOMBRE_LOCALIDAD = new Map<string, string>([...LOCALIDADES_BOGOTA, ...ZONAS_CARTAGENA].map((l) => [l.slug, l.nombre]));
NOMBRE_LOCALIDAD.set("toda-cartagena", "Toda Cartagena");
/** «toda-cartagena» y las zonas «cartagena-…» son de Cartagena; lo demás, de Bogotá. */
const esDeCartagena = (s: string) => s === "toda-cartagena" || ciudadDeLocalidad(s) === "cartagena";

function burbujaBot(texto: string, hijo?: React.ReactNode) {
  return (
    <div className="flex gap-2.5">
      <span aria-hidden="true" className="mt-0.5 flex size-8 flex-none items-center justify-center rounded-full bg-verde text-xs font-bold text-white">L3B</span>
      <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-piedra px-3.5 py-2.5 text-[15px] leading-normal text-tinta">
        <p>{texto}</p>
        {hijo}
      </div>
    </div>
  );
}
function burbujaUsuario(texto: string, onEditar?: () => void) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%]">
        <div className="rounded-2xl rounded-tr-md bg-verde-claro px-3.5 py-2.5 text-[15px] leading-normal text-tinta">{texto}</div>
        {onEditar && <button type="button" onClick={onEditar} className="mt-1 ml-auto block min-h-11 px-2 text-sm font-semibold text-verde underline">Editar</button>}
      </div>
    </div>
  );
}

const campo = "h-12 w-full min-w-0 rounded-campo border-[1.5px] border-borde-campo bg-white px-3 text-base";
const btn = "min-h-11 rounded-campo px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tinta disabled:opacity-60";
const btnPrimario = `${btn} bg-tinta text-white hover:bg-verde-oscuro`;
const btnSuave = `${btn} border-[1.5px] border-borde-campo text-tinta hover:border-tinta`;

export function ChatRegistroProveedor({ alCerrar }: { alCerrar: () => void }) {
  const [d, setD] = useState<Datos>(VACIO);
  const [fotos, setFotos] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [verificandoCorreo, setVerificandoCorreo] = useState(false);
  const [buscaOficio, setBuscaOficio] = useState("");
  const [catAbierta, setCatAbierta] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const completadoRef = useRef(false);
  const [listo, setListo] = useState(false);
  const [sesionActiva, setSesionActiva] = useState(false);

  useEffect(() => { const c = cargar(); setD(c); if (c.completado) { setListo(true); completadoRef.current = true; } }, []);
  useEffect(() => { guardar(d); }, [d]);
  useEffect(() => { finRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [d.paso, error, listo, enviando]);

  function patch(p: Partial<Datos>) { setD((x) => ({ ...x, ...p })); setError(""); }
  function volver(paso: number) { setError(""); setD((x) => ({ ...x, paso, completado: false })); setListo(false); completadoRef.current = false; }

  function enviarNombre(fd: FormData) {
    const nombre = String(fd.get("nombre") ?? "").trim();
    if (nombre.length < 2) return setError("Escribe tu nombre (mínimo 2 caracteres).");
    enviarEvento("registro_chat_paso", { paso: 1 });
    patch({ nombre, paso: Math.max(d.paso, 2) });
  }
  function enviarWhatsapp(fd: FormData) {
    const wa = normalizarWhatsapp(String(fd.get("whatsapp") ?? ""));
    if (!wa || !/^\+573\d{9}$/.test(wa)) return setError("Escribe un celular válido de Colombia: 10 dígitos, empieza por 3.");
    enviarEvento("registro_chat_paso", { paso: 2 });
    patch({ whatsapp: wa, paso: Math.max(d.paso, 3) });
  }
  async function enviarCorreo(fd: FormData) {
    const correo = String(fd.get("correo") ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return setError("Escribe un correo válido.");
    setVerificandoCorreo(true);
    setError("");
    try {
      const r = await fetch("/api/v1/registro-asistente/correo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo }) });
      const j = (await r.json().catch(() => ({}))) as { disponible?: boolean; error?: string };
      if (j.disponible === true) {
        enviarEvento("registro_chat_paso", { paso: 3 });
        patch({ correo, paso: Math.max(d.paso, 4) });
        return;
      }
      if (j.disponible === false) {
        return setError(j.error ?? "Ya hay una cuenta con ese correo. Puedes ingresar en /ingreso.");
      }
      return setError(j.error ?? "No pudimos verificar el correo en este momento. Intenta de nuevo.");
    } catch (e) {
      console.error("[chat-registro] Error verificando correo:", e);
      setError("No pudimos verificar el correo. Revisa tu conexión e intenta de nuevo.");
    } finally { setVerificandoCorreo(false); }
  }
  function enviarOficios() {
    const reales = d.oficios.filter((s) => s !== "otro");
    if (reales.length === 0) return setError("Elige al menos un oficio del catálogo.");
    if (d.oficios.length > 3) return setError("Puedes elegir hasta 3 oficios.");
    if (d.oficios.includes("otro") && !d.otroOficio.trim()) return setError("Cuéntanos cuál es el otro oficio.");
    enviarEvento("registro_chat_paso", { paso: 4 });
    patch({ paso: Math.max(d.paso, 5) });
  }
  function enviarLocalidades() {
    if (!d.todaBogota && d.localidades.length === 0) return setError("Elige al menos una localidad o zona.");
    enviarEvento("registro_chat_paso", { paso: 5 });
    patch({ paso: Math.max(d.paso, 6) });
  }
  function enviarFotos() {
    if (fotos.length > MAX_FOTOS) return setError(`Puedes subir máximo ${MAX_FOTOS} fotos.`);
    if (fotos.length > 0 && !d.declaraAutoriaFotos) return setError("Confirma que las fotos son de tu trabajo y puedes publicarlas.");
    enviarEvento("registro_chat_paso", { paso: 6 });
    patch({ paso: Math.max(d.paso, 7) });
  }

  async function enviarRegistro() {
    if (completadoRef.current) return;
    if (!d.mayorDeEdad) return setError("Debes declarar que eres mayor de edad.");
    if (!d.aceptaTerminos) return setError("Debes aceptar los términos y la política de datos.");
    if (fotos.length > 0 && !d.declaraAutoriaFotos) return setError("Confirma que las fotos son de tu trabajo y puedes publicarlas.");
    setEnviando(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("nombre", d.nombre);
      fd.set("whatsapp", d.whatsapp);
      fd.set("correo", d.correo);
      const oficiosReales = d.oficios.filter((s) => s !== "otro");
      oficiosReales.forEach((s) => fd.append("oficios", s));
      if (d.otroOficio.trim()) fd.set("otroOficio", d.otroOficio.trim());
      if (d.todaBogota) { fd.set("todaBogota", "true"); fd.append("localidades", "toda-bogota"); }
      d.localidades.forEach((s) => fd.append("localidades", s));
      fd.set("declaraMayorDeEdad", "true");
      fd.set("aceptaTerminos", "true");
      fd.set("declaraAutoriaFotos", d.declaraAutoriaFotos ? "true" : "false");
      fotos.forEach((f) => fd.append("fotos", f));
      const r = await fetch("/api/v1/registro-asistente", { method: "POST", body: fd, credentials: "include" });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || !j.ok) return setError(j.error ?? "No pudimos crear tu perfil. Intenta de nuevo.");
      completadoRef.current = true;
      enviarEvento("registro_chat_paso", { paso: 7 });
      enviarEvento("registro_chat_completado", { metodo: "asistente_chat" });
      // Si el servidor devolvió cookies de sesión, el navegador ya las tiene; confirmamos para llevarlo directo al panel.
      let activa = false;
      try {
        const yo = await fetch("/api/v1/yo", { credentials: "include", cache: "no-store" });
        activa = yo.ok;
      } catch {}
      setSesionActiva(activa);
      setListo(true);
      patch({ completado: true, paso: 8 });
      limpiar();
    } catch {
      setError("No pudimos crear tu perfil. Revisa tu conexión e intenta de nuevo.");
    } finally { setEnviando(false); }
  }

  const oficiosElegidos = d.oficios.filter((s) => s !== "otro");
  const nombresOficios = [...oficiosElegidos.map((s) => NOMBRE_OFICIO.get(s) ?? s), ...(d.oficios.includes("otro") && d.otroOficio.trim() ? [`Otro: ${d.otroOficio.trim()}`] : [])];
  const nombresLoc = [...(d.todaBogota ? ["Toda Bogotá"] : []), ...d.localidades.map((s) => NOMBRE_LOCALIDAD.get(s) ?? s)];

  function toggleOficio(slug: string) {
    setError("");
    setD((x) => {
      const ya = x.oficios.includes(slug);
      if (ya) return { ...x, oficios: x.oficios.filter((s) => s !== slug), otroOficio: slug === "otro" ? "" : x.otroOficio };
      if (x.oficios.length >= 3) return x;
      return { ...x, oficios: [...x.oficios, slug] };
    });
  }
  function toggleLocalidad(slug: string) {
    setError("");
    // «Toda Bogotá» y «Toda Cartagena» reemplazan las casillas sueltas de su ciudad, sin tocar las de la otra.
    if (slug === "toda-bogota") { patch({ todaBogota: !d.todaBogota, localidades: d.localidades.filter(esDeCartagena) }); return; }
    setD((x) => {
      const ya = x.localidades.includes(slug);
      if (slug === "toda-cartagena") return { ...x, localidades: ya ? x.localidades.filter((s) => s !== slug) : [...x.localidades.filter((s) => !esDeCartagena(s)), slug] };
      const cartagena = esDeCartagena(slug);
      // Una zona suelta quita el «Toda…» de su ciudad.
      const resto = x.localidades.filter((s) => s !== slug && !(cartagena && s === "toda-cartagena"));
      return { ...x, todaBogota: cartagena ? x.todaBogota : false, localidades: ya ? resto : [...resto, slug] };
    });
  }

  const oficiosFiltrados = buscaOficio.trim()
    ? OFICIOS.filter((o) => o.nombre.toLowerCase().includes(buscaOficio.toLowerCase()) || o.categoria.toLowerCase().includes(buscaOficio.toLowerCase())).slice(0, 24)
    : null;

  return (
    <div className="mt-3 flex min-h-0 flex-col">
      <div className="flex max-h-[52dvh] flex-col gap-3 overflow-y-auto pr-1 sm:max-h-[56dvh]" aria-live="polite">
        {burbujaBot("Hola, soy del equipo de LasTresB. Te ayudo a crear tu perfil de proveedor paso a paso. Solo te tomará unos minutos.")}

        {d.paso >= 1 && burbujaBot("Paso 1 de 7: ¿Cómo te llamas o cómo quieres que te vean tus clientes?")}
        {d.nombre && d.paso > 1 && burbujaUsuario(d.nombre, d.paso <= 2 ? () => volver(1) : undefined)}
        {d.paso === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); enviarNombre(new FormData(e.currentTarget)); }} className="ml-10 flex flex-col gap-2">
            <input name="nombre" defaultValue={d.nombre} required minLength={2} maxLength={80} autoComplete="name" placeholder="Tu nombre" className={campo} aria-label="Tu nombre" />
            <button type="submit" className={btnPrimario}>Continuar</button>
          </form>
        )}

        {d.paso >= 2 && burbujaBot("Paso 2 de 7: ¿Cuál es tu WhatsApp? Así te contactan los clientes.")}
        {d.whatsapp && d.paso > 2 && burbujaUsuario(d.whatsapp, d.paso <= 3 ? () => volver(2) : undefined)}
        {d.paso === 2 && (
          <form onSubmit={(e) => { e.preventDefault(); enviarWhatsapp(new FormData(e.currentTarget)); }} className="ml-10 flex flex-col gap-2">
            <CampoWhatsapp name="whatsapp" defaultValue={d.whatsapp.replace(/^\+57/, "")} aria-label="Tu WhatsApp" className={campo} />
            <div className="flex gap-2"><button type="button" onClick={() => volver(1)} className={`${btnSuave} flex-1`}>Atrás</button><button type="submit" className={`${btnPrimario} flex-[1.4]`}>Continuar</button></div>
          </form>
        )}

        {d.paso >= 3 && burbujaBot("Paso 3 de 7: ¿Cuál es tu correo? Lo usaremos para crear tu cuenta y enviarte notificaciones.")}
        {d.correo && d.paso > 3 && burbujaUsuario(d.correo, d.paso <= 4 ? () => volver(3) : undefined)}
        {d.paso === 3 && (
          <form onSubmit={(e) => { e.preventDefault(); void enviarCorreo(new FormData(e.currentTarget)); }} className="ml-10 flex flex-col gap-2">
            <input name="correo" type="email" defaultValue={d.correo} required autoComplete="email" placeholder="tucorreo@ejemplo.com" className={campo} aria-label="Tu correo" />
            <div className="flex gap-2"><button type="button" onClick={() => volver(2)} className={`${btnSuave} flex-1`}>Atrás</button><button type="submit" disabled={verificandoCorreo} className={`${btnPrimario} flex-[1.4]`}>{verificandoCorreo ? "Verificando…" : "Continuar"}</button></div>
          </form>
        )}

        {d.paso >= 4 && burbujaBot("Paso 4 de 7: ¿A qué te dedicas? Elige hasta 3 oficios del catálogo.")}
        {d.paso > 4 && nombresOficios.length > 0 && burbujaUsuario(nombresOficios.join(", "), d.paso <= 5 ? () => volver(4) : undefined)}
        {d.paso === 4 && (
          <div className="ml-10 flex flex-col gap-2">
            <input value={buscaOficio} onChange={(e) => setBuscaOficio(e.target.value)} placeholder="Buscar oficio..." className={campo} aria-label="Buscar oficio" />
            <div className="flex flex-wrap gap-2">
              {d.oficios.map((s) => s !== "otro" && (
                <button key={s} type="button" onClick={() => toggleOficio(s)} className="min-h-11 rounded-full bg-verde px-3 text-sm font-semibold text-white">{NOMBRE_OFICIO.get(s) ?? s} ×</button>
              ))}
              {d.oficios.includes("otro") && <button type="button" onClick={() => toggleOficio("otro")} className="min-h-11 rounded-full bg-verde px-3 text-sm font-semibold text-white">Otro ×</button>}
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-borde-suave p-2">
              {oficiosFiltrados ? (
                <div className="flex flex-wrap gap-2">
                  {oficiosFiltrados.map((o) => {
                    const activo = d.oficios.includes(o.slug);
                    return <button key={o.slug} type="button" onClick={() => toggleOficio(o.slug)} className={`min-h-11 rounded-full px-3 text-sm font-semibold ${activo ? "bg-verde text-white" : "bg-piedra text-tinta hover:bg-borde-suave"}`}>{o.nombre}</button>;
                  })}
                </div>
              ) : (
                CATEGORIAS.map((c) => (
                  <div key={c.slug} className="mb-1">
                    <button type="button" onClick={() => setCatAbierta((a) => a === c.slug ? null : c.slug)} className="flex min-h-11 w-full items-center justify-between px-2 text-left text-sm font-semibold text-tinta">
                      <span>{c.nombre}</span><span aria-hidden="true">{catAbierta === c.slug ? "−" : "+"}</span>
                    </button>
                    {catAbierta === c.slug && (
                      <div className="flex flex-wrap gap-2 px-2 pb-2">
                        {c.subcategorias.map((s) => {
                          const activo = d.oficios.includes(s.slug);
                          return <button key={s.slug} type="button" onClick={() => toggleOficio(s.slug)} className={`min-h-11 rounded-full px-3 text-sm ${activo ? "bg-verde font-semibold text-white" : "bg-piedra text-tinta hover:bg-borde-suave"}`}>{s.nombre}</button>;
                        })}
                      </div>
                    )}
                  </div>
                ))
              )}
              <button type="button" onClick={() => toggleOficio("otro")} className={`mt-1 min-h-11 rounded-full px-3 text-sm font-semibold ${d.oficios.includes("otro") ? "bg-verde text-white" : "bg-amarillo-suave text-tinta"}`}>Otro</button>
            </div>
            {d.oficios.includes("otro") && (
              <div className="flex flex-col gap-1.5">
                <input value={d.otroOficio} onChange={(e) => patch({ otroOficio: e.target.value })} maxLength={120} placeholder="¿Cuál es tu oficio?" className={campo} aria-label="Otro oficio" />
                <p className="text-[13px] leading-snug text-amarillo-oscuro">El equipo revisará este oficio y lo asignará o ajustará al aprobar tu perfil. Además, elige al menos un oficio del catálogo.</p>
              </div>
            )}
            <p className="text-[13px] text-gris">Seleccionados: {d.oficios.length}/3</p>
            <div className="flex gap-2"><button type="button" onClick={() => volver(3)} className={`${btnSuave} flex-1`}>Atrás</button><button type="button" onClick={enviarOficios} className={`${btnPrimario} flex-[1.4]`}>Continuar</button></div>
          </div>
        )}

        {d.paso >= 5 && burbujaBot("Paso 5 de 7: ¿En qué localidades o zonas trabajas? Estamos en Bogotá y en Cartagena.")}
        {d.paso > 5 && nombresLoc.length > 0 && burbujaUsuario(nombresLoc.join(", "), d.paso <= 6 ? () => volver(5) : undefined)}
        {d.paso === 5 && (
          <div className="ml-10 flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => toggleLocalidad("toda-bogota")} className={`min-h-11 rounded-full px-3 text-sm font-semibold ${d.todaBogota ? "bg-verde text-white" : "bg-amarillo-suave text-tinta"}`}>Toda Bogotá</button>
              {LOCALIDADES_BOGOTA.map((l) => {
                const activo = d.localidades.includes(l.slug);
                return <button key={l.slug} type="button" onClick={() => toggleLocalidad(l.slug)} className={`min-h-11 rounded-full px-3 text-sm ${activo ? "bg-verde font-semibold text-white" : "bg-piedra text-tinta hover:bg-borde-suave"}`}>{l.nombre}</button>;
              })}
            </div>
            <p className="mt-1 text-sm font-semibold text-tinta">Cartagena</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => toggleLocalidad("toda-cartagena")} className={`min-h-11 rounded-full px-3 text-sm font-semibold ${d.localidades.includes("toda-cartagena") ? "bg-verde text-white" : "bg-amarillo-suave text-tinta"}`}>Toda Cartagena</button>
              {ZONAS_CARTAGENA.map((l) => {
                const activo = d.localidades.includes(l.slug);
                return <button key={l.slug} type="button" onClick={() => toggleLocalidad(l.slug)} className={`min-h-11 rounded-full px-3 text-left text-sm ${activo ? "bg-verde font-semibold text-white" : "bg-piedra text-tinta hover:bg-borde-suave"}`}>{l.nombre}</button>;
              })}
            </div>
            <div className="flex gap-2"><button type="button" onClick={() => volver(4)} className={`${btnSuave} flex-1`}>Atrás</button><button type="button" onClick={enviarLocalidades} className={`${btnPrimario} flex-[1.4]`}>Continuar</button></div>
          </div>
        )}

        {d.paso >= 6 && burbujaBot("Paso 6 de 7: ¿Quieres mostrar fotos de tus trabajos? Es opcional, pero ayuda mucho a que te contacten.")}
        {d.paso > 6 && burbujaUsuario(fotos.length > 0 ? `${fotos.length} foto(s) adjunta(s)` : "Lo haré después", d.paso <= 7 ? () => volver(6) : undefined)}
        {d.paso === 6 && (
          <div className="ml-10 flex flex-col gap-2">
            <label className={`flex min-h-11 items-center justify-center rounded-campo border-[1.5px] border-dashed border-borde-campo px-4 text-sm font-semibold text-tinta ${fotos.length >= MAX_FOTOS ? "opacity-50" : "cursor-pointer hover:border-tinta"}`}>
              Adjuntar fotos (JPG o PNG)
              <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple className="sr-only" disabled={fotos.length >= MAX_FOTOS}
                onChange={(e) => { const sel = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = ""; setFotos((prev) => [...prev, ...sel].slice(0, MAX_FOTOS)); setError(""); }} />
            </label>
            {fotos.length > 0 && (
              <div className="flex flex-col gap-1">
                {fotos.map((f, i) => (
                  <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-lg bg-piedra px-3 py-2 text-sm">
                    <span className="truncate">{f.name}</span>
                    <button type="button" onClick={() => setFotos((prev) => prev.filter((_, j) => j !== i))} className="min-h-11 px-2 font-semibold text-ladrillo-oscuro">Quitar</button>
                  </div>
                ))}
                <label className="flex min-h-11 items-start gap-2 text-[13px] text-tinta-2">
                  <input type="checkbox" checked={d.declaraAutoriaFotos} onChange={(e) => patch({ declaraAutoriaFotos: e.target.checked })} className="mt-0.5 size-[18px] flex-none accent-verde" />
                  <span>Confirmo que estas fotos son de mis trabajos y puedo publicarlas.</span>
                </label>
              </div>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => volver(5)} className={`${btnSuave} flex-1`}>Atrás</button>
              <button type="button" onClick={() => { setFotos([]); setError(""); setD((x) => ({ ...x, declaraAutoriaFotos: false, paso: Math.max(x.paso, 7) })); }} className={`${btnSuave} flex-1`}>Omitir por ahora</button>
            </div>
            <button type="button" onClick={enviarFotos} className={btnPrimario}>Continuar</button>
          </div>
        )}

        {d.paso >= 7 && !listo && burbujaBot("Paso 7 de 7: Revisa tus datos y confirma para crear tu perfil.")}
        {d.paso === 7 && !listo && (
          <div className="ml-10 flex flex-col gap-3">
            <div className="rounded-xl bg-piedra px-3.5 py-3 text-sm text-tinta">
              <p><b>Nombre:</b> {d.nombre}</p>
              <p><b>WhatsApp:</b> {d.whatsapp}</p>
              <p><b>Correo:</b> {d.correo}</p>
              <p><b>Oficios:</b> {nombresOficios.join(", ") || "—"}</p>
              <p><b>Localidades:</b> {nombresLoc.join(", ") || "—"}</p>
              <p><b>Fotos:</b> {fotos.length > 0 ? `${fotos.length} foto(s)` : "Por ahora no"}</p>
            </div>
            <label className="flex min-h-11 items-start gap-2.5 text-[13px] leading-snug text-tinta-2">
              <input type="checkbox" checked={d.mayorDeEdad} onChange={(e) => patch({ mayorDeEdad: e.target.checked })} className="mt-0.5 size-[18px] flex-none accent-verde" />
              <span>Declaro que soy mayor de edad.</span>
            </label>
            <label className="flex min-h-11 items-start gap-2.5 text-[13px] leading-snug text-tinta-2">
              <input type="checkbox" checked={d.aceptaTerminos} onChange={(e) => patch({ aceptaTerminos: e.target.checked })} className="mt-0.5 size-[18px] flex-none accent-verde" />
              <span>Acepto los <Link href="/terminos-proveedores" target="_blank" className="font-semibold underline">términos para proveedores</Link> y autorizo el <Link href="/privacidad" target="_blank" className="font-semibold underline">tratamiento de mis datos personales</Link> (Ley 1581).</span>
            </label>
            <div className="flex gap-2"><button type="button" onClick={() => volver(6)} className={`${btnSuave} flex-1`}>Atrás</button><button type="button" onClick={() => void enviarRegistro()} disabled={enviando} className={`${btnPrimario} flex-[1.4]`}>{enviando ? "Creando perfil…" : "Enviar y crear perfil"}</button></div>
          </div>
        )}

        {listo && (
          <div className="flex flex-col gap-3">
            {burbujaBot(
              sesionActiva
                ? "¡Listo! Creamos tu borrador de proveedor. Ya puedes completar tus tarifas, fotos y datos para enviarlo a revisión."
                : "¡Listo! Tu borrador de proveedor quedó guardado. Te quedan 2 pasos: 1) Revisa tu correo (o ingresa con tu correo) para entrar a tu cuenta. 2) Completa tus tarifas y envía tu perfil a publicación.",
            )}
            <div className="ml-10 flex flex-col gap-2">
              {sesionActiva ? (
                <>
                  <Link href="/panel/alta" onClick={alCerrar} className={`${btnPrimario} inline-flex items-center justify-center`}>Ir a completar mi perfil</Link>
                  <Link href="/panel" onClick={alCerrar} className={`${btnSuave} inline-flex items-center justify-center`}>Ir a mi panel</Link>
                </>
              ) : (
                <Link href="/ingreso" onClick={alCerrar} className={`${btnPrimario} inline-flex items-center justify-center`}>Ir a ingresar</Link>
              )}
            </div>
          </div>
        )}

        <div ref={finRef} />
      </div>
      {error && <p role="alert" className="mt-2 rounded-xl bg-[#FDF3F0] px-3.5 py-3 text-sm text-ladrillo-oscuro">{error} {error.includes("/ingreso") && <Link href="/ingreso" className="font-semibold underline">Ir a ingresar</Link>}</p>}
    </div>
  );
}
