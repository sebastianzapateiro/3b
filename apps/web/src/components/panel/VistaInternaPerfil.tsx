"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AVISO_SERVICIOS_SALUD, esOficioConAvisoSalud, opcionesComoTrabaja } from "@las3b/shared";
import { CargaDocumento } from "@/components/CargaDocumento";
import { CargaFotoPerfil } from "@/components/CargaFotoPerfil";
import { CargaFotos } from "@/components/CargaFotos";
import { Cajon } from "@/components/panel/Cajon";
import { CamposServicio } from "@/components/panel/CamposServicio";
import { CasillasLocalidades } from "@/components/panel/CasillasLocalidades";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { SelectorOficios } from "@/components/panel/SelectorOficios";
import { actualizarServicio, agregarServicio, quitarFotoPerfilAccion, quitarFotoTrabajo, quitarServicio } from "@/app/panel/actions";

type Doc = { tipo: "documento_frente" | "documento_reverso" | "rut" | "camara_comercio" | "matricula" | "autorizacion_ley_1918"; nombre: string; ayuda?: string; cargado: { mime: string; bytes: number } | null; exigido: boolean; antesDeEnviar: boolean };
type Foto = { id: string; url: string; descripcion: string | null };
type Servicio = { id: number; nombre: string; descripcion: string | null; precioDesde: string | null; unidad: "visita" | "hora" | "clase" | "metro2" | "trayecto" | "trabajo"; categoriaId: number | null };
type Oficio = { id: number; nombre: string; slug: string; sinPrecio: boolean };
type Localidad = { id: number; nombre: string; ciudad: string };

export type DatosVistaInterna = {
  proveedor: {
    nombre: string; slug: string; whatsapp: string; correo: string; presentacion: string | null; aniosExperiencia: number | null;
    fotoPerfil: string | null; segmento: string | null; ofreceGarantia: boolean; atiendeUrgencias: boolean; disponible24h: boolean; visitaAConvenir: boolean;
    tipoDocumento: string | null; tieneDocumento: boolean; fechaNacimiento: string | null; direccionNotificaciones: string | null; numeroMatricula: string | null;
    redes: Partial<Record<string, string>>; slugsOficios: string[];
  };
  oficios: Oficio[]; oficiosElegidos: number[]; oficiosDisponibles: { id: number; nombre: string; slug: string; grupo?: string }[];
  servicios: Servicio[]; sugeridos: Record<number, string[]>;
  fotos: Foto[]; maxMbFoto: number; maxFotos: number;
  localidades: Localidad[]; localidadesElegidas: Set<number>;
  docs: Doc[]; pideMatricula: boolean;
  listo: boolean; porcentaje: number; faltantes: string[];
  urlPublica: string;
};

const tarjeta = "rounded-[22px] border border-borde-suave bg-white";
const h2 = "font-display text-[21px] font-bold text-tinta";
const btnEditar = "inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-borde-campo px-4 text-sm font-semibold text-tinta hover:border-tinta";
const btnPrimario = "inline-flex min-h-11 items-center justify-center rounded-xl bg-tinta px-5 text-sm font-semibold text-white hover:bg-verde-oscuro disabled:opacity-60";
const campo = "h-12 w-full rounded-campo border-[1.5px] border-borde-campo bg-white px-4 text-base";
const etiqueta = "text-sm font-semibold";

function Placeholder({ titulo, texto, onClick }: { titulo: string; texto: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full flex-col items-start gap-1 rounded-[18px] border-2 border-dashed border-borde-campo bg-crema/60 p-5 text-left hover:border-verde hover:bg-verde-claro/20 focus-visible:outline-3 focus-visible:outline-verde">
      <span className="font-display text-lg font-bold text-tinta">{titulo}</span>
      <span className="text-sm leading-normal text-tinta-2">{texto}</span>
      <span className="mt-2 inline-flex min-h-10 items-center rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Da clic para completar</span>
    </button>
  );
}

