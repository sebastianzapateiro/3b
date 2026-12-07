import Link from "next/link";
import { headers } from "next/headers";
import { Aviso } from "@/components/cuenta";
import { AnilloAvance } from "@/components/panel/Avance";
import { pendientesAlta, type AltaProveedor, negocioEditable } from "@/lib/alta-proveedor";
import { exigirProveedor, perfilEditable, resumenPanel, serviciosDelProveedor } from "@/lib/panel";
import { cambiarPausa } from "./actions";
import { auth } from "@/lib/auth";
import { CompartirPagina } from "@/components/panel/CompartirPagina";
import { ReenviarVerificacion } from "@/components/panel/ReenviarVerificacion";
import { VistaInternaPerfil, type DatosVistaInterna } from "@/components/panel/VistaInternaPerfil";
import { rutaPublicaDe } from "@/lib/ruta-proveedor";
import { SITIO_URL } from "@/lib/seo";
import { urlPublica } from "@/lib/almacenamiento";
import { db, schema } from "@las3b/db";
import { eq } from "drizzle-orm";
import { estadoDocumentos, pideNumeroMatricula } from "@/lib/documentos";
import { fotosDelProveedor } from "@/lib/fotos";
import { parametro } from "@/lib/parametros";
import { oficiosDelProveedor } from "@/lib/precios";
import { serviciosSugeridos } from "@las3b/shared";
import { redesDesdeBase } from "@las3b/shared";

const tarjeta = "rounded-[20px] border border-[#EAE3D5] bg-white";
const numero = "font-display text-[38px] leading-none tabular-nums";

export const metadata = { title: "Resumen" };

