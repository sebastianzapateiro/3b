"use client";

/**
 * A0 · Botón flotante «¿Te ayudo?» con asesor en vivo (CU-30), solo para proveedores. Va en el layout global.
 * - En móvil (<640px) es un círculo compacto de 48 px para no tapar los botones de las tarjetas; en escritorio es una píldora con texto.
 * - No se muestra en /admin ni en el panel. En /ingreso es la única ayuda: solo el ícono en escritorio (el formulario ocupa ese lado y el botón tapaba los textos).
 * - En el perfil de un proveedor queda solo como ícono y sin animación (CSS: html[data-perfil], ver MarcaPerfilPublico), para no competir con «Contactar por WhatsApp».
 * - Se oculta con cualquier otro modal abierto o con el aviso de cookies (CSS en globals.css) y sube sobre el pie de página.
 * - Con sesión: un proveedor inscrito no lo ve; un cliente sí, sin animación.
 * El panel se carga solo al abrirlo. El estado «reducido» se recuerda en localStorage (si falla, funciona igual).
 */
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { EVENTO_ABRIR_AYUDA, eventoAyuda, type OrigenAyuda } from "@/lib/ayuda-inscripcion";

const Panel = dynamic(() => import("@/components/ayuda/PanelAyudaProveedor"), { ssr: false });

const CLAVE = "ayuda_proveedor_v1";
const SIN_AYUDA = ["/admin", "/panel", "/proveedores/registro"];
const empieza = (ruta: string, p: string) => ruta === p || ruta.startsWith(`${p}/`);

function leerCerrado(): boolean {
  try {
    return localStorage.getItem(CLAVE) === "cerrado";
  } catch {
    return false;
  }
}
function guardarCerrado(v: boolean) {
  try {
    localStorage.setItem(CLAVE, v ? "cerrado" : "abierto");
  } catch {}
}

/** Globo de chat con un asesor de soporte (audífonos y persona) en crema y verde de la marca. */
function IconoAsesor() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="flex-none">
      <path d="M4 8a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-6.2L7 23.5V20A5 5 0 0 1 4 15.5V8Z" fill="#FBF7F0" />
      <path d="M9.6 11.4a4.4 4.4 0 0 1 8.8 0" stroke="#0F6B5C" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="14" cy="11.4" r="2.6" stroke="#0F6B5C" strokeWidth="1.5" />
      <rect x="8.5" y="11.4" width="2.1" height="3.5" rx="1.05" fill="#0F6B5C" />
      <rect x="17.4" y="11.4" width="2.1" height="3.5" rx="1.05" fill="#0F6B5C" />
      <path d="M18.4 14.6v1.2a1.6 1.6 0 0 1-1.6 1.6h-1.1" stroke="#0F6B5C" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M10.2 18.4c.7-1.8 2.1-2.7 3.8-2.7s3.1.9 3.8 2.7" stroke="#0F6B5C" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function AyudaProveedor() {
  const ruta = usePathname();
  const { data } = authClient.useSession();
  const usuarioId = data?.user.id;
  const [esProveedor, setEsProveedor] = useState(false);
  const [cerrado, setCerrado] = useState(false);
  const [sube, setSube] = useState(0);
  const [cargado, setCargado] = useState(false); // el panel se monta la primera vez que se abre
  const [abierto, setAbierto] = useState(false);
  const [origen, setOrigen] = useState<OrigenAyuda>("boton_flotante");
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => setCerrado(leerCerrado()), []);

  // Con sesión: ¿ya es proveedor? (mismo endpoint que usa el menú de usuario).
  useEffect(() => {
    if (!usuarioId) return setEsProveedor(false);
    fetch("/api/v1/yo")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setEsProveedor(Boolean(j?.proveedor)))
      .catch(() => {});
  }, [usuarioId]);

  const abrir = useCallback((o: OrigenAyuda) => {
    setOrigen(o);
    setCargado(true);
    setAbierto(true);
    eventoAyuda("ayuda_abrir_panel", o);
  }, []);

  // Otros puntos de entrada (tarjeta de /ingreso, menú del celular) abren el mismo panel.
  useEffect(() => {
    const alAbrir = (e: Event) => abrir((e as CustomEvent<{ origen?: OrigenAyuda }>).detail?.origen ?? "boton_flotante");
    window.addEventListener(EVENTO_ABRIR_AYUDA, alAbrir);
    return () => window.removeEventListener(EVENTO_ABRIR_AYUDA, alAbrir);
  }, [abrir]);

  // Sube sobre el pie de página para no taparlo.
  useEffect(() => {
    let cuadro = 0;
    const alScroll = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        const pie = document.querySelector("footer");
        const arriba = pie ? pie.getBoundingClientRect().top : Infinity;
        setSube(arriba < window.innerHeight ? Math.round(window.innerHeight - arriba) : 0);
      });
    };
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    window.addEventListener("resize", alScroll);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("scroll", alScroll);
      window.removeEventListener("resize", alScroll);
    };
  }, [ruta]);

  // Mientras se consulta la sesión se muestra como para un visitante anónimo (la mayoría): así sale con el HTML y no aparece tarde.
  if (SIN_AYUDA.some((p) => empieza(ruta, p)) || esProveedor) return null;

  const enIngreso = empieza(ruta, "/ingreso");
  const conSesion = Boolean(usuarioId);

  function cerrarX() {
    setCerrado(true);
    guardarCerrado(true);
  }

  return (
    <>
      {!cerrado && (
        <div
          className="ayuda-flotante fixed z-30 right-[max(1rem,env(safe-area-inset-right))] max-sm:right-[max(0.25rem,env(safe-area-inset-right))]"
          style={{ bottom: `calc(max(1rem, env(safe-area-inset-bottom)) + ${sube}px)` }}
        >
          <button
            ref={boton}
            type="button"
            onClick={() => abrir(enIngreso ? "ingreso_flotante" : "boton_flotante")}
            aria-label="Abrir chat de ayuda en vivo" title="¿Te ayudo? Hablar con soporte"
            aria-haspopup="dialog"
            className={`ayuda-boton flex size-12 items-center justify-center rounded-full bg-verde font-semibold text-white shadow-[0_6px_20px_rgba(15,107,92,0.35)] hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-verde sm:size-auto sm:min-h-12 sm:gap-2 sm:pl-4 sm:pr-11 ${enIngreso ? "lg:pr-4" : ""} ${conSesion ? "" : "ayuda-pulso"}`}
          >
            <IconoAsesor />
            <span className={`ayuda-texto hidden text-sm leading-tight sm:inline ${enIngreso ? "lg:hidden" : ""}`}>¿Te ayudo?</span>
          </button>
          <button type="button" onClick={cerrarX} aria-label="Cerrar botón de ayuda" className={`ayuda-cerrar absolute -right-0.5 -top-0.5 flex size-6 items-center justify-center rounded-full bg-tinta text-white shadow-[0_2px_8px_rgba(27,38,35,0.25)] focus-visible:outline-3 focus-visible:outline-tinta sm:-right-1 sm:-top-1 sm:size-7 ${enIngreso ? "lg:hidden" : ""}`}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      )}
      {cargado && (
        <Panel
          abierto={abierto}
          origen={origen}
          alCerrar={() => {
            setAbierto(false);
            boton.current?.focus();
          }}
        />
      )}
    </>
  );
}
