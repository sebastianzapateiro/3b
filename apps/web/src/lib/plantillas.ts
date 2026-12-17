/**
 * Plantillas de los mensajes de registro y de cuenta (correo y WhatsApp), todas en un solo lugar.
 * Son funciones puras —sin base de datos ni envío— para poder probarlas y revisarlas juntas.
 * Cada correo sale en texto plano y en HTML minimalista (sin fotos): `armar` produce ambos a partir del mismo contenido.
 * Quien las usa: lib/auth.ts, lib/claves.ts, lib/invitaciones.ts, lib/avisos-proveedor.ts, lib/servicios-prestados.ts, reclamos y cumplimiento.
 * El catálogo que ve el equipo en /admin/correos (lib/correos-catalogo.ts) sale de aquí: al crear una plantilla, agrégala allí.
 */
import { mensajeCalificacion } from "@/lib/calificacion";
import { SITIO_URL } from "@/lib/seo";

export type Mensaje = { asunto: string; texto: string; html: string };

const sitio = SITIO_URL.replace(/\/$/, "");
const saludo = (nombre?: string | null) => (nombre?.trim() ? `Hola, ${nombre.trim()}.` : "Hola.");

/** Colores de la marca (los mismos del logo). */
const C = { tinta: "#1B2623", gris: "#5B6663", borde: "#E8E2D6", fondo: "#F6F3EE", ladrillo: "#C2452D", verde: "#0F6B5C", amarillo: "#F5B700" };

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Escapa el texto y convierte los enlaces sueltos en <a>. */
const conEnlaces = (t: string) => esc(t).replace(/(https?:\/\/[^\s<]+)/g, `<a href="$1" style="color:${C.verde};word-break:break-all">$1</a>`);

type Bloque = string | { lista: string[] };

/**
 * Arma el correo. `cuerpo`: párrafos y listas. `boton`: llamada a la acción principal; en el texto plano queda como «Texto: url».
 */
