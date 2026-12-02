"use client";

/**
 * B1 · Barra de control administrativo de `/admin/proveedores/[id]` (SOLO backoffice; la ruta exige `exigirBackoffice`).
 * Estado del proveedor, correo verificado, revisión de documentos de identidad/RUT, notas internas e historial de eventos,
 * y acciones exclusivas de administración: «Aprobar y publicar» (`aprobarProveedor`) y «Rechazar» con cajón de motivo
 * (`rechazarProveedor`), enlace a la página pública. Reutiliza `Cajon`, `CargaDocumentosEquipo`, `guardarSeguimiento`,
 * `revelarDocumentoAdmin`. Nunca muestra el documento en público; la lectura completa es solo admin y queda auditada.
 */
import Link from "next/link";
import { useState } from "react";
import { CargaDocumentosEquipo } from "@/components/admin/CargaDocumentosEquipo";
import { Cajon } from "@/components/panel/Cajon";
import { Chip, campoAdmin } from "@/components/admin/Ui";
import { aprobarProveedor, rechazarProveedor, revelarDocumentoAdmin, guardarSeguimiento } from "@/app/admin/actions";
import { MOTIVOS_RECHAZO } from "@/lib/motivos-rechazo";
import { FUENTES_ORIGEN } from "@/lib/seguimiento";
import type { DocumentoRequerido } from "@/components/CargaDocumento";

const ESTADO: Record<string, { texto: string; tono: "amarillo" | "verde" | "rojo" | "gris" }> = {
  pendiente: { texto: "Pendiente", tono: "amarillo" },
  aprobado: { texto: "Aprobado", tono: "verde" },
  en_revision: { texto: "En revisión", tono: "amarillo" },
  rechazado: { texto: "Rechazado", tono: "rojo" },
  borrador: { texto: "Borrador", tono: "gris" },
  pausado: { texto: "Pausado", tono: "gris" },
  pausado_por_rut: { texto: "Pausado por RUT", tono: "gris" },
  suspendido: { texto: "Suspendido", tono: "rojo" },
};

const ACCIONES: Record<string, string> = {
  documento_abierto: "Se abrió un documento",
  documento_leido: "Se leyó el número de documento",
  proveedor_aprobado: "Aprobado y publicado",
  proveedor_rechazado: "Rechazado",
  alta_asistida: "Alta asistida por el equipo",
  seguimiento_actualizado: "Seguimiento actualizado",
  perfil_editado_por_equipo: "Perfil editado por el equipo",
  foto_cargada_equipo: "Foto de trabajo subida por el equipo",
  foto_quitada_equipo: "Foto de trabajo quitada",
  foto_perfil_cargada_equipo: "Foto de perfil subida por el equipo",
  foto_perfil_quitada_equipo: "Foto de perfil quitada",
  oficio_principal_cambiado: "Oficio principal cambiado",
};

const mb = (bytes: number) => `${(bytes / 1_048_576).toFixed(1).replace(".", ",")} MB`;
const fecha = (d: Date) => new Date(d).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export type DocAdmin = { id: string; tipo: string; mime: string; bytes: number };
export type RequisitoAdmin = { tipo: string; nombre: string; exigido: boolean };
export type EventoAdmin = { accion: string; motivo: string | null; creado: Date };