export default async function Resumen({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; bienvenida?: string }> }) {
  const { proveedor: p } = await exigirProveedor();
  const sp = await searchParams;
  const borrador = p.estado === "borrador";
  const sesion = await auth.api.getSession({ headers: await headers() });
  const emailNoVerificado = sesion?.user?.emailVerified === false;
  const visible = p.estado === "aprobado" || p.estado === "en_revision";
  const urlPublicaProveedor = `${SITIO_URL}${await rutaPublicaDe(p.id, p.slug)}`;

  const [r, alta] = await Promise.all([resumenPanel(p.id), pendientesAlta(p.id)]);

  let datosVista: DatosVistaInterna | null = null;
  if (borrador) {
    const [e, n, oficios, servicios, docs, fotos, pideMatricula, maxMbFoto, maximoFotos, privado] = await Promise.all([
      perfilEditable(p.id),
      negocioEditable(p.id),
      oficiosDelProveedor(p.id),
      serviciosDelProveedor(p.id),
      estadoDocumentos(p.id),
      fotosDelProveedor(p.id),
      pideNumeroMatricula(p.id),
      parametro("foto_max_mb"),
      parametro("fotos_max"),
      db.select({ documentoCifrado: schema.proveedores.documentoCifrado, fechaNacimiento: schema.proveedores.fechaNacimiento, direccionNotificaciones: schema.proveedores.direccionNotificaciones, numeroMatricula: schema.proveedores.numeroMatricula }).from(schema.proveedores).where(eq(schema.proveedores.id, p.id)).limit(1).then((r) => r[0]),
    ]);
    const sugeridos = Object.fromEntries(oficios.map((o) => [o.id, serviciosSugeridos(o.slug)]));
    datosVista = {
      proveedor: {
        nombre: p.nombre, slug: p.slug, whatsapp: p.whatsapp, correo: sesion?.user.email ?? "", presentacion: p.presentacion ?? null,
        aniosExperiencia: p.aniosExperiencia ?? null, fotoPerfil: p.fotoPerfil ? urlPublica(p.fotoPerfil) : null, segmento: p.segmento ?? null,
        ofreceGarantia: Boolean(p.ofreceGarantia), atiendeUrgencias: p.atiendeUrgencias, disponible24h: p.disponible24h, visitaAConvenir: p.visitaAConvenir,
        tipoDocumento: p.tipoDocumento ?? null, tieneDocumento: Boolean(privado?.documentoCifrado), fechaNacimiento: privado?.fechaNacimiento ?? null,
        direccionNotificaciones: privado?.direccionNotificaciones ?? null, numeroMatricula: privado?.numeroMatricula ?? null,
        redes: redesDesdeBase(p.redesSociales), slugsOficios: e.slugsOficios,
      },
      oficios: oficios.map((o) => ({ id: o.id, nombre: o.nombre, slug: o.slug, sinPrecio: o.sinPrecio })),
      oficiosElegidos: [...n.elegidos].map(Number),
      oficiosDisponibles: n.oficios.map((o) => ({ id: o.id, nombre: o.nombre, slug: o.slug })),
      servicios: servicios.map((s) => ({ id: s.id, nombre: s.nombre, descripcion: s.descripcion ?? null, precioDesde: s.precioDesde ? String(s.precioDesde) : null, unidad: s.unidad as "visita" | "hora" | "clase" | "metro2" | "trayecto" | "trabajo", categoriaId: s.categoriaId ?? null })),
      sugeridos,
      fotos: fotos.map((f) => ({ id: f.id, url: f.url, descripcion: f.descripcion ?? null })),
      maxMbFoto, maxFotos: maximoFotos,
      localidades: e.localidades.map((l) => ({ id: l.id, nombre: l.nombre, ciudad: l.ciudad ?? "bogota" })),
      localidadesElegidas: e.localidadesElegidas,
      docs: docs.lista,
      pideMatricula, listo: alta.listo, porcentaje: alta.porcentaje,
      faltantes: alta.tareas.filter((t) => !t.ok && !t.opcional).map((t) => t.titulo),
      urlPublica: urlPublicaProveedor,
    };
  }

  return (
    <div className="flex flex-col gap-5">
      {emailNoVerificado && (
        <div role="status" className="rounded-[18px] border border-amarillo/40 bg-amarillo-suave px-4 py-4 text-[15px] leading-normal text-tinta">
          {borrador && <p className="mb-1"><b>Tu perfil ya fue creado en borrador.</b> Así es como se verá para tus clientes mientras lo completas.</p>}
          <p className="text-tinta-2">Te enviamos un enlace a <b>{sesion?.user.email}</b> para verificar tu correo. Verificar tu correo y completar tu perfil mejora tu confianza y posicionamiento en LasTresB. Puedes seguir editando tu perfil sin esperar.</p>
          <div className="mt-3"><ReenviarVerificacion correo={sesion?.user.email ?? ""} /></div>
        </div>
      )}
      {sp.ok && <Aviso tono="exito">{sp.ok}</Aviso>}
      {sp.error && <Aviso tono="error">{sp.error}</Aviso>}

      {p.estado === "rechazado" && p.motivoRechazo && (
        <div className="rounded-[18px] bg-ladrillo-suave p-4 text-[15px] leading-normal text-ladrillo-oscuro"><b>Qué debes corregir:</b> {p.motivoRechazo}</div>
      )}
      {p.estado === "pendiente" && (
        <div className="rounded-[18px] bg-amarillo-suave p-4 text-[15px] leading-normal text-amarillo-oscuro">Tu perfil está en revisión. Te avisamos cuando quede publicado.</div>
      )}
      {p.rutFechaLimite && p.segmento === "independiente_sin_rut" && (
        <div className="rounded-[18px] bg-amarillo-suave p-4 text-[15px] leading-normal text-amarillo-oscuro">Tienes hasta el <b>{p.rutFechaLimite}</b> para cargar tu RUT. Si no, el perfil se pausa. <Link href="/panel/verificacion" className="font-semibold underline">Ir a verificación</Link></div>
      )}

      {borrador && datosVista ? (
        <VistaInternaPerfil datos={datosVista} />
      ) : !borrador ? (
        <>
          <section aria-label="Cifras" className="flex flex-wrap gap-3.5">
            <div className={`${tarjeta} flex flex-[1_1_200px] flex-col gap-1.5 p-[18px]`}><span className="text-sm font-semibold text-gris">Te escribieron (30 días)</span><b className={`${numero} text-verde`}>{r.contactos30}</b><span className="text-[13px] text-gris">{r.contactos7} en los últimos 7 días</span></div>
            <div className={`${tarjeta} flex flex-[1_1_200px] flex-col gap-1.5 p-[18px]`}><span className="text-sm font-semibold text-gris">Tu calificación</span><b className={numero}>{p.totalResenas > 0 ? p.promedio.toFixed(1).replace(".", ",") : "—"}</b><span className="text-[13px] text-gris">{p.totalResenas} reseñas</span></div>
            <Link href="/panel/resenas" className={`${tarjeta} flex flex-[1_1_200px] flex-col gap-1.5 p-[18px]`}><span className="text-sm font-semibold text-gris">Reseñas sin responder</span><b className={numero}>{r.resenasSinResponder}</b><span className="text-[13px] font-semibold text-verde">Responder</span></Link>
            <div className={`${tarjeta} flex flex-[1_1_200px] items-center gap-3.5 p-[18px]`}>
              <AnilloAvance porcentaje={alta.porcentaje} tamano={64} />
              <span className="flex flex-col gap-0.5"><span className="text-sm font-semibold text-gris">Tu perfil</span>{alta.siguiente ? <Link href={alta.siguiente.href} className="text-[13px] font-semibold text-verde">Completar: {alta.siguiente.titulo.toLowerCase()}</Link> : <span className="text-[13px] text-gris">Completo</span>}</span>
            </div>
          </section>

          {visible && (
            <section className={`${tarjeta} p-5 sm:p-6`}>
              <CompartirPagina url={urlPublicaProveedor} nombre={p.nombre} />
            </section>
          )}

          <section className={`${tarjeta} flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6`}>
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-xl font-bold">Tu página pública</h2>
              <span className="text-sm text-gris">{visible ? "Así te ven tus clientes." : "Se publica cuando el equipo apruebe tu perfil."}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {visible && <Link href={`/${p.slug}`} className="flex h-11 items-center rounded-xl bg-tinta px-4 text-sm font-semibold text-white">Ver mi página</Link>}
              {(p.estado === "aprobado" || p.estado === "pausado") && (
                <form action={cambiarPausa}>
                  <input type="hidden" name="accion" value={p.estado === "aprobado" ? "pausar" : "reactivar"} />
                  <button type="submit" className="h-11 rounded-xl border-2 border-tinta px-4 text-sm font-semibold text-tinta">{p.estado === "aprobado" ? "Pausar mi perfil" : "Reactivar mi perfil"}</button>
                </form>
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}