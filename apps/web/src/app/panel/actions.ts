"use server";

/** P8 · Acciones del panel del proveedor. Todas verifican que el recurso sea del proveedor con sesión. */
import { registrarEvento } from "@/lib/actividad";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@las3b/db";
import { headers } from "next/headers";
import { ipDeLaPeticion, registrarConsentimientos } from "@/lib/consentimientos";
import { avisarRegistroRecibido } from "@/lib/avisos-proveedor";
import { guardarContacto, guardarIdentidad, guardarNegocio, pendientesAlta, rutaSiguientePaso } from "@/lib/alta-proveedor";
import { datosParaConfirmar, exigirProveedorEditable } from "@/lib/panel";
import { guardarCompletitud } from "@/lib/completitud";
import { quitarFoto, quitarFotoPerfil } from "@/lib/fotos";
import { opcionesComoTrabaja, PRESENTACION_MAX, redesDesdeFormulario } from "@las3b/shared";
import { oficioDelServicio, oficiosDelProveedor } from "@/lib/precios";
import { marcarServicioPrestado } from "@/lib/servicios-prestados";
import { elegirOficioPrincipal } from "@/lib/oficio-principal";
import { auditar } from "@/lib/auditoria";

const { proveedores, serviciosProveedor, resenas, respuestasResena, proveedorLocalidades } = schema;

const volver = (ruta: string, params: Record<string, string>, ancla = ""): never => redirect(`${ruta}?${new URLSearchParams(params)}${ancla}`);
/** En el alta (borrador) los servicios se editan dentro de la página única /panel/alta; ya publicado, en /panel/servicios. */
const rutaServicios = (estado: string) => (estado === "borrador" ? "/panel/alta" : "/panel/servicios");
const anclaServicios = (estado: string) => (estado === "borrador" ? "#servicios" : "");
const pagina = (ruta: string) => {
  revalidatePath(ruta);
  revalidatePath("/panel", "layout"); // el menú lateral muestra el avance del perfil
};

/* Fotos de trabajos (la carga va por /api/v1/yo/fotos) */

export async function quitarFotoTrabajo(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const id = z.string().uuid().parse(formData.get("id"));
  await quitarFoto(proveedor.id, id);
  await registrarEvento(proveedor.id, "cambios", { campos: ["fotos de trabajos"] });
  pagina("/panel/fotos");
  revalidatePath(`/${proveedor.slug}`);
  return volver("/panel/fotos", { ok: "Foto quitada." });
}

/* Perfil */

const esquemaPerfil = z.object({
  presentacion: z.string().trim().max(PRESENTACION_MAX, `La presentación admite hasta ${PRESENTACION_MAX} caracteres.`).optional(),
  aniosExperiencia: z.coerce.number().int().min(0).max(80).optional().or(z.literal("").transform(() => undefined)),
});

export async function guardarPerfil(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const r = esquemaPerfil.safeParse(Object.fromEntries(formData));
  if (!r.success) return volver("/panel/perfil", { error: r.error.issues[0]?.message ?? "Revisa los datos." });

  const localidadIds = formData.getAll("localidad").map(Number).filter(Number.isInteger);
  if (localidadIds.length === 0) return volver("/panel/perfil", { error: "Elige al menos una localidad." });

  await db
    .update(proveedores)
    .set({
      presentacion: r.data.presentacion || null,
      aniosExperiencia: r.data.aniosExperiencia ?? null,
      ofreceGarantia: formData.has("ofreceGarantia"),
      atiendeUrgencias: formData.has("atiendeUrgencias"),
      disponible24h: formData.has("disponible24h"),
      // Si no marca ninguna de «Cómo trabajas», queda a convenir por defecto.
      visitaAConvenir: formData.has("visitaAConvenir") || !["ofreceGarantia", "atiendeUrgencias", "disponible24h"].some((c) => formData.has(c)),
      updatedAt: new Date(),
    })
    .where(eq(proveedores.id, proveedor.id));

  await db.delete(proveedorLocalidades).where(eq(proveedorLocalidades.proveedorId, proveedor.id));
  await db.insert(proveedorLocalidades).values(localidadIds.map((localidadId) => ({ proveedorId: proveedor.id, localidadId })));

  await guardarCompletitud(proveedor.id);
  await registrarEvento(proveedor.id, "cambios", { campos: ["presentación", "experiencia", "cómo trabaja", "zonas"] });
  revalidatePath("/panel", "layout");
  revalidatePath(`/${proveedor.slug}`);
  if (proveedor.estado === "borrador") redirect(await rutaSiguientePaso(proveedor.id, "Perfil guardado."));
  return volver("/panel/perfil", { ok: "Perfil guardado." });
}

