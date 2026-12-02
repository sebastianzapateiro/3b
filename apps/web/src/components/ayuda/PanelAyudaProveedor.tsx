"use client";

/**
 * A0 · Panel de ayuda para proveedores (CU-30). Carga a demanda.
 * Abre directo en el chat de inscripción, con soporte accesible sin bloquear el flujo.
 * <dialog> modal: atrapa foco, cierra con Escape o al tocar fuera y devuelve el foco.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { TODAS_LAS_SUBCATEGORIAS } from "@las3b/shared";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { enlaceAyuda, eventoAyuda, TEXTO_ATENCION, type OrigenAyuda } from "@/lib/ayuda-inscripcion";
import { enviarEvento } from "@/lib/analitica-eventos";
import { ChatRegistroProveedor } from "@/components/ayuda/ChatRegistroProveedor";

type Vista = "soporte" | "llamar" | "listo" | "chat";

const campo = "h-12 w-full min-w-0 rounded-campo border-[1.5px] border-borde-campo bg-white px-3 text-base";
const accion = "flex min-h-12 w-full items-center justify-center gap-2 rounded-campo px-4 text-[15px] font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tinta";

function origenChatDe(origen: OrigenAyuda): "ingreso_banner" | "ingreso_flotante" | "como_funciona" | "home" {
  if (origen === "ingreso_banner") return "ingreso_banner";
  if (origen === "ingreso_flotante" || origen === "ingreso") return "ingreso_flotante";
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/como-funciona")) return "como_funciona";
  return "home";
}

export default function PanelAyudaProveedor({ abierto, origen, alCerrar }: { abierto: boolean; origen: OrigenAyuda; alCerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [vista, setVista] = useState<Vista>("chat");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const wa = enlaceAyuda();
  const abiertoRef = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) {
      setVista("chat");
      setError("");
      d.showModal();
      if (!abiertoRef.current) {
        enviarEvento("registro_chat_abierto", { origen: origenChatDe(origen) });
        abiertoRef.current = true;
      }
    }
    if (!abierto) {
      if (d.open) d.close();
      abiertoRef.current = false;
    }
  }, [abierto, origen]);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError("");
    try {
      const r = await fetch("/api/v1/ayuda-inscripcion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: f.get("nombre"),
          oficio: f.get("oficio"),
          celular: f.get("celular"),
          autoriza: f.get("autoriza") === "on",
          origen,
          pagina: window.location.pathname,
          web: f.get("web"),
        }),
      });
      const j = await r.json();
      if (!r.ok) return setError(j.error ?? "No pudimos enviar tu solicitud. Intenta de nuevo.");
      eventoAyuda("ayuda_enviar_llamada", origen);
      setVista("listo");
    } catch {
      setError("No pudimos enviar tu solicitud. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  const cerrar = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      data-ayuda
      aria-labelledby={`${id}-t`}
      onClose={alCerrar}
      onClick={(e) => e.target === ref.current && cerrar()}
      className="fixed inset-auto top-0 left-0 right-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-b-[24px] bg-white p-4 text-tinta shadow-[0_12px_40px_rgba(27,38,35,0.25)] backdrop:bg-black/30 sm:top-4 sm:left-auto sm:right-4 sm:max-h-[calc(100dvh-2rem)] sm:w-[430px] sm:rounded-[22px] sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 border-b border-borde-suave pb-3">
        <div className="min-w-0">
          <p id={`${id}-t`} className="font-display text-lg font-extrabold leading-tight text-tinta sm:text-xl">
            Asesor LasTresB
            <span className="ml-2 inline-flex items-center gap-1.5 align-middle text-sm font-semibold text-verde-oscuro">
              <span aria-hidden="true" className="inline-block size-2.5 rounded-full bg-verde shadow-[0_0_0_3px_rgba(34,197,94,0.18)]" />
              Conectado
            </span>
          </p>
          <p className="mt-0.5 text-[13px] text-gris">Inscripción de proveedores</p>
        </div>
        <div className="flex flex-none items-center gap-1">
          {vista !== "chat" ? (
            <button type="button" onClick={() => { setError(""); setVista("chat"); }} className="min-h-11 rounded-full px-3 text-sm font-semibold text-verde hover:bg-piedra focus-visible:outline-3 focus-visible:outline-tinta">
              Volver al chat
            </button>
          ) : (
            <button type="button" onClick={() => { setError(""); setVista("soporte"); }} className="min-h-11 rounded-full px-3 text-sm font-semibold text-verde hover:bg-piedra focus-visible:outline-3 focus-visible:outline-tinta">
              ¿Dudas?
            </button>
          )}
          <button type="button" onClick={cerrar} aria-label="Cerrar chat" className="-mr-1 flex size-11 items-center justify-center rounded-full hover:bg-piedra focus-visible:outline-3 focus-visible:outline-tinta">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </div>

      {vista === "soporte" && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-[15px] leading-normal text-tinta-2">{TEXTO_ATENCION}</p>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => eventoAyuda("ayuda_clic_whatsapp", origen)} className={`${accion} bg-tinta text-white hover:bg-verde-oscuro`}>
              Escríbenos por WhatsApp
            </a>
          )}
          <button type="button" onClick={() => setVista("llamar")} className={`${accion} bg-amarillo text-tinta hover:brightness-95`}>Que me llamen</button>
          <Link href="/ingreso" onClick={() => { eventoAyuda("ayuda_inscribirme_solo", origen); cerrar(); }} className={`${accion} border-[1.5px] border-borde-campo text-tinta hover:border-tinta`}>
            Prefiero inscribirme yo solo
          </Link>
        </div>
      )}

      {vista === "llamar" && (
        <form onSubmit={enviar} className="mt-3 flex flex-col gap-3">
          <p className="text-[15px] leading-normal text-tinta-2">Déjanos tus datos y una persona del equipo te llama.</p>
          <div className="flex flex-col gap-1"><label htmlFor={`${id}-n`} className="text-sm font-semibold">Tu nombre</label><input id={`${id}-n`} name="nombre" required maxLength={80} autoComplete="given-name" className={campo} /></div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-o`} className="text-sm font-semibold">Tu oficio</label>
            <input id={`${id}-o`} name="oficio" required maxLength={120} list={`${id}-lista`} placeholder="Ej: plomería, clases de inglés" className={campo} />
            <datalist id={`${id}-lista`}>{TODAS_LAS_SUBCATEGORIAS.map(({ sub }) => <option key={sub.slug} value={sub.nombre} />)}</datalist>
          </div>
          <div className="flex flex-col gap-1"><label htmlFor={`${id}-c`} className="text-sm font-semibold">Tu celular</label><CampoWhatsapp id={`${id}-c`} name="celular" aria-label="Tu celular, sin el +57" className={campo} /></div>
          <label className="flex items-start gap-2.5 text-[13px] leading-snug text-tinta-2">
            <input type="checkbox" name="autoriza" required className="mt-0.5 size-[18px] flex-none accent-verde" />
            <span>Autorizo que me contacten para ayudarme a inscribirme, según la <Link href="/privacidad" target="_blank" className="font-semibold underline">política de tratamiento de datos</Link>.</span>
          </label>
          <div aria-hidden="true" className="absolute -left-[9999px]"><label htmlFor={`${id}-web`}>No llenar</label><input id={`${id}-web`} name="web" tabIndex={-1} autoComplete="off" /></div>
          {error && <p role="alert" className="rounded-xl bg-[#FDF3F0] px-3.5 py-3 text-sm text-ladrillo-oscuro">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setError(""); setVista("soporte"); }} className={`${accion} flex-1 border-[1.5px] border-borde-campo text-tinta`}>Volver</button>
            <button type="submit" disabled={enviando} className={`${accion} flex-[1.4] bg-tinta text-white disabled:opacity-60`}>{enviando ? "Enviando…" : "Enviar"}</button>
          </div>
        </form>
      )}

      {vista === "listo" && (
        <div className="mt-3 flex flex-col gap-3">
          <p role="status" className="rounded-xl bg-verde-claro px-3.5 py-3 text-[15px] font-semibold text-verde-oscuro">Listo, te contactamos pronto.</p>
          <button type="button" onClick={cerrar} className={`${accion} border-[1.5px] border-borde-campo text-tinta`}>Cerrar</button>
        </div>
      )}

      {vista === "chat" && <ChatRegistroProveedor alCerrar={cerrar} />}
    </dialog>
  );
}