function armar(d: { asunto: string; nombre?: string | null; titulo: string; cuerpo: Bloque[]; boton?: { texto: string; url: string }; pie?: string; /** Bloque propio antes del botón (HTML ya escapado + su versión en texto). */ extra?: { html: string; texto: string }; /** Enlaces secundarios bajo el botón. */ enlaces?: { texto: string; url: string }[] }): Mensaje {
  const hola = saludo(d.nombre);
  const texto = [
    hola,
    ...d.cuerpo.map((b) => (typeof b === "string" ? b : b.lista.map((x) => `- ${x}`).join("\n"))),
    ...(d.extra ? [d.extra.texto] : []),
    ...(d.boton ? [`${d.boton.texto}: ${d.boton.url}`] : []),
    ...(d.enlaces ?? []).map((e) => `${e.texto}: ${e.url}`),
    ...(d.pie ? [d.pie] : []),
    "El equipo de LasTresB\nlastresb.com.co",
  ].join("\n\n");

  const p = (t: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:${C.tinta}">${conEnlaces(t)}</p>`;
  const cuerpoHtml = d.cuerpo
    .map((b) =>
      typeof b === "string"
        ? p(b)
        : `<ul style="margin:0 0 16px;padding-left:20px;font-size:16px;line-height:1.55;color:${C.tinta}">${b.lista.map((x) => `<li style="margin:0 0 6px">${conEnlaces(x)}</li>`).join("")}</ul>`,
    )
    .join("");
  const botonHtml = d.boton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="background:${C.tinta};border-radius:12px"><a href="${esc(d.boton.url)}" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:700;color:#FFFFFF;text-decoration:none">${esc(d.boton.texto)}</a></td></tr></table>`
    : "";
  const enlacesHtml = d.enlaces?.length
    ? `<p style="margin:0 0 20px;font-size:15px;line-height:2">${d.enlaces.map((e) => `<a href="${esc(e.url)}" style="color:${C.verde};font-weight:700">${esc(e.texto)}</a>`).join(" &nbsp;&middot;&nbsp; ")}</p>`
    : "";
  const pieHtml = d.pie ? `<p style="margin:0;font-size:13px;line-height:1.5;color:${C.gris}">${conEnlaces(d.pie)}</p>` : "";

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.asunto)}</title></head>
<body style="margin:0;padding:0;background:${C.fondo};font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fondo}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 20px;font-size:26px;font-weight:800;letter-spacing:-0.5px;color:${C.tinta}">LasTres<span style="color:${C.ladrillo}">B</span><span style="font-size:12px;letter-spacing:2px;padding-left:6px;vertical-align:6px"><span style="color:${C.verde}">&#9679;</span><span style="color:${C.ladrillo}">&#9679;</span><span style="color:${C.amarillo}">&#9679;</span></span></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid ${C.borde};border-radius:20px;padding:32px 28px">
<h1 style="margin:0 0 18px;font-size:24px;line-height:1.2;letter-spacing:-0.4px;color:${C.tinta}">${esc(d.titulo)}</h1>
${p(hola)}${cuerpoHtml}${d.extra?.html ?? ""}${botonHtml}${enlacesHtml}${pieHtml}
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:12px;line-height:1.5;color:${C.gris}">El equipo de LasTresB &middot; <a href="${sitio}" style="color:${C.gris}">lastresb.com.co</a><br>Gratis &middot; Sin comisiones &middot; Hecho en Bogot&aacute;</td></tr>
</table></td></tr></table></body></html>`;
  return { asunto: d.asunto, texto, html };
}

/* ───────────── Correo: cuenta ───────────── */

/** Cliente o proveedor se registra con correo: debe confirmarlo. */
export function confirmarCorreo(d: { nombre?: string | null; url: string }): Mensaje {
  return armar({ asunto: "Confirma tu correo en LasTresB", nombre: d.nombre, titulo: "Confirma tu correo", cuerpo: ["Un último paso para activar tu cuenta."], boton: { texto: "Confirmar mi correo", url: d.url }, pie: "Si no creaste una cuenta en LasTresB, ignora este correo." });
}

/** Ingreso sin clave: enlace mágico enviado al correo (vence en 15 minutos). */
export function enlaceIngreso(d: { nombre?: string | null; url: string }): Mensaje {
  return armar({ asunto: "Tu enlace para ingresar a LasTresB", nombre: d.nombre, titulo: "Entra a LasTresB", cuerpo: ["Usa este enlace para entrar a tu cuenta. No necesitas clave y vence en 15 minutos."], boton: { texto: "Ingresar a LasTresB", url: d.url }, pie: "Si no lo pediste, ignora este correo: tu cuenta sigue segura." });
}

/** Recuperar clave (la persona lo pidió). */
export function recuperarClave(d: { nombre?: string | null; url: string }): Mensaje {
  return armar({ asunto: "Cambia tu clave de LasTresB", nombre: d.nombre, titulo: "Crea una clave nueva", cuerpo: ["Usa este enlace para elegir una clave nueva. Vence en 1 hora."], boton: { texto: "Crear clave nueva", url: d.url }, pie: "Si no lo pediste, ignora este correo: tu clave no cambia." });
}

/** El equipo creó la cuenta (alta de usuario o alta asistida de proveedor): la persona elige su clave. */
export function invitacionCuenta(d: { nombre?: string | null; motivo: string; url: string; horas: number }): Mensaje {
  return armar({ asunto: "Te crearon una cuenta en LasTresB", nombre: d.nombre, titulo: "Te crearon una cuenta", cuerpo: [d.motivo, `Elige tu clave con este enlace. Vence en ${d.horas} horas.`], boton: { texto: "Elegir mi clave", url: d.url }, pie: "Si no esperabas este correo, ignóralo." });
}

/** El equipo le asignó una clave nueva. */
export function claveCambiadaPorEquipo(d: { nombre?: string | null }): Mensaje {
  return armar({ asunto: "Cambiaron tu clave de LasTresB", nombre: d.nombre, titulo: "Cambiaron tu clave", cuerpo: ["El equipo de LasTresB te asignó una clave nueva y cerró tus sesiones abiertas."], pie: "Si no lo pediste, escríbenos de inmediato." });
}

/* ───────────── Correo: bienvenida ───────────── */

/** Cliente: al confirmar su correo. */
export function bienvenidaCliente(d: { nombre?: string | null }): Mensaje {
  return armar({
    asunto: "Bienvenido a LasTresB",
    nombre: d.nombre,
    titulo: "Bienvenido a LasTresB",
    cuerpo: ["Tu correo quedó confirmado y tu cuenta ya está lista.", { lista: ["Busca plomeros, profesores y oficios de confianza en tu localidad.", "Escríbeles directo por WhatsApp, sin comisiones.", "Califica al proveedor cuando termine el servicio."] }],
    boton: { texto: "Buscar un servicio", url: sitio },
  });
}

/** Proveedor: al confirmar su correo, con lo que sigue para publicar su página. */
export function bienvenidaProveedor(d: { nombre?: string | null }): Mensaje {
  return armar({
    asunto: "Bienvenido a LasTresB: completa tu registro",
    nombre: d.nombre,
    titulo: "Completa tu registro",
    cuerpo: [
      "Tu correo quedó confirmado. Para publicar tu página gratis (sin comisiones ni costo de inscripción) falta:",
      { lista: ["Completar tus datos: documento, dirección de notificaciones y WhatsApp.", "Subir tu documento. Es privado: solo lo ve el equipo de verificación.", "Aceptar los términos y la política de tratamiento de datos."] },
      "Cuando envíes todo, el equipo lo revisa y te avisamos por correo.",
    ],
    boton: { texto: "Continuar mi registro", url: `${sitio}/proveedores/registro` },
  });
}

/** Con este final reconocen el recordatorio el historial y la regla de no repetirlo. */
export const FINAL_ASUNTO_RECORDATORIO = "tu página web te está esperando";

/** Tarjeta que imita la página del proveedor, hecha con tablas para que se vea en cualquier correo. Solo datos públicos. */
function vistaPagina(d: { nombrePublico: string; oficio: string | null; zonas: string[]; fotoPerfil: string | null }) {
  const zonas = d.zonas.length > 3 ? `${d.zonas.slice(0, 3).join(", ")} y ${d.zonas.length - 3} más` : d.zonas.join(", ");
  const linea = [d.oficio, zonas].filter(Boolean).join(" · ") || "Aún sin oficio ni localidades";
  const inicial = d.nombrePublico.trim().charAt(0).toUpperCase() || "B";
  const foto = d.fotoPerfil?.startsWith("https://")
    ? `<img src="${esc(d.fotoPerfil)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;border-radius:32px;object-fit:cover">`
    : `<div style="width:64px;height:64px;border-radius:32px;background:${C.verde};color:#FFFFFF;font-size:26px;font-weight:800;line-height:64px;text-align:center">${esc(inicial)}</div>`;
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:1px solid ${C.borde};border-radius:16px;background:${C.fondo}"><tr>
<td width="64" style="padding:16px">${foto}</td>
<td style="padding:16px 16px 16px 0"><div style="font-size:18px;font-weight:800;color:${C.tinta}">${esc(d.nombrePublico)}</div><div style="font-size:14px;line-height:1.5;color:${C.gris}">${esc(linea)}</div></td>
</tr></table>`;
  return { html, texto: `${d.nombrePublico}\n${linea}` };
}