/** Redes sociales y sitio web: se muestran en la página pública. Se aceptan como «@usuario» o enlace y se guardan como enlaces https limpios. */
export async function guardarRedes(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const { redes, error } = redesDesdeFormulario((n) => String(formData.get(n) ?? ""));
  if (error) return volver("/panel/perfil", { error });
  const hay = Object.keys(redes).length > 0;
  await db.update(proveedores).set({ redesSociales: hay ? redes : null, updatedAt: new Date() }).where(eq(proveedores.id, proveedor.id));
  await registrarEvento(proveedor.id, "cambios", { campos: ["redes sociales"] });
  revalidatePath("/panel", "layout");
  revalidatePath(`/${proveedor.slug}`);
  return volver("/panel/perfil", { ok: hay ? "Redes guardadas: ya se ven en tu página." : "Quitaste tus redes sociales." });
}

/** Oficio principal: manda en la URL principal de su página, el título y la vista previa al compartir. */
export async function cambiarOficioPrincipal(formData: FormData) {
  const { proveedor, usuario } = await exigirProveedorEditable();
  const r = await elegirOficioPrincipal(proveedor.id, Number(formData.get("oficio")));
  if ("error" in r) return volver("/panel/perfil", { error: r.error }, "#oficio-principal");
  await auditar({ actorId: usuario.id, rol: "proveedor", accion: "oficio_principal_cambiado", objetoTipo: "proveedor", objetoId: proveedor.id, metadatos: { oficio: r.nombre } });
  revalidatePath("/panel", "layout");
  revalidatePath(`/${proveedor.slug}`, "layout");
  return volver("/panel/perfil", { ok: `Listo: ${r.nombre} es ahora tu oficio principal.` }, "#oficio-principal");
}

/** Pausar muestra «no disponible» en el perfil; reactivar lo vuelve a publicar. Solo si ya fue aprobado. */
export async function cambiarPausa(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const pausar = formData.get("accion") === "pausar";
  if (pausar && proveedor.estado !== "aprobado") return volver("/panel", { error: "Solo puedes pausar un perfil aprobado." });
  if (!pausar && proveedor.estado !== "pausado") return volver("/panel", { error: "Tu perfil no está pausado." });

  await db.update(proveedores).set({ estado: pausar ? "pausado" : "aprobado", updatedAt: new Date() }).where(eq(proveedores.id, proveedor.id));
  await registrarEvento(proveedor.id, "estado", { detalle: pausar ? "Perfil en pausa" : "Perfil reactivado" });
  pagina("/panel");
  revalidatePath(`/${proveedor.slug}`);
  return volver("/panel", { ok: pausar ? "Tu perfil quedó en pausa: muestra «no disponible»." : "Tu perfil volvió a estar visible." });
}

/* Servicios y precios */

const esquemaServicio = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del servicio.").max(80),
  descripcion: z.string().trim().max(140).optional(),
  precio: z.string().optional(),
  unidad: z.enum(["visita", "hora", "clase", "metro2", "trayecto", "trabajo"]),
});

/** Los servicios de Aseo no guardan precio ni unidad de tiempo: el valor es «a convenir» (lib/precios.ts). */
async function datosServicio(formData: FormData, proveedorId: string, estado: string) {
  const r = esquemaServicio.safeParse({ unidad: "trabajo", ...Object.fromEntries(formData) });
  if (!r.success) return volver(rutaServicios(estado), { error: r.error.issues[0]?.message ?? "Revisa los datos." }, anclaServicios(estado));
  const { categoriaId, sinPrecio } = await oficioDelServicio(proveedorId, Number(formData.get("categoriaId")) || null);
  const precio = sinPrecio ? "" : r.data.precio?.replace(/\D/g, "");
  return { nombre: r.data.nombre, descripcion: r.data.descripcion || null, precioDesde: precio || null, unidad: sinPrecio ? ("trabajo" as const) : r.data.unidad, categoriaId };
}

export async function agregarServicio(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const d = await datosServicio(formData, proveedor.id, proveedor.estado);
  await db.insert(serviciosProveedor).values({ proveedorId: proveedor.id, ...d });
  await registrarEvento(proveedor.id, "cambios", { campos: ["servicios y precios"] });
  pagina("/panel/servicios");
  revalidatePath(`/${proveedor.slug}`);
  return volver(rutaServicios(proveedor.estado), { ok: "Servicio agregado." }, anclaServicios(proveedor.estado));
}

