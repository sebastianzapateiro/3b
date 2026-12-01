"use client";

/**
 * B4 · Usuarios (BO_Usuarios): acciones de contacto telefónico desde la tabla.
 * Si el usuario no tiene teléfono (null, vacío o «—»), se muestra «—» como texto plano.
 * Si lo tiene, un botón con el número abre un menú (wa.me / llamada / copiar) cerrable con Esc o clic fuera.
 */

import { useEffect, useRef, useState } from "react";
import { normalizarWhatsapp } from "@las3b/shared";

function IconoWhatsApp() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.5 0 0 1-12.6 7.3L3 21l2.3-5.2A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  );
}

function IconoTelefono() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.91.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconoCopiar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

/**
 * Acciones de teléfono de un usuario del backoffice: el número abre un menú con
 * «Escribir por WhatsApp» (wa.me), «Llamar» (tel:) y «Copiar número».
 */
export function AccionesTelefonoUsuario({ telefono, nombre }: { telefono: string | null | undefined; nombre?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const valor = telefono?.trim();
  const numero = valor && valor !== "—" ? valor : null;
  const e164 = numero ? normalizarWhatsapp(numero) ?? numero : null;
  const digitos = e164 ? e164.replace(/\D/g, "") : "";

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    };
    const enEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", enEscape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", enEscape);
    };
  }, [abierto]);

  if (!numero || !e164) {
    return <span className="text-gris">—</span>;
  }

  async function copiarNumero() {
    try {
      await navigator.clipboard.writeText(digitos);
      setCopiado(true);
    } catch {
      setCopiado(false);
      return;
    }
    window.setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div ref={ref} className="relative inline-flex max-w-full">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        className="inline-flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-tinta hover:bg-piedra"
      >
        <IconoTelefono />
        <span className="whitespace-nowrap">{numero}</span>
      </button>
      {abierto && (
        <div
          role="menu"
          aria-label={nombre ? `${nombre} · contactar` : "Contactar usuario"}
          className="absolute right-0 z-20 mt-1.5 flex w-60 max-w-[calc(100vw-32px)] flex-col gap-0.5 rounded-2xl border border-borde-suave bg-white p-2 shadow-[0_8px_30px_rgba(27,38,35,0.14)]"
        >
          <a href={`https://wa.me/${digitos}`} target="_blank" rel="noopener noreferrer" onClick={() => setAbierto(false)} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-[14px] font-semibold text-tinta hover:bg-piedra">
            <IconoWhatsApp /> Escribir por WhatsApp
          </a>
          <a href={`tel:${e164}`} onClick={() => setAbierto(false)} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-[14px] font-semibold text-tinta hover:bg-piedra">
            <IconoTelefono /> Llamar
          </a>
          <button type="button" onClick={copiarNumero} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-[14px] font-semibold text-tinta hover:bg-piedra">
            <IconoCopiar /> {copiado ? "Copiado" : "Copiar número"}
          </button>
        </div>
      )}
    </div>
  );
}
