"use client";

import { useState } from "react";

/**
 * P8 · Tarjeta «Comparte tu página» del Resumen del panel. Invita al proveedor publicado a difundir su enlace:
 * copiar, enviar por WhatsApp (estado o chats), Facebook y el menú de compartir del celular, con un mensaje listo.
 * Los clics llevan data-evento para contarlos en Tag Manager.
 */
export function CompartirPagina({ url, nombre }: { url: string; nombre: string }) {
  const [copiado, setCopiado] = useState<"enlace" | "mensaje" | null>(null);
  const mensaje = `¡Hola! Ya estoy en LasTresB. Ahí puedes ver mis servicios, precios, fotos de trabajos y reseñas, y escribirme directo por WhatsApp: ${url}`;
  const visible = url.replace(/^https?:\/\//, "");

  async function copiar(texto: string, que: "enlace" | "mensaje") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(que);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      window.prompt("Copia este texto:", texto);
    }
  }

  async function compartir() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${nombre} en LasTresB`, text: mensaje, url });
      } catch {}
      return;
    }
    await copiar(mensaje, "mensaje");
  }

  const boton = "flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">Comparte tu página y consigue más clientes</h2>
        <p className="text-[15px] leading-normal text-tinta-2">
          Quien entra por tu enlace ve tus servicios, fotos y reseñas, y te escribe directo por WhatsApp. Gratis y sin comisiones.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-[14px] border-[1.5px] border-borde-campo bg-crema p-1.5 pl-4">
        <span className="min-w-0 flex-1 truncate font-mono text-sm text-tinta">{visible}</span>
        <button type="button" onClick={() => copiar(url, "enlace")} data-evento="panel_copiar_enlace" className={`${boton} h-10 flex-none bg-tinta text-white`}>
          {copiado === "enlace" ? "¡Copiado!" : "Copiar enlace"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer" data-evento="panel_compartir_whatsapp" className={`${boton} bg-verde text-white hover:bg-verde-oscuro`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.7.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" /></svg>
          Enviar por WhatsApp
        </a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" data-evento="panel_compartir_facebook" className={`${boton} border-[1.5px] border-borde-campo bg-white text-tinta hover:border-tinta`}>
          Compartir en Facebook
        </a>
        <button type="button" onClick={compartir} data-evento="panel_compartir_otro" className={`${boton} border-[1.5px] border-borde-campo bg-white text-tinta hover:border-tinta`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
          {copiado === "mensaje" ? "Mensaje copiado" : "Más opciones"}
        </button>
      </div>

      <details className="rounded-[14px] bg-amarillo-suave/60 px-4 py-3 text-sm text-tinta-2">
        <summary className="cursor-pointer font-semibold text-tinta">Ideas para que te encuentren</summary>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 leading-normal">
          <li>Súbelo a tu estado de WhatsApp y repítelo cada semana.</li>
          <li>Ponlo en la biografía de tu Instagram, Facebook o TikTok.</li>
          <li>Mándalo a tus clientes de siempre para que te dejen una reseña después de escribirte.</li>
          <li>Agrégalo a tus tarjetas, volantes o al vinilo del carro.</li>
        </ul>
        <button type="button" onClick={() => copiar(mensaje, "mensaje")} data-evento="panel_copiar_mensaje" className="mt-3 font-semibold text-verde underline">
          {copiado === "mensaje" ? "Mensaje copiado" : "Copiar mensaje listo"}
        </button>
      </details>
    </div>
  );
}
