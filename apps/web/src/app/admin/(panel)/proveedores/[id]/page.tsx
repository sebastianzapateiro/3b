import { notFound } from "next/navigation";
import { rutaPublicaDe } from "@/lib/ruta-proveedor";
import { aprobarProveedor, cambiarOficioPrincipalEquipo, editarPerfilComoEquipo, editarTodoComoAdmin, guardarServicioComoEquipo, quitarFotoComoEquipo, guardarSeguimiento, quitarServicioComoEquipo, rechazarProveedor, reenviarInvitacion } from "@/app/admin/actions";
import { CargaDocumentosEquipo } from "@/components/admin/CargaDocumentosEquipo";
import { Aviso, Chip, Encabezado, Iniciales, tarjeta, campoAdmin } from "@/components/admin/Ui";
import { etiquetaSegmento, listarLocalidades, listarOficios, obtenerRevision } from "@/lib/admin";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { REDES, serviciosSugeridos } from "@las3b/shared";
import { SelectorServicio } from "@/components/panel/SelectorServicio";
import { CargaFotos } from "@/components/CargaFotos";
import { fotosDelProveedor } from "@/lib/fotos";
import { parametro } from "@/lib/parametros";
import { SelectorLocalidades } from "@/components/admin/SelectorLocalidades";
import { exigirBackoffice } from "@/lib/verificacion";
import { CATEGORIA_SIN_PRECIO } from "@/lib/precios";
import { documentosExigidos, estadoDocumentos } from "@/lib/documentos";
import { enlaceVigente, esCorreoFicticio, estadoInvitaciones, invitacionPorWhatsApp } from "@/lib/invitaciones";
import { MOTIVOS_RECHAZO } from "@/lib/motivos-rechazo";
import { FUENTES_ORIGEN } from "@/lib/seguimiento";

const ESTADO_PERFIL = { borrador: "Perfil en borrador", completo: "Perfil completo", publicado: "Publicado" } as const;
const DECLARACIONES = [
  ["emiteFactura", "Emite factura"], ["ofreceGarantia", "Ofrece garantía"], ["atiendeUrgencias", "Atiende urgencias el mismo día"],
  ["disponible24h", "Atiende 24 horas, incluidos fines de semana y festivos"], ["visitaAConvenir", "Visita a convenir con el cliente"],
] as const;

