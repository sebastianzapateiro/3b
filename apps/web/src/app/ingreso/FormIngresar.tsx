"use client";
/**
 * A0 · Ingreso sin clave: la persona escribe su correo y recibe un enlace de un solo uso (15 minutos).
 * La clave la genera el servidor al registrar y nadie la conoce; el equipo del backoffice sigue entrando por /admin/ingresar.
 */
import Link from "next/link";
import { useState } from "react";
import { Aviso, botonPrincipal, campo, etiqueta } from "@/components/cuenta";
import { authClient, mensajeDeError } from "@/lib/auth-client";

export function FormIngresar({ destino }: { destino: string }) {
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviadoA, setEnviadoA] = useState("");
  const listo = `/ingreso/listo?destino=${encodeURIComponent(destino)}`;

  async function pedirEnlace(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const correo = String(datos.get("correo") ?? "").trim();
    setCargando(true);
    setError("");
    const { error } = await authClient.signIn.magicLink({ email: correo, callbackURL: listo });
    setCargando(false);
    if (error) return setError(mensajeDeError(error));
    setEnviadoA(correo);
  }

  if (enviadoA) {
    return (
      <div className="flex flex-col gap-3.5">
        <Aviso tono="exito">
          Te enviamos un enlace a <strong>{enviadoA}</strong>. Ábrelo en los próximos 15 minutos para entrar. No necesitas clave.
        </Aviso>
        <button type="button" onClick={() => setEnviadoA("")} className="self-start text-sm font-semibold text-verde hover:text-verde-oscuro">
          Usar otro correo
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={pedirEnlace} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="correo" className={etiqueta}>Correo electrónico</label>
        <input id="correo" name="correo" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" required className={campo} />
        <p className="text-[13px] leading-normal text-gris">Te enviamos un enlace para entrar. Sin contraseñas que recordar.</p>
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
      <button type="submit" disabled={cargando} className={`mt-1.5 ${botonPrincipal}`}>
        {cargando ? "Enviando enlace…" : "Enviar enlace de ingreso"}
      </button>
      <p className="text-center text-[13px] text-gris">
        ¿Eres del equipo? <Link href="/admin/ingresar" className="font-semibold text-verde underline">Ingresa aquí</Link>
      </p>
    </form>
  );
}