/** Proveedor: el equipo le recuerda que tiene una página y qué le falta. Sin publicar, no se enlaza ni se ofrece compartirla. */
export function completaTuPagina(d: { nombre?: string | null; nombrePublico: string; slug: string; oficio: string | null; zonas: string[]; fotoPerfil: string | null; faltan: string[]; publicada: boolean }): Mensaje {
  const pagina = `${sitio}/${d.slug}`;
  const corto = d.nombre?.trim().split(/\s+/)[0];
  return armar({
    asunto: corto ? `${corto}, ${FINAL_ASUNTO_RECORDATORIO}` : `Recuerda: ${FINAL_ASUNTO_RECORDATORIO}`,
    nombre: d.nombre,
    titulo: d.publicada ? "Recuerda que tienes una página web" : "¡Estás cerca de completar tu perfil!",
    cuerpo: [
      d.publicada ? "Tu página en LasTresB ya está en internet, gratis y sin comisiones. Complétala para que te escriban más clientes." : "Empezaste tu página en LasTresB, gratis y sin comisiones. Termina tu registro para publicarla.",
      "Te falta:",
      { lista: d.faltan },
      "Mira cómo se ve tu página web hoy: entre más datos tenga, más completa se verá y más confianza genera.",
    ],
    extra: vistaPagina(d),
    boton: { texto: "Completar mis datos", url: `${sitio}/panel` },
    enlaces: d.publicada
      ? [
          { texto: "Ver mi página", url: pagina },
          { texto: "Compartir por WhatsApp", url: `https://wa.me/?text=${encodeURIComponent(`Esta es mi página en LasTresB: ${pagina}`)}` },
        ]
      : undefined,
    pie: `Si no recuerdas tu clave, pide un enlace de ingreso en ${sitio}/ingreso`,
  });
}