async function guardarAlta(payload: Record<string, unknown>) {
  const r = await fetch("/api/v1/yo/alta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, ...j } as { ok: boolean; guardados?: string[]; avisos?: Record<string, string>; recargar?: boolean };
}

export function VistaInternaPerfil({ datos }: { datos: DatosVistaInterna }) {
  const router = useRouter();
  const [cajon, setCajon] = useState<null | "foto" | "sobre" | "servicios" | "localidades" | "fotos" | "trabaja" | "identidad" | "contacto" | "oficios">(null);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const p = datos.proveedor;

  function cerrar() { setCajon(null); setError(""); setAviso(""); }
  async function trasGuardar(res: { ok: boolean; avisos?: Record<string, string> }, mensaje = "Guardado.") {
    if (!res.ok || (res.avisos && Object.keys(res.avisos).length > 0)) {
      setError(Object.values(res.avisos ?? {})[0] ?? "No pudimos guardar. Intenta de nuevo.");
      return;
    }
    setAviso(mensaje);
    setError("");
    router.refresh();
    setTimeout(() => { cerrar(); }, 500);
  }

  const iniciales = p.nombre.split(" ").map((x) => x[0]).join("").toUpperCase().slice(0, 2);
  const tieneSobre = Boolean(p.presentacion?.trim());
  const tieneServicios = datos.servicios.length > 0;
  const tieneLocalidades = datos.localidadesElegidas.size > 0;
  const tieneFotos = datos.fotos.length > 0;
  const tieneIdentidad = p.tieneDocumento && Boolean(p.fechaNacimiento);
  const opciones = opcionesComoTrabaja(p.slugsOficios);
  const tieneTrabaja = p.ofreceGarantia || p.atiendeUrgencias || p.disponible24h || p.visitaAConvenir || p.aniosExperiencia != null;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[18px] border border-verde/20 bg-verde-claro/40 px-4 py-3 text-sm text-tinta-2">
        <b className="text-tinta">Vista interna de tu perfil.</b> Así lo verán tus clientes. Los bloques con <span className="font-semibold text-verde">“Da clic para completar”</span> solo los ves tú.
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-5">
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
                <p className="text-xs font-semibold uppercase tracking-[0.8px] text-gris">Vista previa</p>
                <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-[-0.8px]">{p.nombre || "Tu nombre"}</h1>
                <p className="mt-1 text-[15px] text-tinta-2">{datos.oficios.map((o) => o.nombre).join(" · ") || "Tus oficios aparecerán aquí"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setCajon("contacto")} className={btnEditar}>Editar datos</button>
                  <button type="button" onClick={() => setCajon("oficios")} className={btnEditar}>Editar oficios</button>
                </div>
              </div>
            </div>
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Sobre mí</h2>{tieneSobre && <button type="button" onClick={() => setCajon("sobre")} className={btnEditar}>Editar</button>}</div>
            {tieneSobre ? <p className="text-[15px] leading-[1.6] text-tinta-2">{p.presentacion}</p> : <Placeholder titulo="Cuéntales a tus clientes" texto="Una descripción corta sobre tu experiencia y cómo trabajas ayuda a que te escriban con más confianza." onClick={() => setCajon("sobre")} />}
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Servicios y tarifas</h2>{tieneServicios && <button type="button" onClick={() => setCajon("servicios")} className={btnEditar}>Editar</button>}</div>
            {tieneServicios ? (
              <div className="flex flex-col divide-y divide-borde-suave rounded-[18px] border border-borde-suave">
                {datos.servicios.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3.5 text-[15px]">
                    <span className="font-medium">{s.nombre}</span>
                    <span className="text-tinta-2">{s.precioDesde ? `Desde $${Number(s.precioDesde).toLocaleString("es-CO")}` : "A convenir"}</span>
                  </div>
                ))}
              </div>
            ) : <Placeholder titulo="Agrega tus servicios" texto="Muestra qué haces y un precio orientativo. Con al menos un servicio tu perfil puede enviarse a revisión." onClick={() => setCajon("servicios")} />}
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Dónde trabajas</h2>{tieneLocalidades && <button type="button" onClick={() => setCajon("localidades")} className={btnEditar}>Editar</button>}</div>
            {tieneLocalidades ? <ul className="flex flex-wrap gap-2">{datos.localidades.filter((l) => datos.localidadesElegidas.has(l.id)).map((l) => <li key={l.id} className="rounded-full bg-piedra px-3 py-1.5 text-sm">{l.nombre}</li>)}</ul> : <Placeholder titulo="Elige tus localidades" texto="Indica en qué zonas de Bogotá o Cartagena atiendes para aparecer en las búsquedas correctas." onClick={() => setCajon("localidades")} />}
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Fotos de tus trabajos</h2>{tieneFotos && <button type="button" onClick={() => setCajon("fotos")} className={btnEditar}>Editar</button>}</div>
            {tieneFotos ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{datos.fotos.map((f) => <li key={f.id} className="aspect-square overflow-hidden rounded-2xl bg-borde-suave">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.url} alt={f.descripcion ?? "Foto de trabajo"} className="size-full object-cover" loading="lazy" /></li>)}</ul> : <Placeholder titulo="Muestra tus trabajos" texto="Las fotos reales de tus trabajos son lo que más confianza genera en los clientes." onClick={() => setCajon("fotos")} />}
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Cómo trabajas</h2>{tieneTrabaja && <button type="button" onClick={() => setCajon("trabaja")} className={btnEditar}>Editar</button>}</div>
            {tieneTrabaja ? (
              <ul className="flex flex-col gap-2 text-[15px] text-tinta-2">
                {p.aniosExperiencia != null && <li><b className="text-tinta">Experiencia:</b> {p.aniosExperiencia} años</li>}
                {p.ofreceGarantia && <li>Ofrece garantía</li>}
                {p.atiendeUrgencias && <li>Atiende urgencias</li>}
                {p.disponible24h && <li>Disponible 24 horas</li>}
                {p.visitaAConvenir && <li>Visita a convenir</li>}
              </ul>
            ) : <Placeholder titulo="Cuéntanos cómo trabajas" texto="Años de experiencia, garantía, urgencias o visita a convenir ayudan a que el cliente sepa qué esperar." onClick={() => setCajon("trabaja")} />}
          </section>

          <section className={`${tarjeta} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className={h2}>Identidad y verificación</h2>{tieneIdentidad && <button type="button" onClick={() => setCajon("identidad")} className={btnEditar}>Editar</button>}</div>
            {tieneIdentidad ? <p className="text-[15px] text-tinta-2">Datos de identidad guardados. Solo los ve el equipo de verificación, nunca aparecen en tu página pública.</p> : <Placeholder titulo="Verifica tu identidad" texto="Tus datos de identidad son privados y solo los usa el equipo de verificación. Ayudan a dar más confianza a tu perfil." onClick={() => setCajon("identidad")} />}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <div className={`${tarjeta} p-5`}>
            <p className="text-sm font-semibold text-gris">Avance del perfil</p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">{datos.porcentaje}%</p>
            <div className="mt-3 h-2 rounded-full bg-piedra"><div className="h-2 rounded-full bg-verde" style={{ width: `${datos.porcentaje}%` }} /></div>
            {datos.faltantes.length > 0 ? (
              <div className="mt-4 flex flex-col gap-2 text-sm text-tinta-2">
                <p className="font-semibold text-tinta">Falta para publicar:</p>
                <ul className="list-disc pl-5">{datos.faltantes.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            ) : <p className="mt-4 text-sm font-semibold text-verde-oscuro">Tu perfil tiene lo necesario para enviarse a revisión.</p>}
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/panel/confirmar" aria-disabled={!datos.listo} className={`inline-flex min-h-12 items-center justify-center rounded-xl bg-tinta px-4 text-sm font-semibold text-white ${datos.listo ? "" : "pointer-events-none opacity-50"}`}>Enviar a revisión</Link>
              <Link href="/panel/alta" className="inline-flex min-h-11 items-center justify-center rounded-xl border-[1.5px] border-borde-campo px-4 text-sm font-semibold text-tinta">Abrir editor completo</Link>
            </div>
          </div>
          <div className={`${tarjeta} p-5 text-sm text-tinta-2`}>
            <p className="font-semibold text-tinta">Tu enlace público</p>
            <p className="mt-1 break-all font-mono text-xs text-gris">{datos.urlPublica}</p>
            <p className="mt-2">Cuando tu perfil sea aprobado, esta será la página que verán tus clientes.</p>
          </div>
        </aside>
      </div>

      {/* Cajones de edición */}
      <Cajon abierto={cajon === "foto"} titulo="Tu foto de perfil" alCerrar={cerrar}>
        <p className="mb-4 text-sm text-tinta-2">Los clientes confían más en perfiles con foto. Si no subes una, mostramos una imagen según tu oficio.</p>
        <CargaFotoPerfil actual={p.fotoPerfil} iniciales={iniciales} maxMb={datos.maxMbFoto} quitar={quitarFotoPerfilAccion} />
      </Cajon>

      <Cajon abierto={cajon === "contacto"} titulo="Tus datos de contacto" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const res = await guardarAlta({ nombrePublico: String(fd.get("nombrePublico") ?? ""), whatsapp: String(fd.get("whatsapp") ?? "") }); setGuardando(false); await trasGuardar(res); }}>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Nombre público</span><input name="nombrePublico" defaultValue={p.nombre} maxLength={80} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>WhatsApp</span><CampoWhatsapp name="whatsapp" defaultValue={p.whatsapp} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Correo</span><span className="flex min-h-12 items-center rounded-campo bg-piedra px-4 text-tinta-2">{p.correo}</span></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "sobre"} titulo="Sobre ti" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const res = await guardarAlta({ presentacion: String(fd.get("presentacion") ?? ""), aniosExperiencia: String(fd.get("aniosExperiencia") ?? "") }); setGuardando(false); await trasGuardar(res); }}>
          {p.slugsOficios.some(esOficioConAvisoSalud) && <p role="note" className="rounded-[14px] border-2 border-amarillo-oscuro bg-amarillo-suave p-3 text-sm text-amarillo-oscuro"><b>Aviso importante.</b> {AVISO_SERVICIOS_SALUD}</p>}
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Cuéntales a tus clientes</span><textarea name="presentacion" rows={5} maxLength={1000} defaultValue={p.presentacion ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-base" /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Años de experiencia</span><input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={`${campo} max-w-40`} /></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "oficios"} titulo="Tus oficios y página" alCerrar={cerrar}>
        <form className="flex flex-col gap-4" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const res = await guardarAlta({ categoria: fd.getAll("categoria").map(String), segmento: String(fd.get("segmento") ?? ""), slug: String(fd.get("slug") ?? "") }); setGuardando(false); await trasGuardar(res, res.recargar ? "Guardado. Actualizando…" : "Guardado."); }}>
          <fieldset className="flex flex-col gap-2 text-[15px]"><legend className="mb-1 text-sm font-semibold">¿Cómo trabajas?</legend>
            {([["independiente_sin_rut","Independiente, todavía sin RUT"],["independiente_con_rut","Independiente con RUT"],["empresa","Empresa"]] as const).map(([v,l]) => <label key={v} className="flex min-h-11 items-center gap-2.5"><input type="radio" name="segmento" value={v} defaultChecked={p.segmento === v} className="size-5 accent-verde" />{l}</label>)}
          </fieldset>
          <SelectorOficios oficios={datos.oficiosDisponibles} elegidos={datos.oficiosElegidos} />
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Dirección de tu página</span><div className="flex h-12 items-center rounded-campo border-[1.5px] border-borde-campo bg-white pl-4"><span className="font-mono text-sm text-gris">lastresb.com.co/</span><input name="slug" defaultValue={p.slug} className="h-full min-w-0 flex-1 rounded-r-campo pr-4 font-mono text-sm outline-none" /></div></label>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "servicios"} titulo="Servicios y tarifas" alCerrar={cerrar}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-tinta-2">Los precios son orientativos: se muestran como “desde”. Con un servicio ya puedes publicar.</p>
          {datos.servicios.map((s) => (
            <div key={s.id} className="flex flex-col gap-3 rounded-2xl border border-borde-suave bg-crema p-4">
              <form action={async (fd) => { await actualizarServicio(fd); router.refresh(); }} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={s.id} />
                <CamposServicio oficios={datos.oficios} sugeridos={datos.sugeridos} s={{ nombre: s.nombre, descripcion: s.descripcion, precioDesde: s.precioDesde, unidad: s.unidad, categoriaId: s.categoriaId }} />
                <div className="flex gap-2"><button type="submit" className={btnPrimario}>Guardar</button></div>
              </form>
              <form action={async (fd) => { await quitarServicio(fd); router.refresh(); }}><input type="hidden" name="id" value={s.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-ladrillo-oscuro">Quitar</button></form>
            </div>
          ))}
          {datos.oficios.length > 0 ? (
            <form action={async (fd) => { await agregarServicio(fd); router.refresh(); }} className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-borde-campo p-4">
              <h3 className="font-display text-lg font-bold">Agregar un servicio</h3>
              <CamposServicio oficios={datos.oficios} sugeridos={datos.sugeridos} />
              <button type="submit" className={btnPrimario}>Agregar servicio</button>
            </form>
          ) : <p className="rounded-[14px] bg-amarillo-suave px-4 py-3 text-sm text-amarillo-oscuro">Primero elige tus oficios en “Editar oficios”.</p>}
        </div>
      </Cajon>

      <Cajon abierto={cajon === "localidades"} titulo="Dónde trabajas" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const res = await guardarAlta({ localidad: fd.getAll("localidad").map(String) }); setGuardando(false); await trasGuardar(res); }}>
          <CasillasLocalidades localidades={datos.localidades} elegidas={datos.localidadesElegidas} />
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "fotos"} titulo="Fotos de tus trabajos" alCerrar={cerrar}>
        <div className="flex flex-col gap-4">
          <CargaFotos maxMb={datos.maxMbFoto} quedan={Math.max(0, datos.maxFotos - datos.fotos.length)} />
          {datos.fotos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {datos.fotos.map((f) => (
                <li key={f.id} className="flex flex-col gap-1.5">
                  <div className="aspect-square overflow-hidden rounded-2xl bg-borde-suave">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={f.url} alt={f.descripcion ?? "Foto de trabajo"} className="size-full object-cover" loading="lazy" /></div>
                  <form action={async (fd) => { await quitarFotoTrabajo(fd); router.refresh(); }}><input type="hidden" name="id" value={f.id} /><button type="submit" className="min-h-11 text-sm font-semibold text-ladrillo-oscuro">Quitar</button></form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Cajon>

      <Cajon abierto={cajon === "trabaja"} titulo="Cómo trabajas" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const payload: Record<string, unknown> = { _como: "1", aniosExperiencia: String(fd.get("aniosExperiencia") ?? "") };
          if (fd.get("ofreceGarantia")) payload.ofreceGarantia = "on"; if (fd.get("atiendeUrgencias")) payload.atiendeUrgencias = "on"; if (fd.get("disponible24h")) payload.disponible24h = "on"; if (fd.get("visitaAConvenir")) payload.visitaAConvenir = "on";
          const res = await guardarAlta(payload); setGuardando(false); await trasGuardar(res);
        }}>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Años de experiencia</span><input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={`${campo} max-w-40`} /></label>
          <fieldset className="flex flex-col gap-2 text-[15px]">
            <input type="hidden" name="_como" value="1" />
            {opciones.has("ofreceGarantia") && <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="ofreceGarantia" defaultChecked={p.ofreceGarantia} className="size-5 accent-verde" />Ofrezco garantía por mi trabajo</label>}
            {opciones.has("atiendeUrgencias") && <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="atiendeUrgencias" defaultChecked={p.atiendeUrgencias} className="size-5 accent-verde" />Atiendo urgencias el mismo día</label>}
            {opciones.has("disponible24h") && <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="disponible24h" defaultChecked={p.disponible24h} className="size-5 accent-verde" />Atiendo 24 horas</label>}
            <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="visitaAConvenir" defaultChecked={p.visitaAConvenir} className="size-5 accent-verde" />Visita a convenir</label>
          </fieldset>
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
        </form>
      </Cajon>

      <Cajon abierto={cajon === "identidad"} titulo="Identidad y verificación" alCerrar={cerrar}>
        <form className="flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); setGuardando(true); const fd = new FormData(e.currentTarget); const res = await guardarAlta({ tipoDocumento: String(fd.get("tipoDocumento") ?? "cc"), documento: String(fd.get("documento") ?? ""), fechaNacimiento: String(fd.get("fechaNacimiento") ?? ""), direccionNotificaciones: String(fd.get("direccionNotificaciones") ?? ""), numeroMatricula: String(fd.get("numeroMatricula") ?? "") }); setGuardando(false); await trasGuardar(res); }}>
          <p className="text-sm text-tinta-2">Estos datos son privados: solo los ve el equipo de verificación. No aparecen en tu página pública.</p>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Tipo de documento</span><select name="tipoDocumento" defaultValue={p.tipoDocumento ?? "cc"} className={campo}><option value="cc">Cédula de ciudadanía</option><option value="ce">Cédula de extranjería</option><option value="ppt">Permiso por protección temporal (PPT)</option><option value="nit">NIT</option></select></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Número</span><input name="documento" inputMode="numeric" autoComplete="off" placeholder={p.tieneDocumento ? "Escribe solo si quieres cambiarlo" : "Sin puntos ni espacios"} className={campo} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Fecha de nacimiento</span><input name="fechaNacimiento" type="date" defaultValue={p.fechaNacimiento ?? ""} className={`${campo} max-w-56`} /></label>
          <label className="flex flex-col gap-1.5"><span className={etiqueta}>Dirección de notificaciones (opcional)</span><input name="direccionNotificaciones" defaultValue={p.direccionNotificaciones ?? ""} className={campo} /></label>
          {datos.pideMatricula && <label className="flex flex-col gap-1.5"><span className={etiqueta}>Número de matrícula o tarjeta profesional (opcional)</span><input name="numeroMatricula" defaultValue={p.numeroMatricula ?? ""} className={campo} /></label>}
          {error && <p role="alert" className="text-sm text-ladrillo-oscuro">{error}</p>}
          {aviso && <p role="status" className="text-sm text-verde-oscuro">{aviso}</p>}
          <button type="submit" disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
          <div className="mt-2 border-t border-borde-suave pt-4">
            <p className="mb-3 text-sm font-semibold">Documentos de soporte (opcionales, privados)</p>
            <div className="flex flex-col gap-2.5">{datos.docs.map((d) => <CargaDocumento key={d.tipo} doc={d} />)}</div>
          </div>
        </form>
      </Cajon>
    </div>
  );
}