export async function actualizarServicio(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const id = z.coerce.number().int().parse(formData.get("id"));
  const d = await datosServicio(formData, proveedor.id, proveedor.estado);
  await db.update(serviciosProveedor).set(d).where(and(eq(serviciosProveedor.id, id), eq(serviciosProveedor.proveedorId, proveedor.id)));
  await registrarEvento(proveedor.id, "cambios", { campos: ["servicios y precios"] });
  pagina("/panel/servicios");
  revalidatePath(`/${proveedor.slug}`);
  return volver(rutaServicios(proveedor.estado), { ok: "Servicio actualizado." }, anclaServicios(proveedor.estado));
}

export async function quitarServicio(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const id = z.coerce.number().int().parse(formData.get("id"));
  await db.update(serviciosProveedor).set({ visible: false }).where(and(eq(serviciosProveedor.id, id), eq(serviciosProveedor.proveedorId, proveedor.id)));
  pagina("/panel/servicios");
  revalidatePath(`/${proveedor.slug}`);
  return volver(rutaServicios(proveedor.estado), { ok: "Servicio quitado." }, anclaServicios(proveedor.estado));
}

/* Reseñas (CU-45: una sola respuesta por reseña, no editable) */

export async function responderResena(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const id = z.string().uuid().parse(formData.get("id"));
  const texto = z.string().trim().min(2, "Escribe tu respuesta.").max(500, "La respuesta admite hasta 500 caracteres.").safeParse(formData.get("texto"));
  if (!texto.success) return volver("/panel/resenas", { error: texto.error.issues[0]?.message ?? "Revisa tu respuesta." });

  const [propia] = await db.select({ id: resenas.id }).from(resenas).where(and(eq(resenas.id, id), eq(resenas.proveedorId, proveedor.id))).limit(1);
  if (!propia) return volver("/panel/resenas", { error: "Esa reseña no es de tu perfil." });

  await db.insert(respuestasResena).values({ resenaId: id, texto: texto.data }).onConflictDoNothing();
  pagina("/panel/resenas");
  revalidatePath(`/${proveedor.slug}`);
  return volver("/panel/resenas", { ok: "Respuesta publicada." });
}

/* Servicio prestado (CU-38): pide al cliente que califique */

export async function marcarPrestado(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const contactoId = z.string().uuid().parse(formData.get("contactoId"));
  const r = await marcarServicioPrestado(proveedor.id, contactoId);
  if ("error" in r) return volver("/panel/contactos", { error: r.error });
  pagina("/panel/contactos");
  return volver("/panel/contactos", { ok: r.enviado === "correo" ? "Listo: le enviamos al cliente la invitación a calificar." : "Listo: el equipo de LasTresB le enviará al cliente la invitación a calificar por WhatsApp." });
}

/* Alta dentro del panel (CU-30): datos del negocio e identidad, solo en borrador */

export async function guardarContactoPanel(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const r = await guardarContacto(proveedor, formData);
  if ("error" in r) return volver("/panel/perfil", { error: r.error });
  revalidatePath("/panel", "layout");
  redirect(await rutaSiguientePaso(proveedor.id, "Datos de contacto guardados."));
}

export async function guardarNegocioPanel(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const antes = opcionesComoTrabaja((await oficiosDelProveedor(proveedor.id)).map((o) => o.slug));
  const r = await guardarNegocio(proveedor, formData);
  if ("error" in r) return volver("/panel/perfil", { error: r.error });
  revalidatePath("/panel", "layout");
  // Si cambió de oficio y tenía marcadas opciones de «Cómo trabajas» que ya no aplican, se le pregunta de una vez.
  const despues = opcionesComoTrabaja((await oficiosDelProveedor(proveedor.id)).map((o) => o.slug));
  const [m] = await db.select({ ofreceGarantia: proveedores.ofreceGarantia, atiendeUrgencias: proveedores.atiendeUrgencias, disponible24h: proveedores.disponible24h }).from(proveedores).where(eq(proveedores.id, proveedor.id)).limit(1);
  const sobran = (["ofreceGarantia", "atiendeUrgencias", "disponible24h"] as const).filter((c) => m?.[c] && antes.has(c) && !despues.has(c));
  if (sobran.length > 0) return volver("/panel/perfil", { ajustar: sobran.join(",") });
  redirect(await rutaSiguientePaso(proveedor.id, "Tus oficios y tu página quedaron guardados."));
}