/* ───────────── Correo: avisos al equipo ───────────── */

/** Equipo: alguien creó una cuenta (con correo o con Google). Sin datos privados: solo contacto y tipo. */
export function nuevoRegistroEquipo(d: { nombre: string; correo: string; telefono?: string | null; tipo: "proveedor" | "cliente"; metodo: string; oficios: string[] }): Mensaje {
  const quien = d.tipo === "proveedor" ? "proveedor" : "cliente";
  return armar({
    asunto: `Nuevo registro de ${quien}: ${d.nombre}`,
    nombre: null,
    titulo: `Nuevo ${quien} registrado`,
    cuerpo: [
      `Se acaba de crear una cuenta en LasTresB.`,
      {
        lista: [
          `Nombre: ${d.nombre}`,
          `Correo: ${d.correo}`,
          ...(d.telefono ? [`WhatsApp: ${d.telefono}`] : []),
          `Tipo: ${quien}`,
          `Cómo se registró: ${d.metodo}`,
          ...(d.oficios.length ? [`Oficios: ${d.oficios.join(", ")}`] : []),
        ],
      },
    ],
    boton: { texto: "Ver usuarios", url: `${sitio}/admin/usuarios` },
    pie: "Aviso automático para el equipo de LasTresB.",
  });
}

/* ───────────── Correo: revisión del proveedor ───────────── */

/** Proveedor: envió su registro y quedó en revisión. */
export function registroRecibido(d: { nombre?: string | null }): Mensaje {
  return armar({ asunto: "Recibimos tu registro en LasTresB", nombre: d.nombre, titulo: "Recibimos tu registro", cuerpo: ["Tu registro como proveedor quedó en revisión.", "El equipo revisa tu documento y tu WhatsApp. Te avisaremos por correo apenas esté listo; mientras tanto no necesitas hacer nada más."] });
}

