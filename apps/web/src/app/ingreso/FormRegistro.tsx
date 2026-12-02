"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Aviso, botonPrincipal, campo, etiqueta } from "@/components/cuenta";
import { normalizarWhatsapp } from "@las3b/shared";
import { SelectorOficiosIngreso } from "@/components/panel/SelectorOficiosIngreso";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { enviarEvento } from "@/lib/analitica-eventos";

const casilla = "mt-0.5 size-5 flex-none accent-verde";

export function FormRegistro({ proveedor, oficios, alIngresar }: { proveedor: boolean; oficios: { id: string; nombre: string; slug: string; grupo: string }[]; alIngresar: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function registrar(e: React.FormEvent<HTMLFormElement>) {
    enviarEvento("sign_up", { method: proveedor ? "email" : "google" });
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const correo = String(datos.get("correo"));
    const whatsapp = proveedor ? normalizarWhatsapp(String(datos.get("whatsapp") ?? "")) : null;
    if (proveedor && !whatsapp) return setError("Escribe un WhatsApp válido, por ejemplo 300 123 4567.");
    const oficiosElegidos = proveedor ? [...new Set(datos.getAll("categoria").map(String).filter(Boolean))] : [];
    if (proveedor && oficiosElegidos.length === 0) return setError("Elige al menos un oficio.");
    setCargando(true);
    setError("");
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
      const respuesta: { error?: string; destino?: string } = await res.json().catch(() => ({}));
      if (!res.ok) {
        enviarEvento("error_registro", { error: respuesta.error || "unknown", metodo: proveedor ? "email" : "sistema" });
        return setError(respuesta.error || "No pudimos crear tu cuenta. Intenta de nuevo.");
      }
      if (proveedor) enviarEvento("registro_proveedor", { metodo: "correo" });
      // La sesión ya quedó iniciada por cookies: entramos directo a la vista interna del perfil.
      window.location.assign(respuesta.destino || "/panel?bienvenida=1");
      return;
    } catch (e) {
      enviarEvento("error_registro", { error: e instanceof Error ? e.message : "unknown", metodo: proveedor ? "email" : "sistema" });
      setError("No pudimos crear tu cuenta. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={registrar} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className={etiqueta}>Nombre</label>
        <input id="nombre" name="nombre" autoComplete="name" placeholder={proveedor ? "Con el que te verán los clientes" : "Como quieres que te vean en tus reseñas"} required className={campo} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="correo" className={etiqueta}>Correo electrónico</label>
        <input id="correo" name="correo" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" required className={campo} />
      </div>
      {proveedor && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="whatsapp" className={etiqueta}>WhatsApp</label>
          <CampoWhatsapp id="whatsapp" className={campo} />
          <span className="text-sm text-gris">Aquí te escriben los clientes y te avisamos de tu perfil.</span>
        </div>
      )}
      {proveedor && <SelectorOficiosIngreso oficios={oficios} elegidos={[]} porSlug />}
      <label className="mt-1 flex items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" name="mayorDeEdad" required className={casilla} />
        Declaro que soy mayor de edad.
      </label>
      <label className="flex items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" name="politicas" required className={casilla} />
        <span>
          Acepto los{" "}
          <Link href={proveedor ? "/terminos-proveedores" : "/terminos"} target="_blank" className="font-semibold text-verde underline">{proveedor ? "términos para proveedores" : "términos de uso"}</Link> y autorizo el{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold text-verde underline">tratamiento de mis datos personales</Link>.
        </span>
      </label>

      {error && <Aviso tono="error">{error}</Aviso>}
      <button type="submit" disabled={cargando} className={`mt-1.5 ${botonPrincipal}`}>
        {cargando ? "Creando cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}