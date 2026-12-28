"use client";

/**
 * Cuenta los clics en botones y enlaces de todo el sitio (Google Tag Manager / GA4). Se monta con Google Analytics, con o sin cookies según
 * el consentimiento (ver Cookies.tsx). Cada clic envía el evento `clic_boton` con el texto, el destino y la página; en GTM se filtra por ese evento.
 * Para nombrar un botón a mano: `data-evento="nombre"`. No se envía nada escrito en formularios ni parámetros de la URL (pueden traer datos personales).
 */
import { useEffect } from "react";
import { enviarEvento, esEnlaceDeContacto, origenDeContacto, yaDejoDatosDeContacto } from "@/lib/analitica-eventos";

type Gtag = (...a: unknown[]) => void;

/** Destino sin datos personales: ruta interna sin parámetros, o solo el dominio si es externo (p. ej. wa.me). Nunca devuelve números de tel:. */
function destino(href: string | null): string | undefined {
  if (!href || href.startsWith("#") || href.startsWith("javascript:")) return undefined;
  if (href.startsWith("tel:")) return "tel";
  try {
    const u = new URL(href, window.location.href);
    return u.origin === window.location.origin ? u.pathname : u.hostname;
  } catch {
    return undefined;
  }
}

function esTelProveedor(href: string | null): boolean {
  return Boolean(href?.startsWith("tel:"));
}

export function ClicsAnalitica() {
  useEffect(() => {
    const alClic = (e: MouseEvent) => {
      if (window.location.pathname.startsWith("/admin")) return;
      const el = (e.target as Element | null)?.closest<HTMLElement>("button, a[href], [role='button']");
      if (!el || (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return;
      const href = el.getAttribute("href");
      const texto = (el.dataset.evento || el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 80);
      const datos = {
        boton_texto: texto || "(sin texto)",
        boton_tipo: el.tagName === "A" ? "enlace" : "boton",
        boton_destino: destino(href),
        pagina: window.location.pathname,
      };
      const w = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag; conTagManager?: boolean };
      (w.dataLayer ??= []).push({ event: "clic_boton", ...datos }); // Tag Manager
      // GA4 directo solo sin Tag Manager: con él, gtag() también dispara el activador y el evento llegaría dos veces.
      if (!w.conTagManager) w.gtag?.("event", "clic_boton", datos);

      // Contacto con un proveedor. Quien ya dejó sus datos va directo a WhatsApp: es un contacto (evento clave). Quien no, pasa
      // primero por el formulario de /contactar: aquí solo es una intención y el contacto se cuenta al enviarlo (FormularioContacto).
      if (esEnlaceDeContacto(href)) {
        const origen = origenDeContacto(href!);
        enviarEvento(yaDejoDatosDeContacto() ? "contacto_proveedor" : "contacto_intencion", { origen });
        enviarEvento("whatsapp_click_proveedor", { origen: origen === "perfil" ? "perfil_proveedor" : "card_directorio" });
      }

      if (esTelProveedor(href)) {
        enviarEvento("llamada_click_proveedor", { origen: document.documentElement.dataset.perfil === "1" ? "perfil_proveedor" : "card_directorio" });
      }
    };
    document.addEventListener("click", alClic, { capture: true });
    return () => document.removeEventListener("click", alClic, { capture: true });
  }, []);
  return null;
}