/** Proveedor: el equipo lo aprobó y su página ya está publicada. */
export function proveedorAprobado(d: { nombre?: string | null; nombrePublico: string; slug: string }): Mensaje {
  return armar({
    asunto: "Tu página en LasTresB ya está publicada",
    nombre: d.nombre,
    titulo: "Tu página ya está publicada",
    cuerpo: [
      `Aprobamos tu registro: ${d.nombrePublico} ya aparece en LasTresB con la insignia «Verificado».`,
      `Tu página: ${sitio}/${d.slug}`,
      "Para recibir más clientes:",
      { lista: ["Completa tu portafolio: fotos, servicios con «precio desde» y zonas de atención.", "Descarga tu código QR para volantes y tarjetas desde tu panel.", "Comparte tu enlace por WhatsApp y redes."] },
    ],
    boton: { texto: "Ir a mi panel", url: `${sitio}/panel` },
  });
}

/** Proveedor: el equipo cambió datos de su perfil. Solo dice QUÉ cambió (nunca los valores: pueden ser datos privados). */
export function perfilEditadoPorEquipo(d: { nombre?: string | null; cambios: string[] }): Mensaje {
  return armar({
    asunto: "El equipo de LasTresB actualizó tu perfil",
    nombre: d.nombre,
    titulo: "Actualizamos tu perfil",
    cuerpo: ["El equipo de LasTresB hizo cambios en tu perfil. Esto fue lo que se actualizó:", { lista: d.cambios }, "Revisa tu perfil. Si algo no está bien, escríbenos y lo corregimos."],
    boton: { texto: "Ver mi perfil", url: `${sitio}/panel/perfil` },
  });
}

/** Proveedor: el equipo no pudo aprobarlo; se le dice el motivo y cómo corregirlo. */
export function proveedorRechazado(d: { nombre?: string | null; motivo: string }): Mensaje {
  return armar({
    asunto: "Necesitamos que corrijas tu registro en LasTresB",
    nombre: d.nombre,
    titulo: "Falta corregir tu registro",
    cuerpo: ["Revisamos tu registro y por ahora no pudimos aprobarlo.", `Motivo: ${d.motivo}`, "Entra a tu panel, corrige lo indicado y vuelve a enviarlo para revisión."],
    boton: { texto: "Corregir mi registro", url: `${sitio}/panel` },
    pie: "Si tienes dudas, respóndenos este correo.",
  });
}

/* ───────────── Correo de texto plano: clientes, reclamos y datos personales ───────────── */

/** Estos correos salen solo en texto (sin diseño). */
export type MensajeTexto = { asunto: string; texto: string };

/** Cliente: el servicio quedó como prestado y se le invita a calificar. */
export function calificacionServicio(d: { cliente: string | null; proveedor: string; enlace: string }): MensajeTexto {
  return { asunto: `¿Cómo te fue con ${d.proveedor}?`, texto: mensajeCalificacion(d) };
}

/** Reclamante: acuse de recibo de su reclamo, con la fecha límite de respuesta. */
export function reclamoRecibido(d: { nombre: string; proveedor: string; radicado: string; fechaLimite: string }): MensajeTexto {
  return {
    asunto: `Recibimos tu reclamo ${d.radicado} en LasTresB`,
    texto: `Hola, ${d.nombre}.\n\nRecibimos tu reclamo sobre ${d.proveedor} (radicado ${d.radicado}). Te responderemos a más tardar el ${d.fechaLimite}, contando días hábiles.\n\nLasTresB es un portal de contacto: facilitamos la comunicación con el proveedor y, si lo pediste, te entregamos sus datos de identificación y contacto.`,
  };
}

/** Reclamante: el equipo le entrega la identificación y el contacto del proveedor (art. 53, Ley 1480). */
export function reclamoDatosProveedor(d: { reclamante: string; nombreLegal: string; nombrePublico: string; documento: string; direccion: string; whatsapp: string }): MensajeTexto {
  return {
    asunto: "Datos del proveedor sobre tu reclamo en LasTresB",
    texto: [
      `Hola, ${d.reclamante}.`,
      "Como pediste en tu reclamo, estos son los datos de identificación y contacto del proveedor (art. 53, Ley 1480 de 2011):",
      `- Nombre o razón social: ${d.nombreLegal}`,
      `- Nombre público: ${d.nombrePublico}`,
      `- Documento: ${d.documento}`,
      `- Dirección de notificaciones: ${d.direccion}`,
      `- Teléfono / WhatsApp: ${d.whatsapp}`,
      "",
      "LasTresB es un portal de contacto y no es parte de la relación con el proveedor.",
    ].join("\n"),
  };
}

