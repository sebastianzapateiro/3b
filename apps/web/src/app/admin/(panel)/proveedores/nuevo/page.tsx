import { asc, desc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@las3b/db";
import Link from "next/link";
import { crearProveedorAsistido, reenviarInvitacion } from "@/app/admin/actions";
import { campoAdmin, Chip, Encabezado, tarjeta } from "@/components/admin/Ui";
import { serviciosSugeridos } from "@las3b/shared";
import { FormularioAltaAsistida } from "@/components/admin/FormularioAltaAsistida";
import { OfreceYDonde } from "@/components/admin/OfreceYDonde";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { SlugSugerido } from "@/components/admin/SlugSugerido";
import { esCorreoFicticio, estadoInvitaciones } from "@/lib/invitaciones";
import { parametro } from "@/lib/parametros";
import { FUENTES_ORIGEN } from "@/lib/seguimiento";

/** B1 · Alta asistida de un proveedor (CU-51). Mockup: docs/mockups/BO_NuevoProveedor.dc.html. */
const grupo = "flex flex-col gap-1.5";
const etiqueta = "text-sm font-semibold";
const radio = "size-[18px] accent-verde";
const chip = "flex h-[38px] cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-borde-campo px-3.5 text-sm has-[:checked]:border-verde has-[:checked]:bg-verde has-[:checked]:font-semibold has-[:checked]:text-white";

export const metadata = { title: "Nuevo proveedor" };

export default async function NuevoProveedor({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [cats, locs, recientes] = await Promise.all([
    db.select({ id: schema.categorias.id, nombre: schema.categorias.nombre, slug: schema.categorias.slug }).from(schema.categorias).where(isNotNull(schema.categorias.padreId)).orderBy(asc(schema.categorias.nombre)),
    db.select({ id: schema.localidades.id, nombre: schema.localidades.nombre, ciudad: schema.localidades.ciudad }).from(schema.localidades).where(eq(schema.localidades.activa, true)).orderBy(asc(schema.localidades.numero)),
    db
      .select({ id: schema.proveedores.id, usuarioId: schema.proveedores.usuarioId, nombre: schema.proveedores.nombrePublico, correo: schema.user.email })
      .from(schema.proveedores)
      .innerJoin(schema.user, eq(schema.user.id, schema.proveedores.usuarioId))
      .where(eq(schema.proveedores.estado, "borrador"))
      .orderBy(desc(schema.proveedores.createdAt))
      .limit(8),
  ]);
  const sugeridos = Object.fromEntries(cats.map((c) => [c.id, serviciosSugeridos(c.slug)]));
  const [invitaciones, horas] = await Promise.all([estadoInvitaciones(recientes.map((r) => r.usuarioId)), parametro("invitacion_vigencia_h")]);

  return (
    <>
      <Encabezado
        atras={{ href: "/admin/aprobaciones", texto: "Aprobaciones" }}
        titulo="Registrar proveedor"
        subtitulo="Alta asistida para quien pide ayuda en persona o por teléfono. Tú llenas los datos; el proveedor confirma su WhatsApp y acepta términos y autorizaciones desde su propio celular."
      />

      <FormularioAltaAsistida accion={crearProveedorAsistido} ok={sp.ok} errorInicial={sp.error} className="flex flex-wrap items-start gap-6 px-5 pb-6 pt-6 lg:px-8 aria-busy:[&_button]:pointer-events-none aria-busy:[&_button]:opacity-60">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5">
          <section className={`${tarjeta} flex flex-col gap-4 p-[22px]`}>
            <h2 className="font-display text-xl font-bold"><span className="text-verde">1.</span> Segmento</h2>
            <div className="flex flex-wrap gap-[18px]">
              <fieldset className={`${grupo} flex-[1_1_200px] text-[15px]`}>
                <legend className="mb-1.5 text-sm font-semibold">Trabaja como</legend>
                <label className="flex items-center gap-2"><input type="radio" name="tipo" value="independiente" defaultChecked className={radio} />Independiente</label>
                <label className="flex items-center gap-2"><input type="radio" name="tipo" value="empresa" className={radio} />Empresa</label>
              </fieldset>
              <fieldset className={`${grupo} flex-[1_1_200px] text-[15px]`}>
                <legend className="mb-1.5 text-sm font-semibold">¿Tiene RUT?</legend>
                <label className="flex items-center gap-2"><input type="radio" name="rut" value="si" className={radio} />Sí</label>
                <label className="flex items-center gap-2"><input type="radio" name="rut" value="no" defaultChecked className={radio} />Todavía no (plazo configurable)</label>
              </fieldset>
              <fieldset className={`${grupo} flex-[1_1_200px] text-[15px]`}>
                <legend className="mb-1.5 text-sm font-semibold">¿Emite factura?</legend>
                <label className="flex items-center gap-2"><input type="radio" name="factura" value="si" className={radio} />Sí</label>
                <label className="flex items-center gap-2"><input type="radio" name="factura" value="no" defaultChecked className={radio} />No</label>
              </fieldset>
            </div>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
            <h2 className="font-display text-xl font-bold"><span className="text-verde">2.</span> Identificación y contacto</h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className={grupo}><label htmlFor="nombreLegal" className={etiqueta}>Nombre completo o razón social <span className="font-normal text-gris">(opcional)</span></label><input id="nombreLegal" name="nombreLegal" placeholder="Si lo dejas vacío, se usa el nombre público" className={campoAdmin} /></div>
              <div className={grupo}><label htmlFor="nombrePublico" className={etiqueta}>Nombre público</label><input id="nombrePublico" name="nombrePublico" required placeholder="Ej: Jorge Ramírez Plomería" className={campoAdmin} /></div>
              <div className="flex gap-2.5">
                <div className={`${grupo} w-24 flex-none`}><label htmlFor="tipoDocumento" className={etiqueta}>Tipo</label><select id="tipoDocumento" name="tipoDocumento" className={campoAdmin}><option value="cc">CC</option><option value="ce">CE</option><option value="ppt">PPT</option><option value="nit">NIT</option></select></div>
                <div className={`${grupo} min-w-0 flex-1`}><label htmlFor="documento" className={etiqueta}>Número <span className="font-normal text-gris">(opcional)</span></label><input id="documento" name="documento" inputMode="numeric" placeholder="Sin puntos" className={campoAdmin} /></div>
              </div>
              <div className={grupo}><label htmlFor="fechaNacimiento" className={etiqueta}>Fecha de nacimiento <span className="font-normal text-gris">(opcional)</span></label><input id="fechaNacimiento" name="fechaNacimiento" type="date" className={campoAdmin} /></div>
              <div className={grupo}><label htmlFor="whatsapp" className={etiqueta}>WhatsApp del proveedor</label><CampoWhatsapp id="whatsapp" className={campoAdmin} /></div>
              <div className={grupo}><label htmlFor="correo" className={etiqueta}>Correo del proveedor <span className="font-normal text-gris">(opcional)</span></label><input id="correo" name="correo" type="email" placeholder="Si no tiene, déjalo vacío" className={campoAdmin} /></div>
              <div className={`${grupo} sm:col-span-2`}><label htmlFor="direccion" className={etiqueta}>Dirección de notificaciones <span className="font-normal text-gris">(opcional)</span></label><input id="direccion" name="direccion" placeholder="Dirección completa y localidad" className={campoAdmin} /></div>
            </div>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
            <h2 className="font-display text-xl font-bold"><span className="text-verde">3.</span> Qué ofrece y dónde</h2>
            <OfreceYDonde cats={cats} locs={locs} sugeridos={sugeridos} claseCampo={campoAdmin} />
            <div className="flex flex-wrap gap-3.5">
              <div className={`${grupo} flex-[1_1_140px]`}><label htmlFor="precio" className={etiqueta}>Precio desde</label><input id="precio" name="precio" inputMode="numeric" placeholder="$ valor" className={campoAdmin} /></div>
              <div className={`${grupo} flex-[1_1_120px]`}><label htmlFor="unidad" className={etiqueta}>Por</label><select id="unidad" name="unidad" className={campoAdmin}><option value="visita">Visita</option><option value="hora">Hora</option><option value="clase">Clase</option><option value="trabajo">Trabajo</option></select></div>
            </div>
            <div className={grupo}><label htmlFor="presentacion" className={etiqueta}>Presentación</label><textarea id="presentacion" name="presentacion" rows={5} maxLength={1000} placeholder="En sus palabras: experiencia, especialidad, horario (hasta 1000 caracteres)" className="rounded-xl border-[1.5px] border-borde-campo p-3 text-[15px] leading-[1.45]" /></div>
            <div className={grupo}>
              <label htmlFor="slug" className={etiqueta}>Dirección de su página</label>
              <SlugSugerido campo="slugAuto" />
            </div>
          </section>

          <section className={`${tarjeta} flex flex-col gap-3.5 p-[22px]`}>
            <h2 className="font-display text-xl font-bold"><span className="text-verde">4.</span> Documentos</h2>
            <p className="rounded-xl bg-piedra px-3.5 py-3 text-sm text-tinta-2">
              Al guardar te llevamos a la ficha del proveedor: ahí cargas las fotos de su documento (y RUT, matrícula o autorización si aplican), o dejas que las suba él desde su enlace de invitación.
            </p>
          </section>
        </div>

        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className="flex flex-col gap-3.5 rounded-[20px] border-2 border-tinta bg-white p-[22px]">
            <h2 className="font-display text-xl font-bold">Lo que hace el proveedor</h2>
            <ol className="flex flex-col gap-3 text-sm leading-[1.45]">
              <li className="flex gap-2.5"><span className="flex size-[26px] flex-none items-center justify-center rounded-full bg-verde font-bold text-white">1</span>Recibe el enlace en su correo, y por WhatsApp si se lo envías desde su ficha. Vence en {horas} horas.</li>
              <li className="flex gap-2.5"><span className="flex size-[26px] flex-none items-center justify-center rounded-full bg-ladrillo font-bold text-white">2</span>Crea su clave y revisa los datos que llenaste.</li>
              <li className="flex gap-2.5"><span className="flex size-[26px] flex-none items-center justify-center rounded-full bg-amarillo font-bold text-tinta">3</span>Sube lo que falte, acepta términos y autorización de datos, firma la Ley 1918 si aplica y envía su perfil a revisión.</li>
            </ol>
            <p className="rounded-xl bg-amarillo-suave px-3.5 py-3 text-sm leading-[1.45] text-amarillo-oscuro">El equipo no puede aceptar términos ni autorizaciones por el proveedor (Ley 1581). Hasta que lo haga, el perfil queda en borrador.</p>
            <label htmlFor="fuente" className="text-sm font-semibold">Fuente de origen</label>
            <select id="fuente" name="fuente" defaultValue="" className={campoAdmin}><option value="">Sin definir</option>{FUENTES_ORIGEN.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            <label htmlFor="origen" className="text-sm font-semibold">Cómo llegó</label>
            <select id="origen" name="origen" className={campoAdmin}><option>En persona</option><option>Por teléfono</option><option>Jornada de registro en barrio</option><option>Referido por otro proveedor</option></select>
            <button type="submit" name="accion" value="aprobar" className="h-[50px] rounded-xl bg-verde text-base font-bold text-white">Crear y publicar ahora</button>
            <button type="submit" name="accion" value="invitar" className="h-[50px] rounded-xl bg-tinta text-base font-bold text-white">Crear y enviar invitación</button>
            <button type="submit" name="accion" value="borrador" className="h-11 rounded-xl border-[1.5px] border-borde-campo bg-white text-sm font-semibold">Guardar borrador</button>
            <span className="text-[13px] leading-[1.45] text-gris">Queda en la auditoría como alta asistida por ti. Sin correo, la invitación se envía por WhatsApp desde su ficha. «Crear y publicar ahora» solo pide nombre, WhatsApp y oficio; lo demás lo completas después.</span>
          </section>

        </div>
      </FormularioAltaAsistida>

      {/* Fuera del formulario principal: «Reenviar» e «Invitar» son formularios propios y no pueden ir anidados. */}
      <div className="flex justify-end px-5 pb-10 lg:px-8">
        <div className="flex w-full min-w-0 flex-col lg:max-w-[440px]">
              <section className={`${tarjeta} flex flex-col gap-2.5 p-[22px]`}>
                <h2 className="font-display text-lg font-bold">Invitaciones</h2>
                {recientes.length === 0 ? (
                  <p className="text-sm text-gris">Aún no hay altas asistidas en borrador.</p>
                ) : (
                  <ul className="flex flex-col text-sm">
                    {recientes.map((r) => {
                      const inv = invitaciones.get(r.usuarioId);
                      const sinCorreo = esCorreoFicticio(r.correo);
                      return (
                        <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-borde-suave py-2.5 first:border-0">
                          <Link href={`/admin/proveedores/${r.id}`} className="font-semibold hover:underline">{r.nombre}</Link>
                          <span className="flex items-center gap-2">
                            {sinCorreo ? <Chip tono="gris">Sin correo</Chip>
                              : inv?.estado === "acepto" ? <Chip tono="verde">Aceptó · completa su perfil</Chip>
                              : inv?.estado === "esperando" ? <Chip tono="amarillo">Esperando</Chip>
                              : inv?.estado === "vencio" ? <Chip tono="rojo">Venció</Chip>
                              : <Chip tono="gris">Sin enviar</Chip>}
                            {!sinCorreo && (inv?.estado === "vencio" || inv?.estado === "sin_invitacion") && (
                              <form action={reenviarInvitacion}>
                                <input type="hidden" name="proveedorId" value={r.id} />
                                <input type="hidden" name="vuelta" value="nuevo" />
                                <button type="submit" className="font-semibold text-verde hover:text-verde-oscuro">{inv?.estado === "vencio" ? "Reenviar" : "Invitar"}</button>
                              </form>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
        </div>
      </div>
    </>
  );
}
