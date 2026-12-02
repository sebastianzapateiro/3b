"use client";

/**
 * B1 · Vista visual unificada del perfil en el backoffice (`/admin/proveedores/[id]`).
 * Misma estructura y estilos que `VistaInternaPerfil` (foto, nombre, oficios, Sobre mí, servicios, dónde trabaja,
 * fotos de trabajos, cómo trabaja, redes, segmento) pero con acciones ADMINISTRATIVAS: cada sección se edita en un
 * `Cajon` con guardado inmediato. Reutiliza `Cajon`, `OfreceYDonde`, `SelectorLocalidades`, `CamposServicio`,
 * `CampoWhatsapp`, `CargaFotoPerfilAdmin`, `CargaFotos`, `guardarSeccionAdmin`, `guardarServicioComoEquipo`,
 * `quitarServicioComoEquipo`, `quitarFotoComoEquipo`, `cambiarOficioPrincipalEquipo`. Los bloques vacíos muestran
 * «Sin completar — Clic para editar». Nunca muestra datos privados de identidad en la parte pública.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AVISO_SERVICIOS_SALUD,
  esOficioConAvisoSalud,
  opcionesComoTrabaja,
  REDES,
  type RedesSociales,
} from "@las3b/shared";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { CargaFotos } from "@/components/CargaFotos";
import { CamposServicio } from "@/components/panel/CamposServicio";
import { Cajon } from "@/components/panel/Cajon";
import { CargaFotoPerfilAdmin } from "@/components/admin/CargaFotoPerfilAdmin";
import { OfreceYDonde } from "@/components/admin/OfreceYDonde";
import { SelectorLocalidades } from "@/components/admin/SelectorLocalidades";
import {
  cambiarOficioPrincipalEquipo,
  guardarSeccionAdmin,
  guardarServicioComoEquipo,
  quitarFotoComoEquipo,
  quitarServicioComoEquipo,
} from "@/app/admin/actions";

export type OficioAdmin = { id: number; nombre: string; slug: string; sinPrecio: boolean; principal?: boolean };
export type ServicioAdmin = { id: number; nombre: string; descripcion: string | null; precioDesde: string | null; unidad: string; categoriaId: number | null };
export type FotoAdmin = { id: string; url: string; descripcion: string | null };
export type LocalidadAdmin = { id: number; nombre: string; ciudad: string };

export type DatosVistaUnificadaAdmin = {
  proveedorId: string;
  nombre: string;
  nombreLegal: string;
  slug: string;
  whatsapp: string;
  correo: string;
  presentacion: string | null;
  aniosExperiencia: number | null;
  fotoPerfil: string | null;
  segmento: string | null;
  emiteFactura: boolean;
  ofreceGarantia: boolean;
  atiendeUrgencias: boolean;
  disponible24h: boolean;
  visitaAConvenir: boolean;
  redes: RedesSociales;
  slugsOficios: string[];
  tipoDocumento: string | null;
  tieneDocumento: boolean;
  fechaNacimiento: string | null;
  direccionNotificaciones: string | null;
  numeroMatricula: string | null;
  oficios: OficioAdmin[];
  oficiosDisponibles: { id: number; nombre: string; slug: string }[];
  servicios: ServicioAdmin[];
  sugeridos: Record<number, string[]>;
  fotos: FotoAdmin[];
  maxMbFoto: number;
  maxFotos: number;
  localidades: LocalidadAdmin[];
  localidadesElegidas: number[];
  porcentaje: number;
  faltantes: string[];
  urlPublica: string;
};

type CajonId =
  | "foto"
  | "contacto"
  | "sobre"
  | "oficios"
  | "servicios"
  | "localidades"
  | "fotos"
  | "trabaja"
  | "redes"
  | "segmento"
  | "identidad";

const tarjeta = "rounded-[22px] border border-borde-suave bg-white";
const h2 = "font-display text-[21px] font-bold text-tinta";
const btnEditar = "inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-borde-campo px-4 text-sm font-semibold text-tinta hover:border-tinta";
const btnPrimario = "inline-flex min-h-11 items-center justify-center rounded-xl bg-tinta px-5 text-sm font-semibold text-white hover:bg-verde-oscuro disabled:opacity-60";
const campo = "h-12 w-full rounded-campo border-[1.5px] border-borde-campo bg-white px-4 text-base";
const etiqueta = "text-sm font-semibold";

const SEGMENTOS = [
  ["independiente_sin_rut", "Independiente, todavía sin RUT"],
  ["independiente_con_rut", "Independiente con RUT"],
  ["empresa", "Empresa"],
] as const;

const DECLARACIONES = [
  ["emiteFactura", "Emite factura"],
  ["ofreceGarantia", "Ofrece garantía"],
  ["atiendeUrgencias", "Atiende urgencias el mismo día"],
  ["disponible24h", "Atiende 24 horas, incluidos fines de semana y festivos"],
  ["visitaAConvenir", "Visita a convenir con el cliente"],
] as const;

function SinCompletar({ titulo, texto, onClick }: { titulo: string; texto: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full flex-col items-start gap-1 rounded-[18px] border-2 border-dashed border-ladrillo-claro bg-[#FDF3F0] p-5 text-left hover:border-verde hover:bg-verde-claro/20 focus-visible:outline-3 focus-visible:outline-verde">
      <span className="rounded-full bg-ladrillo-suave px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-ladrillo-oscuro">Sin completar</span>
      <span className="font-display text-lg font-bold text-tinta">{titulo}</span>
      <span className="text-sm leading-normal text-tinta-2">{texto}</span>
      <span className="mt-2 inline-flex min-h-10 items-center rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Clic para editar</span>
    </button>
  );
}

export function VistaUnificadaProveedor({ datos }: { datos: DatosVistaUnificadaAdmin }) {
  const router = useRouter();
  const [cajon, setCajon] = useState<CajonId | null>(null);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const p = datos;
  const iniciales = p.nombre.split(" ").map((x) => x[0]).join("").toUpperCase().slice(0, 2);

  function cerrar() { setCajon(null); setError(""); setAviso(""); }

  async function guardarSeccion(seccion: string, form: HTMLFormElement) {
    setGuardando(true);
    setError("");
    setAviso("");
    try {
      const fd = new FormData(form);
      fd.set("proveedorId", p.proveedorId);
      fd.set("seccion", seccion);
      fd.set("avisar", "on");
      const res = await guardarSeccionAdmin(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setAviso("Guardado.");
      router.refresh();
    } catch {
      setError("No pudimos guardar. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  const tieneSobre = Boolean(p.presentacion?.trim());
  const tieneServicios = p.servicios.length > 0;
  const tieneLocalidades = p.localidadesElegidas.length > 0;
  const tieneFotos = p.fotos.length > 0;
  const tieneOficios = p.oficios.length > 0;
  const tieneRedes = Object.keys(p.redes ?? {}).length > 0;
  const tieneTrabaja = p.emiteFactura || p.ofreceGarantia || p.atiendeUrgencias || p.disponible24h || p.visitaAConvenir || p.aniosExperiencia != null;
  const opciones = opcionesComoTrabaja(p.slugsOficios);
  const oficiosServicio = p.oficios.map((o) => ({ id: o.id, nombre: o.nombre, slug: o.slug, sinPrecio: o.sinPrecio }));
  const localidadesElegidas = p.localidades.filter((l) => p.localidadesElegidas.includes(l.id));

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[18px] border border-verde/20 bg-verde-claro/40 px-4 py-3 text-sm text-tinta-2">
        <b className="text-tinta">Vista visual unificada del perfil.</b> Así lo verá el proveedor y el público. Los bloques con <span className="font-semibold text-ladrillo-oscuro">“Sin completar — Clic para editar”</span> se pueden completar aquí. Edición solo para administradores; todo queda en la auditoría.
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-5">
          {/* Encabezado: foto, nombre, oficios */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <button type="button" onClick={() => setCajon("foto")} className="group relative self-start" aria-label="Editar foto de perfil">
                {p.fotoPerfil ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.fotoPerfil} alt={`Foto de ${p.nombre}`} className="size-24 rounded-full border border-borde-suave object-cover" />
                ) : (
                  <span className="flex size-24 items-center justify-center rounded-full bg-piedra font-display text-2xl font-bold text-gris">{iniciales || "?"}</span>
                )}
                <span className="absolute -bottom-1 -right-1 rounded-full bg-tinta px-2 py-1 text-[11px] font-semibold text-white group-hover:bg-verde">Editar</span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.8px] text-gris">Perfil público</p>
                <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-[-0.8px]">{p.nombre || "Sin nombre"}</h2>
                <p className="mt-1 text-[15px] text-tinta-2">{p.oficios.map((o) => o.nombre).join(" · ") || <span className="font-semibold text-ladrillo-oscuro">Sin completar — sin oficios</span>}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setCajon("contacto")} className={btnEditar}>Editar datos</button>
                  <button type="button" onClick={() => setCajon("oficios")} className={btnEditar}>Editar oficios</button>
                </div>
              </div>
            </div>
          </section>

          {/* Sobre mí */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Sobre mí</h3>{tieneSobre && <button type="button" onClick={() => setCajon("sobre")} className={btnEditar}>Editar</button>}</div>
            {tieneSobre ? <p className="text-[15px] leading-[1.6] text-tinta-2">{p.presentacion}</p> : <SinCompletar titulo="Sin presentación" texto="Una descripción corta sobre experiencia y cómo trabaja genera más confianza." onClick={() => setCajon("sobre")} />}
          </section>

          {/* Servicios y tarifas */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Servicios y tarifas</h3>{tieneServicios && <button type="button" onClick={() => setCajon("servicios")} className={btnEditar}>Editar</button>}</div>
            {tieneServicios ? (
              <div className="flex flex-col divide-y divide-borde-suave rounded-[18px] border border-borde-suave">
                {p.servicios.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3.5 text-[15px]">
                    <span className="font-medium">{s.nombre}</span>
                    <span className="text-tinta-2">{s.precioDesde ? `Desde $${Number(s.precioDesde).toLocaleString("es-CO")}` : "A convenir"}</span>
                  </div>
                ))}
              </div>
            ) : <SinCompletar titulo="Sin servicios" texto="Agrega al menos un servicio con precio orientativo. Con un servicio el perfil puede publicarse." onClick={() => setCajon("servicios")} />}
          </section>

          {/* Dónde trabajas */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Dónde trabaja</h3>{tieneLocalidades && <button type="button" onClick={() => setCajon("localidades")} className={btnEditar}>Editar</button>}</div>
            {tieneLocalidades ? <ul className="flex flex-wrap gap-2">{localidadesElegidas.map((l) => <li key={l.id} className="rounded-full bg-piedra px-3 py-1.5 text-sm">{l.nombre}</li>)}</ul> : <SinCompletar titulo="Sin localidades" texto="Indica en qué zonas de Bogotá o Cartagena atiende para aparecer en las búsquedas correctas." onClick={() => setCajon("localidades")} />}
          </section>

          {/* Fotos de trabajos */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Fotos de trabajos</h3>{tieneFotos && <button type="button" onClick={() => setCajon("fotos")} className={btnEditar}>Editar</button>}</div>
            {tieneFotos ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{p.fotos.map((f) => <li key={f.id} className="aspect-square overflow-hidden rounded-2xl bg-borde-suave">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.url} alt={f.descripcion ?? "Foto de trabajo"} className="size-full object-cover" loading="lazy" /></li>)}</ul> : <SinCompletar titulo="Sin fotos de trabajos" texto="Las fotos reales de trabajos generan más confianza. El equipo puede subirlas con la autorización del proveedor." onClick={() => setCajon("fotos")} />}
          </section>

          {/* Cómo trabaja */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Cómo trabaja</h3>{tieneTrabaja && <button type="button" onClick={() => setCajon("trabaja")} className={btnEditar}>Editar</button>}</div>
            {tieneTrabaja ? (
              <ul className="flex flex-col gap-2 text-[15px] text-tinta-2">
                {p.aniosExperiencia != null && <li><b className="text-tinta">Experiencia:</b> {p.aniosExperiencia} años</li>}
                {p.emiteFactura && <li>Emite factura</li>}
                {p.ofreceGarantia && <li>Ofrece garantía</li>}
                {p.atiendeUrgencias && <li>Atiende urgencias</li>}
                {p.disponible24h && <li>Disponible 24 horas</li>}
                {p.visitaAConvenir && <li>Visita a convenir</li>}
              </ul>
            ) : <SinCompletar titulo="Sin detalles de cómo trabaja" texto="Años de experiencia, factura, garantía, urgencias o visita a convenir." onClick={() => setCajon("trabaja")} />}
          </section>

          {/* Identidad y verificación (privada, solo equipo; editable por admin) */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Identidad y verificación</h3><button type="button" onClick={() => setCajon("identidad")} className={btnEditar}>Editar</button></div>
            {p.tieneDocumento || p.fechaNacimiento || p.numeroMatricula ? (
              <p className="text-[15px] text-tinta-2">Datos de identidad guardados (documento cifrado, fecha de nacimiento, matrícula). <b>Privados:</b> solo los ve el equipo de verificación, nunca la página pública.{p.fechaNacimiento ? ` Nacimiento: ${p.fechaNacimiento}.` : ""}{p.numeroMatricula ? ` Matrícula: ${p.numeroMatricula}.` : ""}</p>
            ) : (
              <SinCompletar titulo="Sin identidad completada" texto="Tipo y número de documento, fecha de nacimiento, dirección de notificaciones y matrícula. Privados, solo el equipo." onClick={() => setCajon("identidad")} />
            )}
          </section>

          {/* Redes */}
          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className={h2}>Redes y sitio web</h3>{tieneRedes && <button type="button" onClick={() => setCajon("redes")} className={btnEditar}>Editar</button>}</div>
            {tieneRedes ? (
              <ul className="flex flex-wrap gap-2">
                {REDES.filter((r) => p.redes[r.clave]).map((r) => (
                  <li key={r.clave}><a href={p.redes[r.clave]} target="_blank" rel="nofollow ugc noopener noreferrer" className="inline-flex min-h-9 items-center rounded-full border border-borde-campo px-3 text-sm font-semibold text-tinta hover:border-tinta">{r.nombre}</a></li>
                ))}
              </ul>
            ) : <SinCompletar titulo="Sin redes ni sitio web" texto="Instagram, Facebook, TikTok, YouTube o sitio web. Opcional, pero da más confianza." onClick={() => setCajon("redes")} />}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <div className={`${tarjeta} p-5`}>
            <p className="text-sm font-semibold text-gris">Avance del perfil</p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">{p.porcentaje}%</p>
            <div className="mt-3 h-2 rounded-full bg-piedra"><div className="h-2 rounded-full bg-verde" style={{ width: `${p.porcentaje}%` }} /></div>
            {p.faltantes.length > 0 ? (
              <div className="mt-4 flex flex-col gap-2 text-sm text-tinta-2"><p className="font-semibold text-tinta">Falta para publicar:</p><ul className="list-disc pl-5">{p.faltantes.map((f) => <li key={f}>{f}</li>)}</ul></div>
            ) : <p className="mt-4 text-sm font-semibold text-verde-oscuro">Tiene lo necesario para publicarse.</p>}
          </div>
          <div className={`${tarjeta} p-5 text-sm text-tinta-2`}>
            <p className="font-semibold text-tinta">Segmento / cómo trabaja</p>
            <p className="mt-1">{p.segmento === "empresa" ? "Empresa" : p.segmento === "independiente_con_rut" ? "Independiente con RUT" : p.segmento === "independiente_sin_rut" ? "Independiente sin RUT" : "Sin definir"}</p>
            <p className="mt-1">{p.emiteFactura ? "Emite factura" : "No emite factura"}</p>
            <button type="button" onClick={() => setCajon("segmento")} className={`mt-3 ${btnEditar}`}>Editar segmento</button>
          </div>
          <div className={`${tarjeta} p-5 text-sm text-tinta-2`}>
            <p className="font-semibold text-tinta">Enlace público</p>
            <p className="mt-1 break-all font-mono text-xs text-gris">{p.urlPublica}</p>
          </div>
        </aside>
      </div>

      {/* Cajones de edición administrativa */}

      <Cajon abierto={cajon === "foto"} titulo="Foto de perfil" alCerrar={cerrar}>
        <p className="mb-4 text-sm text-tinta-2">Foto pública del proveedor. Si no hay, se muestran sus iniciales. El equipo puede subirla con la autorización del proveedor.</p>
        <CargaFotoPerfilAdmin proveedorId={p.proveedorId} actual={p.fotoPerfil} iniciales={iniciales} maxMb={p.maxMbFoto} />
      </Cajon>

      <Cajon abierto={cajon === "contacto"} titulo="Datos de contacto" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("contacto", e.currentTarget); }}>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Nombre público</span><input name="nombrePublico" defaultValue={p.nombre} maxLength={80} required className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Nombre completo o razón social</span><input name="nombreLegal" defaultValue={p.nombreLegal} required className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>WhatsApp</span><CampoWhatsapp name="whatsapp" defaultValue={p.whatsapp} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Correo</span><input name="correo" type="email" defaultValue={p.correo} placeholder="Sin correo" className={campo} /><span className="text-xs font-normal text-gris">Si lo cambias, la cuenta queda por verificar.</span></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Dirección de la página</span><div className="flex h-12 items-center rounded-campo border-[1.5px] border-borde-campo bg-white pl-4"><span className="font-mono text-sm text-gris">lastresb.com.co/</span><input name="slug" defaultValue={p.slug} className="h-full min-w-0 flex-1 rounded-r-campo pr-4 font-mono text-sm outline-none" /></div><span className="text-xs font-normal text-gris">Si la cambias, la dirección anterior sigue funcionando y redirige.</span></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "sobre"} titulo="Sobre mí" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("sobre", e.currentTarget); }}>
          {p.slugsOficios.some(esOficioConAvisoSalud) && <p role="note" className="rounded-[14px] border-2 border-amarillo-oscuro bg-amarillo-suave p-3 text-sm text-amarillo-oscuro"><b>Aviso importante.</b> {AVISO_SERVICIOS_SALUD}</p>}
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Presentación</span><textarea name="presentacion" rows={5} maxLength={1000} defaultValue={p.presentacion ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-base" /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Años de experiencia</span><input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={`${campo} max-w-40`} /></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "oficios"} titulo="Oficios" alCerrar={cerrar}>
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("oficios", e.currentTarget); }}>
          <OfreceYDonde
            cats={p.oficiosDisponibles}
            locs={p.localidades}
            sugeridos={p.sugeridos}
            claseCampo={campo}
            oficiosIniciales={p.oficios.map((o) => o.id)}
            conPrimerServicio={false}
            conLocalidades={false}
          />
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar oficios"}</button>
          <p className="text-xs text-gris">Para quitar un oficio, primero cambia o quita sus servicios.</p>
        </form>
        {p.oficios.length > 1 && (
          <form action={cambiarOficioPrincipalEquipo} className="mt-4 flex flex-wrap items-end gap-2 border-t border-borde-suave pt-4">
            <input type="hidden" name="proveedorId" value={p.proveedorId} />
            <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-semibold">Oficio principal <span className="font-normal text-gris">(URL principal, título y vista previa)</span>
              <select name="oficio" defaultValue={String(p.oficios.find((o) => o.principal)?.id ?? p.oficios[0]?.id ?? "")} className={campo}>{p.oficios.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select>
            </label>
            <button type="submit" className="h-12 rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Cambiar</button>
          </form>
        )}
      </Cajon>

      <Cajon abierto={cajon === "servicios"} titulo="Servicios y tarifas" alCerrar={cerrar}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-tinta-2">Los precios son orientativos: se muestran como “desde”. Con un servicio ya se puede publicar.</p>
          {p.servicios.map((s) => (
            <div key={s.id} className="flex flex-col gap-3 rounded-2xl border border-borde-suave bg-crema p-4">
              <form action={async (fd) => { await guardarServicioComoEquipo(fd); router.refresh(); }} className="flex flex-col gap-3">
                <input type="hidden" name="proveedorId" value={p.proveedorId} /><input type="hidden" name="servicioId" value={s.id} />
                <CamposServicio oficios={oficiosServicio} sugeridos={p.sugeridos} s={{ nombre: s.nombre, descripcion: s.descripcion, precioDesde: s.precioDesde, unidad: s.unidad, categoriaId: s.categoriaId }} />
                <button type="submit" className={`${btnPrimario} self-start`}>Guardar</button>
              </form>
              <form action={async (fd) => { await quitarServicioComoEquipo(fd); router.refresh(); }}><input type="hidden" name="proveedorId" value={p.proveedorId} /><input type="hidden" name="servicioId" value={s.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-ladrillo-oscuro">Quitar este servicio</button></form>
            </div>
          ))}
          {p.oficios.length > 0 ? (
            <form action={async (fd) => { await guardarServicioComoEquipo(fd); router.refresh(); }} className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-borde-campo p-4">
              <input type="hidden" name="proveedorId" value={p.proveedorId} />
              <h4 className="font-display text-lg font-bold">Agregar un servicio</h4>
              <CamposServicio oficios={oficiosServicio} sugeridos={p.sugeridos} />
              <button type="submit" className={`${btnPrimario} self-start`}>Agregar servicio</button>
            </form>
          ) : <p className="rounded-[14px] bg-amarillo-suave px-4 py-3 text-sm text-amarillo-oscuro">Primero elige los oficios en “Editar oficios”.</p>}
        </div>
      </Cajon>

      <Cajon abierto={cajon === "localidades"} titulo="Dónde trabaja" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("localidades", e.currentTarget); }}>
          <SelectorLocalidades locs={p.localidades} inicial={p.localidadesElegidas} />
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "fotos"} titulo="Fotos de trabajos" alCerrar={cerrar}>
        <div className="flex flex-col gap-4">
          <p className="text-[13px] leading-[1.45] text-gris">Públicas. Súbelas solo si el proveedor te las dio y autorizó publicarlas.</p>
          <CargaFotos api={`/api/v1/admin/proveedores/${p.proveedorId}/fotos`} maxMb={p.maxMbFoto} quedan={Math.max(0, p.maxFotos - p.fotos.length)} textoAutoria="El proveedor me confirmó que estas fotos son de trabajos hechos por él y autorizó publicarlas." />
          {p.fotos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.fotos.map((f) => (
                <li key={f.id} className="flex flex-col gap-1.5">
                  <div className="aspect-square overflow-hidden rounded-2xl bg-borde-suave">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.url} alt={f.descripcion ?? "Foto de trabajo"} className="size-full object-cover" loading="lazy" /></div>
                  <form action={async (fd) => { await quitarFotoComoEquipo(fd); router.refresh(); }}><input type="hidden" name="proveedorId" value={p.proveedorId} /><input type="hidden" name="fotoId" value={f.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-ladrillo-oscuro">Quitar</button></form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Cajon>

      <Cajon abierto={cajon === "trabaja"} titulo="Cómo trabaja" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("trabaja", e.currentTarget); }}>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Años de experiencia</span><input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={`${campo} max-w-40`} /></label>
          <p className="text-xs text-gris">Los años de experiencia se guardan en «Sobre mí»; aquí van las declaraciones.</p>
          <fieldset className="flex flex-col gap-2 text-[15px]">
            {DECLARACIONES.map(([k, t]) => {
              if (k !== "emiteFactura" && !opciones.has(k)) return null;
              const actual = k === "emiteFactura" ? p.emiteFactura : k === "ofreceGarantia" ? p.ofreceGarantia : k === "atiendeUrgencias" ? p.atiendeUrgencias : k === "disponible24h" ? p.disponible24h : p.visitaAConvenir;
              return <label key={k} className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name={k} defaultChecked={actual} className="size-5 accent-verde" />{t}</label>;
            })}
          </fieldset>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "redes"} titulo="Redes y sitio web" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("redes", e.currentTarget); }}>
          <p className="text-sm text-tinta-2">Usuario como @tunegocio o enlace; vacío = sin red. Se guardan como enlaces https limpios.</p>
          {REDES.map((r) => (
            <label key={r.clave} className="flex flex-col gap-1.5"><span className={etiqueta}>{r.nombre}</span><input name={`red_${r.clave}`} defaultValue={p.redes[r.clave] ?? ""} placeholder={r.ejemplo} inputMode="url" maxLength={200} className={campo} /></label>
          ))}
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "segmento"} titulo="Segmento / cómo trabaja" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("segmento", e.currentTarget); }}>
          <fieldset className="flex flex-col gap-2 text-[15px]"><legend className="mb-1 text-sm font-semibold">¿Cómo trabaja?</legend>
            {SEGMENTOS.map(([v, l]) => <label key={v} className="flex min-h-11 items-center gap-2.5"><input type="radio" name="segmento" value={v} defaultChecked={p.segmento === v} className="size-5 accent-verde" />{l}</label>)}
          </fieldset>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "identidad"} titulo="Identidad y verificación" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void guardarSeccion("identidad", e.currentTarget); }}>
          <p className="text-sm text-tinta-2">Datos privados: solo los ve el equipo de verificación. Nunca aparecen en la página pública. El número se guarda cifrado.</p>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Tipo de documento</span><select name="tipoDocumento" defaultValue={p.tipoDocumento ?? "cc"} className={campo}><option value="cc">Cédula de ciudadanía</option><option value="ce">Cédula de extranjería</option><option value="ppt">Permiso por protección temporal (PPT)</option><option value="nit">NIT</option></select></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Número</span><input name="documento" inputMode="numeric" autoComplete="off" placeholder={p.tieneDocumento ? "Escribe solo si quieres cambiarlo" : "Sin puntos ni espacios"} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Fecha de nacimiento</span><input name="fechaNacimiento" type="date" defaultValue={p.fechaNacimiento ?? ""} className={`${campo} max-w-56`} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Dirección de notificaciones (opcional)</span><input name="direccion" defaultValue={p.direccionNotificaciones ?? ""} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Número de matrícula o tarjeta profesional (opcional)</span><input name="numeroMatricula" defaultValue={p.numeroMatricula ?? ""} className={campo} /></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}{aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={`${btnPrimario} self-start`}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>
    </div>
  );
}