/** Reclamante: respuesta del equipo que cierra el reclamo. */
export function reclamoRespondido(d: { reclamante: string; respuesta: string }): MensajeTexto {
  return { asunto: "Respuesta a tu reclamo en LasTresB", texto: `Hola, ${d.reclamante}.\n\n${d.respuesta}\n\nLasTresB` };
}

/** Titular de una cuenta: respuesta a su solicitud sobre sus datos personales (Ley 1581). */
export function solicitudDatosRespondida(d: { nombre: string; respuesta: string }): MensajeTexto {
  return { asunto: "Respuesta a tu solicitud sobre tus datos en LasTresB", texto: `Hola, ${d.nombre}.\n\n${d.respuesta}\n\nLasTresB` };
}

/* ───────────── WhatsApp (el equipo lo abre y lo envía desde su WhatsApp) ───────────── */

/** Invitación a un proveedor registrado por el equipo. */
export function whatsappInvitacion(d: { nombre: string; url: string; horas: number }): string {
  return `Hola, ${d.nombre}. Te registramos en LasTresB. Entra a este enlace para crear tu clave, revisar tus datos y aceptar los términos (vence en ${d.horas} horas): ${d.url}`;
}

/** Aviso de aprobación para proveedores sin correo (alta asistida). */
export function whatsappProveedorAprobado(d: { nombre: string; nombrePublico: string; slug: string }): string {
  return `Hola, ${d.nombre}. Aprobamos tu registro: ${d.nombrePublico} ya está publicado en LasTresB. Tu página: ${sitio}/${d.slug}`;
}

/** Aviso de rechazo para proveedores sin correo (alta asistida). */
export function whatsappProveedorRechazado(d: { nombre: string; motivo: string }): string {
  return `Hola, ${d.nombre}. Revisamos tu registro en LasTresB y falta corregir algo: ${d.motivo}. Escríbenos por aquí y te ayudamos a completarlo.`;
}

/* ───────────── WhatsApp: seguimiento de solicitudes sin proveedor (B7) ───────────── */

/** El equipo le pide a un proveedor cercano que contacte al cliente (el cliente autorizó que se compartan sus datos). */
export function whatsappPedirAProveedor(d: { proveedor: string; cliente: string; servicio: string; lugar: string | null; whatsappCliente: string }): string {
  return `Hola ${d.proveedor}, te escribimos de LasTresB. ${d.cliente} busca ${d.servicio}${d.lugar ? ` para ${d.lugar}` : ""} y aún no tiene quién lo atienda. Su WhatsApp es +${d.whatsappCliente.replace(/\D/g, "")}. ¿Puedes escribirle y cotizarle? Gracias.`;
}

/** El equipo le cuenta al cliente que ya se le pidió a un proveedor que lo contacte. */
export function whatsappAvisarCliente(d: { cliente: string; servicio: string; proveedor: string }): string {
  return `Hola ${d.cliente}, te escribimos de LasTresB por tu solicitud de ${d.servicio}. Ya le pedimos a ${d.proveedor} que te escriba por WhatsApp. Si hoy no lo hace, respóndenos por aquí y buscamos otra opción.`;
}

/** El equipo le cuenta al cliente que todavía no hay proveedor para su solicitud. */
export function whatsappSinProveedor(d: { cliente: string; servicio: string }): string {
  return `Hola ${d.cliente}, te escribimos de LasTresB por tu solicitud de ${d.servicio}. Por ahora no tenemos un proveedor disponible para ti. Seguimos buscando y te escribimos apenas haya uno.`;
}
