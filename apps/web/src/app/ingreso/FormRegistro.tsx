"use client";
import Link from "next/link";
import { useState } from "react";
import { Aviso, botonPrincipal, campo, etiqueta } from "@/components/cuenta";
import { normalizarWhatsapp } from "@las3b/shared";
import { SelectorOficiosIngreso } from "@/components/panel/SelectorOficiosIngreso";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { enviarEvento } from "@/lib/analitica-eventos";

const casilla = "mt-0.5 size-5 flex-none accent-verde";

export function FormRegistro({ proveedor, oficios, alIngresar }: { proveedor: boolean; oficios: { id: string; nombre: string; slug: string; grupo: string }[]; alIngresar: () => void }) {
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviadoA, setEnviadoA] = useState("");

  async function registrar(e: React.FormEvent<HTMLFormElement>) {
    // Evento de sign-up: mÃ©todo email para registro tradicional, google para OAuth
    enviarEvento("sign_up", { method: proveedor ? "email" : "google" });
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const correo = String(datos.get("correo"));
    // El WhatsApp es lo primero que necesitamos de un proveedor: se pide y se guarda desde el registro.
    const whatsapp = proveedor ? normalizarWhatsapp(String(datos.get("whatsapp") ?? "")) : null;
    if (proveedor && !whatsapp) return setError("Escribe un WhatsApp vÃ¡lido, por ejemplo 300 123 4567.");
    // Los oficios del proveedor: con ellos queda creado su perfil y puede empezar a crear sus servicios.
    const oficiosElegidos = proveedor ? [...new Set(datos.getAll("categoria").map(String).filter(Boolean))] : [];
    if (proveedor && oficiosElegidos.length === 0) return setError("Elige al menos un oficio.");
    setCargando(true);
    setError("");
    // La clave la genera el servidor y nunca llega al navegador (regla 7).
    try {
      const res = await fetch("/api/v1/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: String(datos.get("nombre")).trim(),
          correo,
          whatsapp,
          oficios: proveedor ? oficiosElegidos : undefined,
          declaraMayorDeEdad: datos.get("mayorDeEdad") === "on",
          aceptaPoliticas: datos.get("politicas") === "on",
        }),
      });
      const respuesta: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Evento de error de registro
        enviarEvento("error_registro", { 
          error: respuesta.error || "unknown",
          metodo: proveedor ? "email" : "sistema"
        });
        return setError(respuesta.error || "No pudimos crear tu cuenta. Intenta de nuevo.");
      }
      // Un proveedor creÃ³ su cuenta: evento clave en GA4 (el registro de cliente, solo para calificar, no cuenta).
      if (proveedor) enviarEvento("registro_proveedor", { metodo: "correo" });
      setEnviadoA(correo);
    } catch (e) {
      // Evento de error de registro (fallo de red/esperado)
      enviarEvento("error_registro", { 
        error: e instanceof Error ? e.message : "unknown",
        metodo: proveedor ? "email" : "sistema"
      });
      setError("No pudimos crear tu cuenta. Revisa tu conexiÃ³n e intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  if (enviadoA) {
    return (
      <div className="flex flex-col gap-4">
        <Aviso tono="exito">
          Te enviamos un enlace a <b>{enviadoA}</b>. Ãbrelo para confirmar tu correo y luego ingresa{proveedor ? " como proveedor para completar tu perfil" : ""}.
        </Aviso>
        <p className="text-[15px] leading-normal text-tinta-2">Â¿No te llegÃ³? Revisa la carpeta de spam o intenta ingresar: te lo enviamos de nuevo.</p>
        <button type="button" onClick={alIngresar} className={botonPrincipal}>Ir a ingresar</button>
      </div>
    );
  }

  return (
    <form onSubmit={registrar} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className={etiqueta}>Nombre</label>
        <input id="nombre" name="nombre" autoComplete="name" placeholder={proveedor ? "Con el que te verÃ¡n los clientes" : "Como quieres que te vean en tus reseÃ±as"} required className={campo} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="correo" className={etiqueta}>Correo electrÃ³nico</label>
        <input id="correo" name="correo" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" required className={campo} />
      </div>
      {proveedor && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="whatsapp" className={etiqueta}>WhatsApp</label>
          <CampoWhatsapp id="whatsapp" className={campo} />
          <span className="text-sm text-gris">AquÃ­ te escriben los clientes y te avisamos de tu perfil.</span>
        </div>
      )}
      {proveedor && <SelectorOficiosIngreso oficios={oficios} elegidos={[]} porSlug />}
      {/* RF-19: casillas no premarcadas. */}
      <label className="mt-1 flex items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" name="mayorDeEdad" required className={casilla} />
        Declaro que soy mayor de edad.
      </label>
      <label className="flex items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" name="politicas" required className={casilla} />
        <span>
          Acepto los{" "}
          <Link href={proveedor ? "/terminos-proveedores" : "/terminos"} target="_blank" className="font-semibold text-verde underline">{proveedor ? "tÃ©rminos para proveedores" : "tÃ©rminos de uso"}</Link> y autorizo el{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold text-verde underline">tratamiento de mis datos personales</Link>.
        </span>
      </label>

      {error && <Aviso tono="error">{error}</Aviso>}
      <button type="submit" disabled={cargando} className={`mt-1.5 ${botonPrincipal}`}>
        {cargando ? "Creando cuentaâ€¦" : "Crear cuenta"}
      </button>
    </form>
  );
}