/** Campos de un servicio. Con varios oficios se elige a cuál pertenece; Aseo no lleva precio. */
function CamposServicio({ oficios, servicio }: { oficios: { id: number; nombre: string; slug: string }[]; servicio?: { nombre: string; descripcion: string | null; precioDesde: string | null; unidad: string; categoriaId: number | null } }) {
  const oficio = oficios.length === 1 ? oficios[0] : oficios.find((o) => o.id === servicio?.categoriaId);
  const sinPrecio = oficio?.slug === CATEGORIA_SIN_PRECIO;
  return (
    <div className="flex flex-wrap gap-2">
      {/* El menú de servicios sale del catálogo según el oficio elegido; «Otro servicio» permite escribir uno propio. */}
      <div className="flex flex-[1_1_100%] flex-wrap gap-2">
        <SelectorServicio
          oficios={oficios}
          sugeridos={Object.fromEntries(oficios.map((o) => [o.id, serviciosSugeridos(o.slug)]))}
          mostrarOficio={oficios.length > 1}
          oficioInicial={servicio?.categoriaId ?? oficios[0]?.id}
          nombreInicial={servicio?.nombre ?? ""}
          etiquetaOficio="Oficio"
          claseCampo={`${campoAdmin} w-full`}
          claseEtiqueta="text-[13px] font-semibold text-gris"
        />
      </div>
      <input name="descripcion" maxLength={140} defaultValue={servicio?.descripcion ?? ""} placeholder="Detalle (opcional)" aria-label="Detalle" className={`${campoAdmin} flex-[2_1_200px]`} />
      {sinPrecio ? (
        <span className="flex h-11 flex-[1_1_160px] items-center text-sm font-semibold text-tinta-2">A convenir con el cliente</span>
      ) : (
        <>
          <input name="precio" inputMode="numeric" defaultValue={servicio?.precioDesde ?? ""} placeholder="Precio desde" aria-label="Precio desde" className={`${campoAdmin} flex-[1_1_120px]`} />
          <select name="unidad" defaultValue={servicio?.unidad ?? "visita"} aria-label="Por" className={`${campoAdmin} flex-[1_1_120px]`}>
            {[["visita", "Por visita"], ["hora", "Por hora"], ["clase", "Por clase"], ["metro2", "Por m²"], ["trayecto", "Por trayecto"], ["trabajo", "Por trabajo"]].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </>
      )}
    </div>
  );
}

/** B1, B2 · Revisión de proveedor, documentos, decisión e insignias. Mockup: docs/mockups/BO_Revision.dc.html. */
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

const mb = (bytes: number) => `${(bytes / 1_048_576).toFixed(1).replace(".", ",")} MB`;
const fecha = (d: Date) => new Date(d).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
const ACCIONES: Record<string, string> = {
  documento_abierto: "Se abrió un documento",
  proveedor_aprobado: "Aprobado y publicado",
  proveedor_rechazado: "Rechazado",
  alta_asistida: "Alta asistida por el equipo",
  seguimiento_actualizado: "Seguimiento actualizado",
  perfil_editado_por_equipo: "Perfil editado por el equipo",
};

export const metadata = { title: "Proveedor" };

export default async function Revision({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, todasLocalidades, todosOficios, { roles }, maxMbFoto, maximoFotos] = await Promise.all([obtenerRevision(id), listarLocalidades(), listarOficios(), exigirBackoffice(), parametro("foto_max_mb"), parametro("fotos_max")]);
  const esAdmin = roles.includes("admin");
  if (!p) notFound();
  const fotos = await fotosDelProveedor(p.id);

  const estado = ESTADO[p.estado] ?? { texto: p.estado, tono: "gris" as const };
  const exigidos = documentosExigidos(p.segmento, p.categorias).filter((e) => e.exigido);
  const aplicaMenores = p.categorias.some((c) => c.menores);
  const tieneRut = p.insignias.some((i) => i.clave === "formalizado");
  const puedeDecidir = p.estado === "pendiente" || p.estado === "en_revision" || p.estado === "borrador";
  const borrador = p.estado === "borrador";
  const [docs, invitaciones, enlace] = await Promise.all([
    estadoDocumentos(p.id),
    borrador ? estadoInvitaciones([p.usuarioId]) : null,
    borrador ? enlaceVigente(p.usuarioId, "/panel/confirmar") : null,
  ]);
  const invitacion = invitaciones?.get(p.usuarioId);
  const sinCorreo = !p.correo || esCorreoFicticio(p.correo);

  return (
    <>
      <Encabezado
        atras={{ href: "/admin/aprobaciones", texto: "Aprobaciones" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3.5">
            <Iniciales nombre={p.nombre} className="size-[52px] rounded-[14px] text-xl font-extrabold" />
            <span className="flex flex-col gap-1">
              <span className="text-[28px]">{p.nombre}</span>
              <span className="flex flex-wrap items-center gap-2 font-sans text-sm font-normal tracking-normal text-gris">
                <Chip tono={estado.tono}>{estado.texto}</Chip>
                {etiquetaSegmento(p.segmento)} · {p.categorias.map((c) => c.nombre).join(", ") || "Sin categorías"} · {p.localidades.join(", ") || "Sin localidades"}
              </span>
            </span>
          </span>
        }
      />

      <main className="flex flex-wrap items-start gap-6 px-5 pb-10 pt-6 lg:px-8">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-5">
          <Aviso ok={sp.ok} error={sp.error} />

          {borrador && invitacion && (
            <section className="flex flex-col gap-3 rounded-[20px] border-2 border-tinta bg-white p-[22px]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold">Invitación al proveedor</h2>
                <Chip tono={invitacion.estado === "acepto" ? "verde" : invitacion.estado === "esperando" ? "amarillo" : "rojo"}>
                  {invitacion.estado === "acepto" ? "Aceptó · creó su clave" : invitacion.estado === "esperando" ? `Esperando · vence ${fecha(invitacion.vence!)}` : invitacion.estado === "vencio" ? "Venció" : "Sin enviar"}
                </Chip>
              </div>
              <p className="text-sm leading-[1.45] text-tinta-2">
                {invitacion.estado === "acepto"
                  ? "Ya entró: debe revisar sus datos, aceptar los términos y enviar su perfil a revisión desde su panel."
                  : "Con el enlace crea su clave, revisa los datos que llenaste, acepta términos y autorizaciones (Ley 1581) y envía su perfil a revisión."}
              </p>
              {sinCorreo ? (
                <p className="rounded-xl bg-amarillo-suave px-3.5 py-3 text-sm text-amarillo-oscuro">No tiene correo: lo necesita para ingresar. Pídeselo y regístralo para poder invitarlo.</p>
              ) : invitacion.estado !== "acepto" && (
                <div className="flex flex-wrap gap-2.5">
                  {enlace && p.whatsapp && (
                    <a href={invitacionPorWhatsApp(p.whatsapp, p.nombre, enlace.url, Math.max(1, Math.round((+enlace.vence - Date.now()) / 3_600_000)))} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-xl bg-verde px-4 text-sm font-semibold text-white hover:bg-verde-oscuro">Enviar por WhatsApp</a>
                  )}
                  <form action={reenviarInvitacion}>
                    <input type="hidden" name="proveedorId" value={p.id} />
                    <button type="submit" className="h-11 rounded-xl border-[1.5px] border-borde-campo bg-white px-4 text-sm font-semibold">{invitacion.estado === "sin_invitacion" ? "Enviar invitación por correo" : "Reenviar (enlace nuevo)"}</button>
                  </form>
                </div>
              )}
            </section>
          )}

          <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
            <h2 className="font-display text-xl font-bold">Datos del alta</h2>
            <dl className="grid gap-x-4 gap-y-2.5 text-[15px] sm:grid-cols-[200px_minmax(0,1fr)]">
              <dt className="text-gris">Nombre público</dt><dd>{p.nombre}</dd>
              <dt className="text-gris">Documento</dt><dd>{p.tipoDocumento?.toUpperCase() ?? "—"} {p.documentoMascara} <span className="text-[13px] text-gris">· la lectura completa se audita</span></dd>
              <dt className="text-gris">Fecha de nacimiento</dt>
              <dd>{p.fechaNacimiento ?? "—"}{p.mayorDeEdad !== null && <> · <b className={p.mayorDeEdad ? "text-verde-oscuro" : "text-ladrillo-oscuro"}>{p.mayorDeEdad ? "mayor de edad" : "menor de edad"}</b></>}</dd>
              <dt className="text-gris">Dirección de notificaciones</dt><dd>{p.direccion ?? "—"}</dd>
              <dt className="text-gris">N.º de matrícula</dt><dd>{p.numeroMatricula ?? "—"}</dd>
              <dt className="text-gris">WhatsApp</dt><dd>{p.whatsappMascara}</dd>
              <dt className="text-gris">Correo</dt>
              <dd>{p.correo && !p.correo.endsWith(".invalid") ? p.correo : "Sin correo"} {p.correoVerificado && <span className="font-semibold text-verde-oscuro">· verificado</span>}</dd>
              <dt className="text-gris">Respuestas del segmento</dt>
              <dd>{etiquetaSegmento(p.segmento)} · {p.emiteFactura ? "emite factura" : "no emite factura"}{p.rutFechaLimite && ` · plazo de RUT hasta ${p.rutFechaLimite}`}</dd>
            </dl>
          </section>

          {esAdmin && (
            <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
              <h2 className="font-display text-xl font-bold">Editar todos los datos</h2>
              <p className="-mt-1 text-sm text-gris">Solo administradores. Sirve en cualquier estado del perfil. Al proveedor le llega un aviso con <b>qué</b> cambió (no los valores) y todo queda en la auditoría.</p>
              <form action={editarTodoComoAdmin} className="flex flex-col gap-3.5">
                <input type="hidden" name="proveedorId" value={p.id} />
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Nombre completo o razón social<input name="nombreLegal" required defaultValue={p.nombreLegal} className={campoAdmin} /></label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Nombre público<input name="nombrePublico" required defaultValue={p.nombre} className={campoAdmin} /></label>
                  <div className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">
                    <label htmlFor="slug-edicion">Dirección de su página</label>
                    <div className="flex h-11 max-w-[480px] items-center overflow-hidden rounded-xl border-[1.5px] border-borde-campo">
                      <span className="flex h-full items-center border-r-[1.5px] border-borde-campo bg-piedra px-2.5 font-mono text-[13px] font-semibold text-tinta-2">lastresb.com.co/</span>
                      <input id="slug-edicion" name="slug" required defaultValue={p.slug} className="h-full min-w-0 flex-1 px-2.5 font-mono text-sm font-normal outline-none" />
                    </div>
                    <span className="text-xs font-normal text-gris">Si la cambias, la dirección anterior sigue funcionando y redirige a la nueva.</span>
                  </div>
                  <div className="flex flex-col gap-1.5 text-sm font-semibold"><label htmlFor="whatsapp-edicion">WhatsApp</label><CampoWhatsapp id="whatsapp-edicion" defaultValue={p.whatsapp} className={campoAdmin} /></div>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Correo<input name="correo" type="email" defaultValue={p.correo && !p.correo.endsWith(".invalid") ? p.correo : ""} placeholder="Sin correo" className={campoAdmin} /><span className="text-xs font-normal text-gris">Si lo cambias, la cuenta queda por verificar.</span></label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Cómo trabaja
                    <select name="segmento" defaultValue={p.segmento ?? "independiente_sin_rut"} className={campoAdmin}>
                      <option value="independiente_sin_rut">Independiente, sin RUT</option>
                      <option value="independiente_con_rut">Independiente con RUT</option>
                      <option value="empresa">Empresa</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Años de experiencia<input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={campoAdmin} /></label>
                  <div className="flex gap-2.5">
                    <label className="flex w-24 flex-none flex-col gap-1.5 text-sm font-semibold">Tipo<select name="tipoDocumento" defaultValue={p.tipoDocumento ?? "cc"} className={campoAdmin}><option value="cc">CC</option><option value="ce">CE</option><option value="ppt">PPT</option><option value="nit">NIT</option></select></label>
                    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-semibold">Número de documento<input name="documento" inputMode="numeric" placeholder="••••••••  (vacío = no cambiar)" className={campoAdmin} /></label>
                  </div>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">Fecha de nacimiento<input name="fechaNacimiento" type="date" defaultValue={p.fechaNacimientoIso} className={campoAdmin} /></label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold sm:col-span-2">Dirección de notificaciones <span className="font-normal text-gris">(opcional)</span><input name="direccion" defaultValue={p.direccion ?? ""} className={campoAdmin} /></label>
                  <label className="flex flex-col gap-1.5 text-sm font-semibold">N.º de matrícula<input name="numeroMatricula" defaultValue={p.numeroMatricula ?? ""} className={campoAdmin} /></label>
                </div>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Presentación <span className="font-normal text-gris">(hasta 1000 caracteres)</span><textarea name="presentacion" rows={6} maxLength={1000} defaultValue={p.presentacion ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></label>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="mb-1 text-sm font-semibold">Redes sociales y sitio web <span className="font-normal text-gris">(usuario como @tunegocio o enlace; vacío = sin red)</span></legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {REDES.map((r) => (
                      <label key={r.clave} className="flex flex-col gap-1.5 text-sm font-semibold">{r.nombre}<input name={`red_${r.clave}`} defaultValue={p.redes[r.clave] ?? ""} placeholder={r.ejemplo} inputMode="url" maxLength={200} className={campoAdmin} /></label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-2 text-sm font-semibold">Oficios <span className="font-normal text-gris">(al menos uno; para quitar uno, primero cambia o quita sus servicios)</span></legend>
                  <div className="flex flex-wrap gap-2">
                    {todosOficios.map((o) => (
                      <label key={o.id} className="flex h-[38px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-borde-campo px-3.5 text-sm has-[:checked]:border-verde has-[:checked]:bg-verde has-[:checked]:font-semibold has-[:checked]:text-white">
                        <input type="checkbox" name="categoria" value={o.id} defaultChecked={p.oficioIds.includes(o.id)} className="size-4 accent-white" />{o.nombre}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <SelectorLocalidades locs={todasLocalidades} inicial={p.localidadIds} />
                <fieldset className="flex flex-col gap-1"><legend className="mb-1 text-sm font-semibold">Lo que declara</legend>
                  {DECLARACIONES.map(([k, t]) => <label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={p.declaraciones[k]} className="size-[18px] accent-verde" />{t}</label>)}
                </fieldset>
                <label className="flex min-h-11 items-center gap-2.5 rounded-xl bg-piedra px-3.5 text-sm font-semibold"><input type="checkbox" name="avisar" defaultChecked className="size-[18px] accent-verde" />Avisar al proveedor por correo qué cambió</label>
                <button type="submit" className="h-12 self-start rounded-xl bg-tinta px-6 text-[15px] font-semibold text-white">Guardar todos los cambios</button>
              </form>
            </section>
          )}
          <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Documentos privados</h2>
              <span className="text-[13px] text-gris">Cada apertura queda en la auditoría con tu nombre e IP</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {exigidos.map((e) => {
                const d = p.documentos.find((x) => x.tipo === e.tipo);
                return d ? (
                  <div key={e.tipo} className="flex flex-[1_1_220px] flex-col gap-2 rounded-2xl border border-[#EAE3D5] p-3.5">
                    <b className="text-[15px]">{e.nombre}</b>
                    <span className="text-[13px] text-gris">{d.mime.split("/")[1]?.toUpperCase()} · {mb(d.bytes)}</span>
                    {/* Enlace normal (sin prefetch): cada visita registra la apertura en la auditoría. */}
                    <a href={`/admin/documentos/${d.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center self-start rounded-[10px] border-[1.5px] border-borde-campo bg-white px-3 text-[13px] font-semibold">Abrir</a>
                  </div>
                ) : (
                  <div key={e.tipo} className="flex flex-[1_1_220px] flex-col gap-2 rounded-2xl border-[1.5px] border-dashed border-ladrillo-claro bg-[#FDF3F0] p-3.5">
                    <b className="text-[15px]">{e.nombre}</b>
                    <span className="text-[13px] font-semibold text-ladrillo-oscuro">Falta · lo exige su segmento o categoría</span>
                  </div>
                );
              })}
            </div>
            <details className="rounded-2xl bg-piedra px-4 py-3" open={borrador && p.documentos.length === 0}>
              <summary className="text-sm font-semibold">Cargar o cambiar documentos a nombre del proveedor</summary>
              <p className="mb-3 mt-2 text-[13px] leading-[1.45] text-gris">Para el alta en persona o si te los mandó por WhatsApp. Quedan en el bucket privado y cada carga se registra en la auditoría con tu nombre.</p>
              <CargaDocumentosEquipo proveedorId={p.id} documentos={docs.lista} />
            </details>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Fotos de trabajos</h2>
              <span className="text-sm text-gris">{fotos.length} de {maximoFotos}</span>
            </div>
            <p className="-mt-1 text-sm text-gris">Públicas: salen en la página del proveedor y suben su nivel. A diferencia de los documentos, estas sí las ve cualquiera. Súbelas solo si el proveedor te las dio y autorizó publicarlas.</p>
            <CargaFotos api={`/api/v1/admin/proveedores/${p.id}/fotos`} maxMb={maxMbFoto} quedan={Math.max(0, maximoFotos - fotos.length)} textoAutoria="El proveedor me confirmó que estas fotos son de trabajos hechos por él y autorizó publicarlas." />
            {fotos.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {fotos.map((f) => (
                  <li key={f.id} className="flex flex-col gap-1.5">
                    <div className="aspect-square overflow-hidden rounded-2xl bg-borde-suave">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt={f.descripcion ?? "Foto de trabajo"} className="size-full object-cover" loading="lazy" />
                    </div>
                    <form action={quitarFotoComoEquipo}>
                      <input type="hidden" name="proveedorId" value={p.id} />
                      <input type="hidden" name="fotoId" value={f.id} />
                      <button type="submit" className="inline-flex min-h-11 items-center text-sm font-semibold text-ladrillo-oscuro">Quitar</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <h2 className="font-display text-xl font-bold">Lista de verificación</h2>
            {[
              "El nombre coincide con el documento",
              "Documento legible y vigente (CC, CE o PPT)",
              "Mayor de edad según la fecha de nacimiento",
              "Documentos exigidos por segmento y categorías completos",
              "Perfil público sin datos personales, menores ni suplantación",
            ].map((t) => (
              <label key={t} className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" className="size-5 accent-verde" />{t}</label>
            ))}
          </section>

          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Perfil: {p.completitud} % completo</h2>
              <Chip tono={p.estadoPerfil === "publicado" ? "verde" : p.estadoPerfil === "completo" ? "amarillo" : "gris"}>{ESTADO_PERFIL[p.estadoPerfil]}</Chip>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-piedra" role="progressbar" aria-valuenow={p.completitud} aria-valuemin={0} aria-valuemax={100} aria-label="Completitud del perfil"><div className="h-full rounded-full bg-verde" style={{ width: `${p.completitud}%` }} /></div>
            <p className="text-sm text-tinta-2">{p.faltanPerfil.length ? `Falta: ${p.faltanPerfil.join(", ")}.` : "Tiene todo lo mínimo para publicarse."}</p>
            <details className="rounded-2xl bg-piedra px-4 py-3">
              <summary className="text-sm font-semibold">Editar perfil a nombre del proveedor</summary>
              <form action={editarPerfilComoEquipo} className="mt-3 flex flex-col gap-3">
                <input type="hidden" name="proveedorId" value={p.id} />
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Nombre público<input name="nombrePublico" required defaultValue={p.nombre} className={campoAdmin} /></label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">WhatsApp<input name="whatsapp" required defaultValue={p.whatsapp} inputMode="tel" className={campoAdmin} /></label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Presentación <span className="font-normal text-gris">(hasta 1000 caracteres)</span><textarea name="presentacion" rows={5} maxLength={1000} defaultValue={p.presentacion ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Años de experiencia<input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={campoAdmin} /></label>
                <SelectorLocalidades locs={todasLocalidades} inicial={p.localidadIds} />
                <fieldset className="flex flex-col gap-1"><legend className="mb-1 text-sm font-semibold">Lo que declara</legend>
                  {DECLARACIONES.map(([k, t]) => <label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={p.declaraciones[k]} className="size-[18px] accent-verde" />{t}</label>)}
                </fieldset>
                <button type="submit" className="h-11 self-start rounded-xl bg-tinta px-5 text-sm font-semibold text-white">Guardar perfil</button>
                <span className="text-[13px] leading-[1.45] text-gris">Queda en la auditoría con tu nombre. No incluye datos sensibles (documento, RUT, nacimiento, dirección) ni los oficios; las fotos las sube el proveedor.</span>
              </form>
            </details>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Servicios y precios</h2>
              <span className="text-[13px] text-gris">Aseo y limpieza va «a convenir», sin precio</span>
            </div>
            {p.servicios.map((s) => (
              <div key={s.id} className="flex flex-col gap-2 rounded-2xl border border-[#EAE3D5] p-3.5">
                <form action={guardarServicioComoEquipo} className="flex flex-col gap-2">
                  <input type="hidden" name="proveedorId" value={p.id} /><input type="hidden" name="servicioId" value={s.id} />
                  <CamposServicio oficios={p.categorias} servicio={s} />
                  <button type="submit" className="h-10 self-start rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Guardar</button>
                </form>
                <form action={quitarServicioComoEquipo}>
                  <input type="hidden" name="proveedorId" value={p.id} /><input type="hidden" name="servicioId" value={s.id} />
                  <button type="submit" className="min-h-9 text-sm font-semibold text-ladrillo-oscuro">Quitar este servicio</button>
                </form>
              </div>
            ))}
            <details className="rounded-2xl bg-piedra px-4 py-3">
              <summary className="text-sm font-semibold">Agregar un servicio</summary>
              <form action={guardarServicioComoEquipo} className="mt-3 flex flex-col gap-2">
                <input type="hidden" name="proveedorId" value={p.id} />
                <CamposServicio oficios={p.categorias} />
                <button type="submit" className="h-10 self-start rounded-xl bg-verde px-4 text-sm font-semibold text-white">Agregar servicio</button>
              </form>
            </details>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Seguimiento</h2>
              <span className="text-[13px] text-gris">Solo lo ve el equipo</span>
            </div>
            <form action={guardarSeguimiento} className="flex flex-col gap-3">
              <input type="hidden" name="proveedorId" value={p.id} />
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Fuente de origen
                <select name="fuente" defaultValue={p.fuenteOrigen ?? ""} className={campoAdmin}><option value="">Sin definir</option>{FUENTES_ORIGEN.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              </label>
              <div className="flex flex-wrap gap-3">
                <label className="flex flex-[1_1_160px] flex-col gap-1.5 text-sm font-semibold">Primer contacto<input name="primerContacto" type="date" defaultValue={p.primerContacto ?? ""} className={campoAdmin} /></label>
                <label className="flex flex-[1_1_160px] flex-col gap-1.5 text-sm font-semibold">Último contacto<input name="ultimoContacto" type="date" defaultValue={p.ultimoContacto ?? ""} className={campoAdmin} /></label>
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Próxima acción<input name="proximaAccion" maxLength={200} defaultValue={p.proximaAccion ?? ""} placeholder="Ej: Pedirle las fotos de trabajos" className={campoAdmin} /></label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Notas<textarea name="notas" rows={3} maxLength={2000} defaultValue={p.notasInternas ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></label>
              <button type="submit" className="h-11 self-start rounded-xl bg-tinta px-5 text-sm font-semibold text-white">Guardar seguimiento</button>
            </form>
          </section>

          <section className={`${tarjeta} flex flex-col gap-2.5 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Así se verá su página</h2>
              <span className="font-mono text-[13px] text-verde-oscuro">lastresb.com.co{await rutaPublicaDe(p.id, p.slug)}</span>
            </div>
            <p className="text-[15px] leading-[1.55] text-tinta-2">{p.presentacion || "Sin presentación."}</p>
            <span className="text-sm text-gris">{p.totalServicios} servicios</span>
            {p.categorias.length > 1 && (
              <form action={cambiarOficioPrincipalEquipo} className="flex flex-wrap items-end gap-2 border-t border-borde-suave pt-3">
                <input type="hidden" name="proveedorId" value={p.id} />
                <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-semibold">
                  Oficio principal <span className="font-normal text-gris">(va en la dirección principal, el título y la vista previa)</span>
                  <select name="oficio" defaultValue={p.categorias.find((c) => c.principal)?.id} className={campoAdmin}>
                    {p.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                </label>
                <button type="submit" className="h-11 rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Cambiar</button>
              </form>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className={`flex flex-col gap-3.5 rounded-[20px] border-2 border-tinta bg-white p-[22px]`}>
            <h2 className="font-display text-xl font-bold">Decisión</h2>
            {puedeDecidir ? (
              <>
                <form action={aprobarProveedor} className="flex flex-col gap-2">
                  <input type="hidden" name="proveedorId" value={p.id} />
                  <button type="submit" className="h-[50px] rounded-xl bg-verde text-base font-bold text-white">Aprobar y publicar</button>
                  <span className="text-[13px] leading-[1.45] text-gris">
                    Otorga la insignia Verificado.{p.segmento === "independiente_sin_rut" && " Como no tiene RUT, se fija el plazo de RUT (parámetro de configuración, 30 días por defecto)."}
                  </span>
                </form>
                <div className="h-px bg-[#EAE3D5]" />
                <form action={rechazarProveedor} className="flex flex-col gap-3">
                  <input type="hidden" name="proveedorId" value={p.id} />
                  <label htmlFor="motivo" className="text-sm font-semibold">Motivo de rechazo</label>
                  <select id="motivo" name="motivo" className={campoAdmin}>
                    {MOTIVOS_RECHAZO.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  <label htmlFor="mensaje" className="text-sm font-semibold">Mensaje al proveedor</label>
                  <textarea id="mensaje" name="mensaje" rows={3} placeholder="Ej: Sube la matrícula de gas vigente para poder aparecer en esa categoría." className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" />
                  <button type="submit" className="h-[46px] rounded-xl border-2 border-ladrillo bg-white text-[15px] font-bold text-ladrillo-oscuro">Rechazar con motivo</button>
                  <span className="rounded-lg bg-amarillo-suave px-2.5 py-2 text-xs text-amarillo-oscuro">Lista de motivos: propuesta pendiente del visto bueno de Andrés.</span>
                </form>
              </>
            ) : (
              <p className="text-[15px] text-tinta-2">Este proveedor está en estado «{estado.texto}». La decisión solo aplica a pendientes, en revisión o borradores.</p>
            )}
          </section>

          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <h2 className="font-display text-xl font-bold">Insignias</h2>
            <div className="flex items-center justify-between gap-2.5 text-sm"><span><b>Verificado</b><br /><span className="text-gris">Al aprobar</span></span><span className="text-gris">{p.insignias.some((i) => i.clave === "verificado") ? "Otorgada" : "Automática"}</span></div>
            <div className="flex items-center justify-between gap-2.5 text-sm"><span><b>Formalizado</b><br /><span className="text-gris">Requiere RUT verificado</span></span><Chip tono={tieneRut ? "verde" : "gris"}>{tieneRut ? "Otorgada" : "Sin RUT"}</Chip></div>
            <div className="flex items-center justify-between gap-2.5 text-sm"><span><b>Certificado en su oficio</b><br /><span className="text-gris">Matrícula o certificación</span></span><Chip tono={p.insignias.some((i) => i.clave === "certificado") ? "verde" : "gris"}>{p.insignias.some((i) => i.clave === "certificado") ? "Otorgada" : "Sin soporte"}</Chip></div>
            <div className="flex flex-col gap-2 rounded-[14px] bg-piedra p-3.5 text-sm">
              <b>Apto para menores (Ley 1918)</b>
              {aplicaMenores ? (
                <span className="text-tinta-2">Aplica: ver autorización firmada → consultar el registro de la Policía → registrar resultado y soporte → vence en 6 meses.</span>
              ) : (
                <span className="text-gris">No aplica: no eligió Clases ni Recreacionistas.</span>
              )}
            </div>
          </section>

          <section className={`${tarjeta} flex flex-col gap-2.5 p-[22px]`}>
            <h2 className="font-display text-xl font-bold">Historial</h2>
            <ol className="flex flex-col gap-2.5 text-sm">
              {p.historial.map((h, i) => (
                <li key={i} className="flex gap-2.5"><span className="mt-1.5 size-2 flex-none rounded-full bg-tinta" /><span>{ACCIONES[h.accion] ?? h.accion}{h.motivo && `: ${h.motivo}`} <span className="text-gris">· {fecha(h.creado)}</span></span></li>
              ))}
              <li className="flex gap-2.5"><span className="mt-1.5 size-2 flex-none rounded-full bg-[#9AA3A0]" /><span>Borrador creado <span className="text-gris">· {fecha(p.creado)}</span></span></li>
            </ol>
          </section>
        </div>
      </main>
    </>
  );
}
