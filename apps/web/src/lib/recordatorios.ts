/**
 * B1 · Recordatorio por correo para que el proveedor complete su página (/admin/correos?vista=recordatorios). Solo Admin.
 * Nada sale solo: el equipo escoge a quién. No repite antes de `recordatorio_perfil_dias` y envía máximo `recordatorio_perfil_max` por tanda.
 * El correo solo lleva datos públicos del perfil.
 */
import { sql } from "drizzle-orm";
import { consultar } from "@las3b/db";
import { urlPublica } from "@/lib/almacenamiento";
import { auditar } from "@/lib/auditoria";
import { enviarCorreo } from "@/lib/correo";
import { parametro } from "@/lib/parametros";
import { completaTuPagina, FINAL_ASUNTO_RECORDATORIO } from "@/lib/plantillas";
import { faltantes, type DatosRecordatorio } from "@/lib/recordatorios-reglas";

type Fila = DatosRecordatorio & {
  id: string;
  correo: string;
  nombre: string;
  nombrePublico: string;
  slug: string;
  oficio: string | null;
  zonas: string[];
  ultimoEnvio: Date | null;
};

export type Pendiente = Fila & { faltan: string[]; publicada: boolean; reciente: boolean };

export async function listarPendientes(): Promise<{ lista: Pendiente[]; dias: number; maximo: number }> {
  const [filas, dias, maximo] = await Promise.all([
    consultar<Fila>(sql`
      SELECT p.id, p.estado, u.email AS correo, u.name AS nombre, p.nombre_publico AS "nombrePublico", p.slug,
             p.foto_perfil AS "fotoPerfil", p.presentacion,
             (p.documento_cifrado IS NOT NULL AND p.fecha_nacimiento IS NOT NULL) AS identidad,
             (SELECT count(*)::int FROM servicios_proveedor s WHERE s.proveedor_id = p.id) AS servicios,
             (SELECT count(*)::int FROM proveedor_localidades l WHERE l.proveedor_id = p.id) AS localidades,
             (SELECT count(*)::int FROM portafolio_fotos f WHERE f.proveedor_id = p.id AND f.estado = 'visible') AS fotos,
             (SELECT c.nombre FROM proveedor_categorias pc JOIN categorias c ON c.id = pc.categoria_id
               WHERE pc.proveedor_id = p.id ORDER BY pc.principal DESC, c.nombre LIMIT 1) AS oficio,
             ARRAY(SELECT l.nombre FROM proveedor_localidades pl JOIN localidades l ON l.id = pl.localidad_id
               WHERE pl.proveedor_id = p.id ORDER BY l.nombre) AS zonas,
             (SELECT max(e.creado_en) FROM correos_enviados e
               WHERE e.para = u.email AND e.estado = 'enviado' AND e.asunto LIKE ${`%${FINAL_ASUNTO_RECORDATORIO}`}) AS "ultimoEnvio"
      FROM proveedores p JOIN "user" u ON u.id = p.usuario_id
      WHERE p.estado IN ('borrador', 'aprobado')
        AND u.eliminado_en IS NULL
        AND (u.suspendido_hasta IS NULL OR u.suspendido_hasta <= now())
        AND u.email NOT LIKE '%.invalid'
      ORDER BY p.estado, p.nombre_publico`),
    parametro("recordatorio_perfil_dias"),
    parametro("recordatorio_perfil_max"),
  ]);
  const desde = Date.now() - dias * 86_400_000;
  const lista = filas
    .map((f) => ({ ...f, faltan: faltantes(f), publicada: f.estado === "aprobado", reciente: Boolean(f.ultimoEnvio && new Date(f.ultimoEnvio).getTime() > desde) }))
    .filter((f) => f.faltan.length > 0);
  return { lista, dias, maximo };
}

export const correoDe = (p: Pendiente) => completaTuPagina({ ...p, fotoPerfil: p.fotoPerfil ? urlPublica(p.fotoPerfil) : null });

/** Evita que dos clics seguidos manden dos tandas a la vez. */
let enviando = false;

export async function enviarRecordatorios(ids: string[], actor: { id: string; rol: string }): Promise<{ ok?: string; error?: string }> {
  if (enviando) return { error: "Ya hay un envío en curso. Espera a que termine." };
  enviando = true;
  try {
    const { lista, maximo } = await listarPendientes();
    const escogidos = lista.filter((p) => ids.includes(p.id) && !p.reciente);
    if (escogidos.length === 0) return { error: "Escoge al menos un proveedor al que no se le haya escrito hace poco." };
    if (escogidos.length > maximo) return { error: `Escoge máximo ${maximo} por envío (marcaste ${escogidos.length}).` };

    let enviados = 0;
    for (const p of escogidos) {
      if (enviados > 0) await new Promise((r) => setTimeout(r, 600)); // límite de Resend: pocos envíos por segundo
      if (!(await enviarCorreo({ para: p.correo, ...correoDe(p) }))) continue;
      enviados++;
      await auditar({ actorId: actor.id, rol: actor.rol, accion: "recordatorio_perfil_enviado", objetoTipo: "proveedor", objetoId: p.id });
    }
    const fallidos = escogidos.length - enviados;
    if (fallidos > 0) return { error: `Se enviaron ${enviados} y fallaron ${fallidos}. Revisa el historial de envíos.` };
    return { ok: `Se enviaron ${enviados} recordatorios.` };
  } finally {
    enviando = false;
  }
}