export function BarraAdminProveedor({
  proveedorId,
  estado,
  emailVerificado,
  nombreLegal,
  urlPublica,
  puedeDecidir,
  esAdmin,
  segmento,
  tipoDocumento,
  tieneDocumento,
  documentoMascara,
  fechaNacimiento,
  mayorDeEdad,
  rutFechaLimite,
  numeroMatricula,
  direccion,
  documentos,
  exigidos,
  documentosParaCargar,
  notasInternas,
  fuenteOrigen,
  primerContacto,
  ultimoContacto,
  proximaAccion,
  historial,
  creado,
  completitud,
}: {
  proveedorId: string;
  estado: string;
  emailVerificado: boolean;
  nombreLegal: string;
  urlPublica: string;
  puedeDecidir: boolean;
  esAdmin: boolean;
  segmento: string | null;
  tipoDocumento: string | null;
  tieneDocumento: boolean;
  documentoMascara: string;
  fechaNacimiento: string | null;
  mayorDeEdad: boolean | null;
  rutFechaLimite: string | null;
  numeroMatricula: string | null;
  direccion: string | null;
  documentos: DocAdmin[];
  exigidos: RequisitoAdmin[];
  documentosParaCargar: DocumentoRequerido[];
  notasInternas: string | null;
  fuenteOrigen: string | null;
  primerContacto: string | null;
  ultimoContacto: string | null;
  proximaAccion: string | null;
  historial: EventoAdmin[];
  creado: Date;
  completitud: number;
}) {
  const [rechazo, setRechazo] = useState(false);
  const [numeroDoc, setNumeroDoc] = useState<string | null>(null);
  const [errorDoc, setErrorDoc] = useState("");
  const [cargandoDoc, setCargandoDoc] = useState(false);
  const e = ESTADO[estado] ?? { texto: estado, tono: "gris" as const };
  const publicado = estado === "aprobado" || estado === "en_revision";

  async function revelar() {
    setCargandoDoc(true);
    setErrorDoc("");
    try {
      const fd = new FormData();
      fd.set("proveedorId", proveedorId);
      const res = await revelarDocumentoAdmin(fd);
      if (!res.ok) { setErrorDoc(res.error); return; }
      setNumeroDoc(res.numero);
    } catch {
      setErrorDoc("No pudimos leer el documento.");
    } finally {
      setCargandoDoc(false);
    }
  }

  return (
    <section aria-label="Barra de control administrativo" className={`flex flex-col gap-4 rounded-[20px] border-2 border-tinta bg-white p-[22px]`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-semibold uppercase tracking-[0.8px] text-gris">Barra de control administrativo · solo en /admin</p>
          <h2 className="font-display text-xl font-bold">Decisión y verificación</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Chip tono={e.tono}>{e.texto}</Chip>
            <Chip tono={emailVerificado ? "verde" : "amarillo"}>{emailVerificado ? "Correo verificado" : "Correo sin verificar"}</Chip>
            <span className="text-gris">Completitud {completitud} %</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {publicado && <Link href={urlPublica} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl border-[1.5px] border-borde-campo bg-white px-4 text-sm font-semibold text-tinta">Ver página pública →</Link>}
        </div>
      </div>

      {/* Decisión */}
      <div className="flex flex-col gap-3">
        {puedeDecidir ? (
          <div className="flex flex-wrap gap-3">
            <form action={aprobarProveedor}>
              <input type="hidden" name="proveedorId" value={proveedorId} />
              <button type="submit" className="h-12 rounded-xl bg-verde px-6 text-base font-bold text-white hover:bg-verde-oscuro">Aprobar y publicar</button>
            </form>
            {esAdmin && (
              <button type="button" onClick={() => setRechazo(true)} className="h-12 rounded-xl border-2 border-ladrillo bg-white px-6 text-[15px] font-bold text-ladrillo-oscuro">Rechazar</button>
            )}
          </div>
        ) : (
          <p className="text-[15px] text-tinta-2">Este proveedor está en estado «{e.texto}». La decisión solo aplica a pendientes, en revisión o borradores.</p>
        )}
        {puedeDecidir && !esAdmin && (
          <p className="text-[13px] text-gris">«Rechazar» con motivo es solo para rol admin; pides revisión como verificador/moderador.</p>
        )}
      </div>

      {/* Identidad / RUT */}
      <div className="rounded-2xl border border-[#EAE3D5] p-4">
        <h3 className="mb-3 font-display text-lg font-bold">Documentos de identidad / RUT</h3>
        <dl className="grid gap-x-4 gap-y-2 text-[15px] sm:grid-cols-[200px_minmax(0,1fr)]">
          <dt className="text-gris">Tipo de documento</dt><dd>{tipoDocumento?.toUpperCase() ?? "—"}</dd>
          <dt className="text-gris">Número de documento</dt>
          <dd>
            {tieneDocumento ? (
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-mono">{numeroDoc ?? documentoMascara}</span>
                {numeroDoc ? (
                  <button type="button" onClick={() => setNumeroDoc(null)} className="text-[13px] font-semibold text-gris hover:text-tinta">Ocultar</button>
                ) : esAdmin ? (
                  <button type="button" onClick={() => void revelar()} disabled={cargandoDoc} className="rounded-lg border-[1.5px] border-borde-campo px-2.5 py-1 text-[13px] font-semibold">{cargandoDoc ? "Leyendo…" : "Ver número completo (auditado)"}</button>
                ) : null}
                {errorDoc && <span className="text-[13px] text-ladrillo-oscuro">{errorDoc}</span>}
              </span>
            ) : "Sin número registrado"}
          </dd>
          <dt className="text-gris">Fecha de nacimiento</dt><dd>{fechaNacimiento ?? "—"}{mayorDeEdad !== null && <> · <b className={mayorDeEdad ? "text-verde-oscuro" : "text-ladrillo-oscuro"}>{mayorDeEdad ? "mayor de edad" : "menor de edad"}</b></>}</dd>
          <dt className="text-gris">Fecha límite RUT</dt><dd>{rutFechaLimite ?? "—"}{segmento === "independiente_sin_rut" ? " · independiente sin RUT" : ""}</dd>
          <dt className="text-gris">N.º de matrícula</dt><dd>{numeroMatricula ?? "—"}</dd>
          <dt className="text-gris">Dirección de notificaciones</dt><dd>{direccion ?? "—"}</dd>
        </dl>
        <div className="mt-3 flex flex-wrap gap-3">
          {exigidos.map((req) => {
            const d = documentos.find((x) => x.tipo === req.tipo);
            return d ? (
              <div key={req.tipo} className="flex flex-[1_1_220px] flex-col gap-2 rounded-2xl border border-[#EAE3D5] p-3.5">
                <b className="text-[15px]">{req.nombre}</b>
                <span className="text-[13px] text-gris">{d.mime.split("/")[1]?.toUpperCase()} · {mb(d.bytes)}</span>
                <a href={`/admin/documentos/${d.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center self-start rounded-[10px] border-[1.5px] border-borde-campo bg-white px-3 text-[13px] font-semibold">Abrir</a>
              </div>
            ) : (
              <div key={req.tipo} className="flex flex-[1_1_220px] flex-col gap-2 rounded-2xl border border-dashed border-ladrillo-claro bg-[#FDF3F0] p-3.5">
                <b className="text-[15px]">{req.nombre}</b>
                <span className="text-[13px] font-semibold text-ladrillo-oscuro">Falta · lo exige su segmento o categoría</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-gris">Cada apertura de archivo queda en la auditoría con tu nombre e IP. La lectura completa del número es solo admin y queda auditada.</p>
        {esAdmin && (
          <details className="mt-3 rounded-2xl bg-piedra px-4 py-3">
            <summary className="text-sm font-semibold">Cargar o cambiar documentos a nombre del proveedor</summary>
            <p className="mb-3 mt-2 text-[13px] leading-[1.45] text-gris">Para el alta en persona o si te los mandó por WhatsApp. Quedan en el bucket privado y cada carga se registra en la auditoría con tu nombre.</p>
            <CargaDocumentosEquipo proveedorId={proveedorId} documentos={documentosParaCargar} />
          </details>
        )}
      </div>

      {/* Notas internas + historial */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE3D5] p-4">
          <h3 className="mb-3 font-display text-lg font-bold">Notas internas / seguimiento <span className="text-sm font-normal text-gris">· solo el equipo</span></h3>
          <form action={guardarSeguimiento} className="flex flex-col gap-3">
            <input type="hidden" name="proveedorId" value={proveedorId} />
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Fuente de origen
              <select name="fuente" defaultValue={fuenteOrigen ?? ""} className={campoAdmin}><option value="">Sin definir</option>{FUENTES_ORIGEN.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            </label>
            <div className="flex flex-wrap gap-3">
              <label className="flex flex-[1_1_160px] flex-col gap-1.5 text-sm font-semibold">Primer contacto<input name="primerContacto" type="date" defaultValue={primerContacto ?? ""} className={campoAdmin} /></label>
              <label className="flex flex-[1_1_160px] flex-col gap-1.5 text-sm font-semibold">Último contacto<input name="ultimoContacto" type="date" defaultValue={ultimoContacto ?? ""} className={campoAdmin} /></label>
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Próxima acción<input name="proximaAccion" maxLength={200} defaultValue={proximaAccion ?? ""} placeholder="Ej: Pedirle las fotos de trabajos" className={campoAdmin} /></label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">Notas internas<textarea name="notas" rows={3} maxLength={2000} defaultValue={notasInternas ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></label>
            <button type="submit" className="h-11 self-start rounded-xl bg-tinta px-5 text-sm font-semibold text-white">Guardar seguimiento</button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#EAE3D5] p-4">
          <h3 className="mb-3 font-display text-lg font-bold">Historial de eventos</h3>
          <ol className="flex flex-col gap-2.5 text-sm">
            {historial.map((h, i) => (
              <li key={i} className="flex gap-2.5"><span className="mt-1.5 size-2 flex-none rounded-full bg-tinta" /><span>{ACCIONES[h.accion] ?? h.accion}{h.motivo && `: ${h.motivo}`} <span className="text-gris">· {fecha(h.creado)}</span></span></li>
            ))}
            <li className="flex gap-2.5"><span className="mt-1.5 size-2 flex-none rounded-full bg-[#9AA3A0]" /><span>Perfil creado <span className="text-gris">· {fecha(creado)}</span></span></li>
          </ol>
        </div>
      </div>

      {/* Rechazo con cajón */}
      <Cajon abierto={rechazo} titulo="Rechazar proveedor" alCerrar={() => setRechazo(false)}>
        <form action={rechazarProveedor} className="flex flex-col gap-3">
          <input type="hidden" name="proveedorId" value={proveedorId} />
          <p className="text-sm text-tinta-2">El proveedor recibe el motivo por correo y queda en estado «Rechazado». Todo queda en la auditoría.</p>
          <label htmlFor="motivo-rechazo" className="text-sm font-semibold">Motivo de rechazo</label>
          <select id="motivo-rechazo" name="motivo" className={campoAdmin}>
            {MOTIVOS_RECHAZO.map((m) => <option key={m}>{m}</option>)}
          </select>
          <label htmlFor="mensaje-rechazo" className="text-sm font-semibold">Mensaje al proveedor</label>
          <textarea id="mensaje-rechazo" name="mensaje" rows={3} placeholder="Ej: Sube la matrícula de gas vigente para poder aparecer en esa categoría." className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" />
          <span className="rounded-lg bg-amarillo-suave px-2.5 py-2 text-xs text-amarillo-oscuro">Lista de motivos: propuesta pendiente del visto bueno de Andrés.</span>
          <button type="submit" className="h-[46px] rounded-xl border-2 border-ladrillo bg-white text-[15px] font-bold text-ladrillo-oscuro">Rechazar con motivo</button>
        </form>
      </Cajon>
    </section>
  );
}
