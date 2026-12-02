import { notFound } from "next/navigation";
import Link from "next/link";
import { rutaPublicaDe } from "@/lib/ruta-proveedor";
import {
  cambiarOficioPrincipalEquipo,
  editarPerfilComoEquipo,
  editarTodoComoAdmin,
  reenviarInvitacion,
} from "@/app/admin/actions";
import { CargaDocumentosEquipo } from "@/components/admin/CargaDocumentosEquipo";
import { Aviso, Chip, Encabezado, Iniciales, tarjeta, campoAdmin } from "@/components/admin/Ui";
import { etiquetaSegmento, listarLocalidades, listarOficios, obtenerRevision } from "@/lib/admin";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { REDES, serviciosSugeridos } from "@las3b/shared";
import { SelectorLocalidades } from "@/components/admin/SelectorLocalidades";
import { exigirBackoffice } from "@/lib/verificacion";
import { CATEGORIA_SIN_PRECIO } from "@/lib/precios";
import { documentosExigidos, estadoDocumentos } from "@/lib/documentos";
import { enlaceVigente, esCorreoFicticio, estadoInvitaciones, invitacionPorWhatsApp } from "@/lib/invitaciones";
import { fotosDelProveedor } from "@/lib/fotos";
import { parametro } from "@/lib/parametros";
import { urlPublica } from "@/lib/almacenamiento";
import { VistaUnificadaProveedor, type DatosVistaUnificadaAdmin } from "@/components/admin/VistaUnificadaProveedor";
import { BarraAdminProveedor, type DocAdmin, type RequisitoAdmin } from "@/components/admin/BarraAdminProveedor";

const ESTADO_PERFIL = { borrador: "Perfil en borrador", completo: "Perfil completo", publicado: "Publicado" } as const;
const DECLARACIONES = [
  ["emiteFactura", "Emite factura"],
  ["ofreceGarantia", "Ofrece garantía"],
  ["atiendeUrgencias", "Atiende urgencias el mismo día"],
  ["disponible24h", "Atiende 24 horas, incluidos fines de semana y festivos"],
  ["visitaAConvenir", "Visita a convenir con el cliente"],
] as const;

/** B1, B2 · Revisión + edición de proveedor en vista visual unificada. Mockup: docs/mockups/BO_Revision.dc.html. */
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

const fecha = (d: Date) => new Date(d).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

export const metadata = { title: "Proveedor" };

