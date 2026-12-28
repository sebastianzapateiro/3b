"use client";

/**
 * A0 · /ingreso: ingreso y registro de proveedores.
 * Escritorio: panel con foto a la izquierda y formulario a la derecha. Celular: franja con la foto arriba, registro limpio y ayuda asistida abajo.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Aviso, BotonSocial } from "@/components/cuenta";
import { EVENTO_ABRIR_AYUDA } from "@/lib/ayuda-inscripcion";
import { elegirTipo } from "./actions";
import { FormIngresar } from "./FormIngresar";
import { FormRegistro } from "./FormRegistro";

type Tipo = "cliente" | "proveedor";
type Aviso_ = "verificado" | "clave" | "enlace" | "oauth" | null;

const VISUAL: Record<Tipo, { foto: string; alt: string; titulo: string; puntos: string[]; acento: string; fondoAcento: string; tono: string }> = {
  cliente: {
    foto: "/fotos/hogar.jpg",
    alt: "Hogar con un arreglo terminado",
    titulo: "Encuentra proveedores de confianza en Bogotá",
    puntos: ["Proveedores verificados", "Reseñas reales", "Contacto directo por WhatsApp"],
    acento: "text-verde-vivo",
    fondoAcento: "bg-verde",
    tono: "from-tinta/85 via-tinta/55",
  },
  proveedor: {
    foto: "/fotos/servicios-varios.jpg",
    alt: "Persona trabajando en su oficio",
    titulo: "Haz que encuentren tu trabajo en LasTresB",
    puntos: [
      "Aparece en el directorio de servicios de Bogotá",
      "Muestra lo que haces y dónde trabajas",
      "Recibe contactos directos por WhatsApp",
      "Sin inscripción, comisiones ni mensualidades",
    ],
    acento: "text-verde-vivo",
    fondoAcento: "bg-verde",
    tono: "from-tinta/85 via-tinta/55",
  },
};

const AVISOS: Record<Exclude<Aviso_, null>, { tono: "exito" | "error"; texto: string }> = {
  verificado: { tono: "exito", texto: "Tu correo quedó confirmado. Ya puedes ingresar." },
  clave: { tono: "exito", texto: "Listo, cambiaste tu clave. Pide un enlace para ingresar." },
  enlace: { tono: "error", texto: "El enlace venció o ya se usó. Ingresa y te enviamos uno nuevo." },
  oauth: { tono: "error", texto: "No pudimos completar el ingreso. Intenta de nuevo o usa tu correo." },
};

export function IngresoClient({ destino, google, apple, aviso, oficios, tipo }: { destino: string; google: boolean; apple: boolean; aviso: Aviso_; oficios: { id: string; nombre: string; slug: string; grupo: string }[]; tipo: Tipo }) {
  const [modo, setModo] = useState<"ingresar" | "crear">(aviso ? "ingresar" : "crear");

  useEffect(() => {
    void elegirTipo(tipo);
  }, [tipo]);

  const v = VISUAL[tipo];
  const appleHabilitado = apple && process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET;

  function abrirAsistente() {
    window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_AYUDA, { detail: { origen: "ingreso_banner" } }));
  }

  return (
    <main className="grid min-h-[calc(100dvh-4.5rem)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1 lg:gap-4 lg:p-4">
      <aside className="relative h-32 min-w-0 overflow-hidden bg-tinta text-white sm:h-56 lg:sticky lg:top-24 lg:h-[calc(100dvh-7rem)] lg:self-start lg:rounded-[28px]" aria-label="Por qué LasTresB">
        <Image key={tipo} src={v.foto} alt={v.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        <div className={`absolute inset-0 bg-gradient-to-t ${v.tono} to-tinta/20`} />
        <div className="relative flex h-full flex-col justify-end gap-3 p-5 lg:justify-between lg:p-12">
          <span className="hidden gap-2.5 lg:flex" aria-hidden="true">
            <span className="h-2.5 flex-1 rounded-full bg-verde-vivo" />
            <span className="h-2.5 flex-1 rounded-full bg-ladrillo-claro" />
            <span className="h-2.5 flex-1 rounded-full bg-amarillo" />
          </span>
          <div className="flex max-w-[480px] flex-col gap-3 lg:gap-6">
            <p className="text-balance font-display text-[22px] font-extrabold leading-[1.1] tracking-[-0.5px] sm:text-[28px] lg:text-[44px] lg:tracking-[-1.2px]">{v.titulo}</p>
            <ul className="hidden flex-col gap-2 text-sm lg:flex">
              {v.puntos.map((p) => (
                <li key={p} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`flex size-5 flex-none items-center justify-center rounded-full ${v.fondoAcento} text-tinta`}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <section className="flex min-w-0 flex-col px-6 pb-28 pt-6 lg:items-center lg:justify-center lg:px-12 lg:py-12">
        <div className="flex w-full min-w-0 max-w-[420px] flex-col gap-5 self-center">
          {aviso && <Aviso tono={AVISOS[aviso].tono}>{AVISOS[aviso].texto}</Aviso>}

          <div className="flex flex-col gap-4">
            <h1 className="font-display text-[30px] font-extrabold leading-[1.1] tracking-[-1px]">
              {modo === "ingresar" ? "Hola de nuevo" : tipo === "cliente" ? "Crea tu cuenta" : "Registra tus servicios gratis"}
            </h1>

            {modo === "crear" ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModo("crear")}
                    className="flex h-13 min-w-0 flex-1 items-center justify-center rounded-campo bg-tinta px-3 text-sm font-semibold text-white sm:text-base"
                  >
                    Crear cuenta
                  </button>
                  {google && (
                    <div className="min-w-0 flex-1">
                      <BotonSocial proveedor="google" destino={destino} texto="Continuar con Google" />
                    </div>
                  )}
                </div>
                {appleHabilitado && <BotonSocial proveedor="apple" destino={destino} />}
                <button type="button" onClick={() => setModo("ingresar")} className="min-h-11 self-center text-sm font-semibold text-verde underline">
                  Ya tengo cuenta
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {google && <BotonSocial proveedor="google" destino={destino} />}
                {appleHabilitado && <BotonSocial proveedor="apple" destino={destino} />}
                <button type="button" onClick={() => setModo("crear")} className="min-h-11 self-center text-sm font-semibold text-verde underline">
                  Crear cuenta
                </button>
              </div>
            )}
          </div>

          {modo === "ingresar" ? <FormIngresar destino={destino} /> : <FormRegistro proveedor={tipo === "proveedor"} oficios={oficios} alIngresar={() => setModo("ingresar")} />}

          <p className="text-center text-sm leading-snug text-gris">
            {appleHabilitado
              ? "Con Google o Apple solo usamos tu nombre, correo y foto para crear la cuenta, y antes te pedimos confirmación."
              : "Con Google solo usamos tu nombre, correo y foto para crear tu cuenta. Consulta nuestra política de Datos personales."}
            {" "}<Link href="/privacidad" className="font-semibold text-verde underline">Datos personales</Link>
          </p>

          <button
            type="button"
            onClick={abrirAsistente}
            className="mt-2 mb-4 flex min-h-12 w-full items-center justify-center rounded-campo border border-borde-suave bg-piedra px-4 py-3 text-center text-sm font-semibold text-tinta hover:border-verde hover:text-verde lg:hidden"
          >
            Recibir ayuda de un asesor para mi inscripción como proveedor.
          </button>
        </div>
      </section>
    </main>
  );
}