/** Respuesta a «¿Quitamos las opciones que ya no aplican a tu oficio?». */
export async function ajustarComoTrabaja(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const quitar = formData.get("decision") === "quitar";
  if (quitar) {
    const op = opcionesComoTrabaja((await oficiosDelProveedor(proveedor.id)).map((o) => o.slug));
    await db.update(proveedores).set({
      ...(op.has("ofreceGarantia") ? {} : { ofreceGarantia: false }),
      ...(op.has("atiendeUrgencias") ? {} : { atiendeUrgencias: false }),
      ...(op.has("disponible24h") ? {} : { disponible24h: false }),
      updatedAt: new Date(),
    }).where(eq(proveedores.id, proveedor.id));
    revalidatePath("/panel", "layout");
  }
  redirect(await rutaSiguientePaso(proveedor.id, quitar ? "Ajustamos tus opciones de «Cómo trabajas»." : "Dejamos tus opciones como estaban."));
}

export async function guardarIdentidadPanel(formData: FormData) {
  const { proveedor } = await exigirProveedorEditable();
  const r = await guardarIdentidad(proveedor, formData);
  if ("error" in r) return volver("/panel/verificacion", { error: r.error });
  revalidatePath("/panel", "layout");
  redirect(await rutaSiguientePaso(proveedor.id, "Datos de identidad guardados."));
}

/* Envío a revisión: alta propia o asistida (CU-30 / CU-51, Ley 1581) */

export async function enviarARevision(formData: FormData) {
  const { proveedor, usuario } = await exigirProveedorEditable();
  if (proveedor.estado !== "borrador") return volver("/panel", { error: "Tu perfil ya fue enviado a revisión." });

  const pendientes = await pendientesAlta(proveedor.id);
  const falta = pendientes.tareas.find((t) => !t.ok && !t.opcional);
  if (falta) return volver("/panel/confirmar", { error: `Antes de enviar, completa: ${falta.titulo.toLowerCase()}.` });
  const { exigeLey1918, exigeAvisoSalud } = await datosParaConfirmar(proveedor.id);
  // Casillas no premarcadas (regla 5): las marca el proveedor, nunca el equipo.
  if (formData.get("aceptaTerminosProveedor") !== "on") return volver("/panel/confirmar", { error: "Debes aceptar los términos para proveedores." });
  if (formData.get("aceptaDatos") !== "on") return volver("/panel/confirmar", { error: "Debes autorizar el tratamiento de tus datos personales para verificar tu identidad." });
  if (formData.get("declaraNoPermitidos") !== "on") return volver("/panel/confirmar", { error: "Debes declarar que no ofrecerás transporte de personas, cuidado de personas, enfermería ni otros servicios de salud (salvo veterinaria y fisioterapia)." });
  if (exigeAvisoSalud && formData.get("aceptaAvisoSalud") !== "on") return volver("/panel/confirmar", { error: "Debes aceptar el aviso sobre servicios veterinarios o de salud." });
  if (exigeLey1918 && formData.get("autorizaLey1918") !== "on") return volver("/panel/confirmar", { error: "Tu categoría trabaja con menores: debes autorizar la consulta de antecedentes (Ley 1918)." });

  const h = await headers();
  await registrarConsentimientos(
    usuario.id,
    ["terminos_proveedores", "tratamiento_datos", "declaracion_servicios_no_permitidos", ...(exigeLey1918 ? (["autorizacion_ley_1918"] as const) : [])],
    { ip: ipDeLaPeticion(h), userAgent: h.get("user-agent") },
  );
  await db.update(proveedores).set({ estado: "pendiente", updatedAt: new Date() }).where(eq(proveedores.id, proveedor.id));
  await registrarEvento(proveedor.id, "registro_completado", { campos: ["aceptó términos y autorizaciones"], clave: `completado:${proveedor.id}` });
  await registrarEvento(proveedor.id, "estado", { detalle: "Borrador → publicado para revisión" });
  await avisarRegistroRecibido(proveedor.id);
  revalidatePath("/panel", "layout");
  revalidatePath("/admin", "layout");
  return volver("/panel", { ok: "Listo: enviaste tu perfil a revisión. Te avisamos cuando quede publicado." });
}

/** Quita la foto de perfil (opcional). */
export async function quitarFotoPerfilAccion() {
  const { proveedor } = await exigirProveedorEditable();
  await quitarFotoPerfil(proveedor.id);
  revalidatePath("/panel", "layout");
  revalidatePath(`/${proveedor.slug}`);
  return volver("/panel/perfil", { ok: "Quitamos tu foto de perfil." });
}