export default async function Revision({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, todasLocalidades, todosOficios, { roles }, maxMbFoto, maximoFotos] = await Promise.all([
    obtenerRevision(id),
    listarLocalidades(),
    listarOficios(),
    exigirBackoffice(),
    parametro("foto_max_mb"),
    parametro("fotos_max"),
  ]);
  const esAdmin = roles.includes("admin");
  if (!p) notFound();
  const fotos = await fotosDelProveedor(p.id);

  const estado = ESTADO[p.estado] ?? { texto: p.estado, tono: "gris" as const };
  const exigidos = documentosExigidos(p.segmento, p.categorias).filter((e) => e.exigido);
  const aplicaMenores = p.categorias.some((c) => c.menores);
  const tieneRut = p.insignias.some((i) => i.clave === "formalizado");
  const puedeDecidir = p.estado === "pendiente" || p.estado === "en_revision" || p.estado === "borrador";
  const borrador = p.estado === "borrador";
  const [docs, invitaciones, enlace, rutaPublica] = await Promise.all([
    estadoDocumentos(p.id),
    borrador ? estadoInvitaciones([p.usuarioId]) : null,
    borrador ? enlaceVigente(p.usuarioId, "/panel/confirmar") : null,
    rutaPublicaDe(p.id, p.slug),
  ]);
  const invitacion = invitaciones?.get(p.usuarioId);
  const sinCorreo = !p.correo || esCorreoFicticio(p.correo);

  const sugeridos = Object.fromEntries(p.categorias.map((o) => [o.id, serviciosSugeridos(o.slug)]));
  const localidades = todasLocalidades.map((l) => ({ id: l.id, nombre: l.nombre, ciudad: l.ciudad ?? "bogota" }));
  const oficiosServicio = p.categorias.map((c) => ({ id: c.id, nombre: c.nombre, slug: c.slug, sinPrecio: c.slug === CATEGORIA_SIN_PRECIO, principal: c.principal }));

  const datosVista: DatosVistaUnificadaAdmin = {
    proveedorId: p.id,
    nombre: p.nombre,
    nombreLegal: p.nombreLegal,
    slug: p.slug,
    whatsapp: p.whatsapp,
    correo: p.correo && !p.correo.endsWith(".invalid") ? p.correo : "",
    presentacion: p.presentacion ?? null,
    aniosExperiencia: p.aniosExperiencia ?? null,
    fotoPerfil: p.fotoPerfil ? urlPublica(p.fotoPerfil) : null,
    segmento: p.segmento ?? null,
    emiteFactura: p.declaraciones.emiteFactura,
    ofreceGarantia: p.declaraciones.ofreceGarantia,
    atiendeUrgencias: p.declaraciones.atiendeUrgencias,
    disponible24h: p.declaraciones.disponible24h,
    visitaAConvenir: p.declaraciones.visitaAConvenir,
    redes: p.redes,
    slugsOficios: p.categorias.map((c) => c.slug),
    tipoDocumento: p.tipoDocumento ?? null,
    tieneDocumento: p.tieneDocumento,
    fechaNacimiento: p.fechaNacimientoIso || null,
    direccionNotificaciones: p.direccion ?? null,
    numeroMatricula: p.numeroMatricula ?? null,
    oficios: oficiosServicio,
    oficiosDisponibles: todosOficios.map((o) => ({ id: o.id, nombre: o.nombre, slug: o.slug })),
    servicios: p.servicios.map((s) => ({
      id: s.id,
      nombre: s.nombre,
      descripcion: s.descripcion ?? null,
      precioDesde: s.precioDesde != null ? String(s.precioDesde) : null,
      unidad: s.unidad,
      categoriaId: s.categoriaId ?? null,
    })),
    sugeridos,
    fotos: fotos.map((f) => ({ id: f.id, url: f.url, descripcion: f.descripcion ?? null })),
    maxMbFoto,
    maxFotos: maximoFotos,
    localidades,
    localidadesElegidas: p.localidadIds,
    porcentaje: p.completitud,
    faltantes: p.faltanPerfil,
    urlPublica: `/${p.slug}`,
  };

  const documentosAdmin: DocAdmin[] = p.documentos.map((d) => ({ id: d.id, tipo: d.tipo, mime: d.mime, bytes: d.bytes }));
  const exigidosAdmin: RequisitoAdmin[] = exigidos.map((e) => ({ tipo: e.tipo, nombre: e.nombre, exigido: e.exigido }));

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
      >
        <Link href={`/admin/proveedores/${p.id}`} className="sr-only">Perfil</Link>
      </Encabezado>

      <main className="flex flex-col gap-6 px-5 pb-10 pt-6 lg:px-8">
        <Aviso ok={sp.ok} error={sp.error} />

        {/* 2 · Barra de control administrativo y verificación (solo /admin) */}
        <BarraAdminProveedor
          proveedorId={p.id}
          estado={p.estado}
          emailVerificado={p.correoVerificado}
          nombreLegal={p.nombreLegal}
          urlPublica={`/${p.slug}`}
          puedeDecidir={puedeDecidir}
          esAdmin={esAdmin}
          segmento={p.segmento ?? null}
          tipoDocumento={p.tipoDocumento ?? null}
          tieneDocumento={p.tieneDocumento}
          documentoMascara={p.documentoMascara}
          fechaNacimiento={p.fechaNacimiento ?? null}
          mayorDeEdad={p.mayorDeEdad}
          rutFechaLimite={p.rutFechaLimite ?? null}
          numeroMatricula={p.numeroMatricula ?? null}
          direccion={p.direccion ?? null}
          documentos={documentosAdmin}
          exigidos={exigidosAdmin}
          documentosParaCargar={docs.lista}
          notasInternas={p.notasInternas ?? null}
          fuenteOrigen={p.fuenteOrigen ?? null}
          primerContacto={p.primerContacto ?? null}
          ultimoContacto={p.ultimoContacto ?? null}
          proximaAccion={p.proximaAccion ?? null}
          historial={p.historial}
          creado={p.creado}
          completitud={p.completitud}
        />

        {/* Invitación al proveedor (borrador) */}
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

        {/* 1 · Vista visual unificada del perfil con edición por sección en cajón (solo admin puede editar) */}
        <VistaUnificadaProveedor datos={datosVista} />

        {/* Datos del alta (resumen privado para el equipo) */}
        <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
          <h2 className="font-display text-xl font-bold">Datos del alta <span className="text-sm font-normal text-gris">· privados, nunca en público</span></h2>
          <dl className="grid gap-x-4 gap-y-2.5 text-[15px] sm:grid-cols-[200px_minmax(0,1fr)]">
            <dt className="text-gris">Nombre público</dt><dd>{p.nombre}</dd>
            <dt className="text-gris">Nombre completo o razón social</dt><dd>{p.nombreLegal || "—"}</dd>
            <dt className="text-gris">Documento</dt><dd>{p.tipoDocumento?.toUpperCase() ?? "—"} {p.documentoMascara} <span className="text-[13px] text-gris">· la lectura completa se audita</span></dd>
            <dt className="text-gris">Fecha de nacimiento</dt>
            <dd>{p.fechaNacimiento ?? "—"}{p.mayorDeEdad !== null && <> · <b className={p.mayorDeEdad ? "text-verde-oscuro" : "text-ladrillo-oscuro"}>{p.mayorDeEdad ? "mayor de edad" : "menor de edad"}</b></>}</dd>
            <dt className="text-gris">Dirección de notificaciones</dt><dd>{p.direccion ?? "—"}</dd>
            <dt className="text-gris">N.º de matrícula</dt><dd>{p.numeroMatricula ?? "—"}</dd>
            <dt className="text-gris">WhatsApp</dt><dd>{p.whatsappMascara}</dd>
            <dt className="text-gris">Correo</dt>
            <dd>{p.correo && !p.correo.endsWith(".invalid") ? p.correo : "Sin correo"} {p.correoVerificado && <span className="font-semibold text-verde-oscuro">· verificado</span>}</dd>
            <dt className="text-gris">Respuestas del segmento</dt>
            <dd>{etiquetaSegmento(p.segmento)} · {p.declaraciones.emiteFactura ? "emite factura" : "no emite factura"}{p.rutFechaLimite && ` · plazo de RUT hasta ${p.rutFechaLimite}`}</dd>
          </dl>
        </section>

        {/* Edición completa (formulario único) — reutiliza `editarTodoComoAdmin`. */}
        {esAdmin && (
          <details className={`${tarjeta} p-[22px]`}>
            <summary className="cursor-pointer font-display text-xl font-bold">Edición completa (formulario único)</summary>
            <p className="-mt-1 mb-3 text-sm text-gris">Solo administradores. Sirve en cualquier estado del perfil. Al proveedor le llega un aviso con <b>qué</b> cambió (no los valores) y todo queda en la auditoría.</p>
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
              <SelectorLocalidades locs={localidades} inicial={p.localidadIds} />
              <fieldset className="flex flex-col gap-1"><legend className="mb-1 text-sm font-semibold">Lo que declara</legend>
                {DECLARACIONES.map(([k, t]) => <label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={p.declaraciones[k]} className="size-[18px] accent-verde" />{t}</label>)}
              </fieldset>
              <label className="flex min-h-11 items-center gap-2.5 rounded-xl bg-piedra px-3.5 text-sm font-semibold"><input type="checkbox" name="avisar" defaultChecked className="size-[18px] accent-verde" />Avisar al proveedor por correo qué cambió</label>
              <button type="submit" className="h-12 self-start rounded-xl bg-tinta px-6 text-[15px] font-semibold text-white">Guardar todos los cambios</button>
            </form>
          </details>
        )}

        {/* Edición de perfil limitada (verificador/moderador) — reutiliza `editarPerfilComoEquipo`. */}
        {!esAdmin && (
          <details className={`${tarjeta} p-[22px]`}>
            <summary className="cursor-pointer font-display text-xl font-bold">Editar perfil a nombre del proveedor</summary>
            <p className="mb-3 mt-2 text-[13px] leading-[1.45] text-gris">Queda en la auditoría con tu nombre. No incluye datos sensibles (documento, RUT, nacimiento, dirección) ni los oficios.</p>
            <form action={editarPerfilComoEquipo} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="proveedorId" value={p.id} />
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Nombre público<input name="nombrePublico" required defaultValue={p.nombre} className={campoAdmin} /></label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">WhatsApp<CampoWhatsapp name="whatsapp" defaultValue={p.whatsapp} className={campoAdmin} /></label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Presentación <span className="font-normal text-gris">(hasta 1000 caracteres)</span><textarea name="presentacion" rows={5} maxLength={1000} defaultValue={p.presentacion ?? ""} className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">Años de experiencia<input name="aniosExperiencia" type="number" min={0} max={80} defaultValue={p.aniosExperiencia ?? ""} className={campoAdmin} /></label>
              <SelectorLocalidades locs={localidades} inicial={p.localidadIds} />
              <fieldset className="flex flex-col gap-1"><legend className="mb-1 text-sm font-semibold">Lo que declara</legend>
                {DECLARACIONES.map(([k, t]) => <label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={p.declaraciones[k]} className="size-[18px] accent-verde" />{t}</label>)}
              </fieldset>
              <button type="submit" className="h-11 self-start rounded-xl bg-tinta px-5 text-sm font-semibold text-white">Guardar perfil</button>
            </form>
          </details>
        )}

        {/* Insignias + oficio principal + lista de verificación + así se verá */}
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

        <section className={`${tarjeta} flex flex-col gap-2.5 p-[22px]`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold">Así se verá su página</h2>
            <span className="font-mono text-[13px] text-verde-oscuro">lastresb.com.co{rutaPublica}</span>
          </div>
          <p className="text-[15px] leading-[1.55] text-tinta-2">{p.presentacion || "Sin presentación."}</p>
          <span className="text-sm text-gris">{p.totalServicios} servicios</span>
          <p className="text-sm"><Chip tono={p.estadoPerfil === "publicado" ? "verde" : p.estadoPerfil === "completo" ? "amarillo" : "gris"}>{ESTADO_PERFIL[p.estadoPerfil]}</Chip> {p.completitud} % completo</p>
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

        {/* Documentos privados y fotos de trabajos a nombre del proveedor */}
        {esAdmin && (
          <section className={`${tarjeta} flex flex-col gap-3 p-[22px]`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Fotos de trabajos</h2>
              <span className="text-sm text-gris">{fotos.length} de {maximoFotos}</span>
            </div>
            <p className="-mt-1 text-sm text-gris">También editable en «Fotos de trabajos» arriba. Reutiliza la API administrativa; súbelas solo con la autorización del proveedor.</p>
            <details className="rounded-2xl bg-piedra px-4 py-3">
              <summary className="text-sm font-semibold">Cargar documentos privados a nombre del proveedor</summary>
              <p className="mb-3 mt-2 text-[13px] leading-[1.45] text-gris">Bucket privado; cada carga se registra en la auditoría con tu nombre.</p>
              <CargaDocumentosEquipo proveedorId={p.id} documentos={docs.lista} />
            </details>
          </section>
        )}
      </main>
    </>
  );
}
