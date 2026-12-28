"use client";

/**
 * B1 · Formulario del alta asistida (CU-51), para el equipo. Envía la Server Action sin recargar la página:
 * si hay un error de validación, lo muestra arriba y todo lo escrito sigue en su sitio (antes se redirigía con `?error=` y se perdía).
 * No usa `<form action>` porque React 19 vacía los campos al terminar la acción aunque devuelva un error.
 * Si sale bien, la acción misma redirige a la ficha del proveedor.
 */
import { useRef, useState, useTransition } from "react";
import { Aviso } from "@/components/admin/Ui";

export function FormularioAltaAsistida({
  accion,
  className,
  ok,
  errorInicial,
  children,
}: {
  accion: (datos: FormData) => Promise<{ error: string } | undefined>;
  className?: string;
  /** Mensaje de éxito que llega por la URL (`?ok=`). */
  ok?: string;
  /** Error que llega por la URL (`?error=`), p. ej. al reenviar una invitación. */
  errorInicial?: string;
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string>();
  const mostrado = error ?? errorInicial;
  const [enviando, iniciar] = useTransition();
  const aviso = useRef<HTMLDivElement>(null);

  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    // El botón pulsado lleva `accion` (publicar, invitar o borrador): se agrega a los datos.
    const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    iniciar(async () => {
      const r = await accion(datos);
      if (r?.error) {
        setError(r.error);
        aviso.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  return (
    <form onSubmit={alEnviar} aria-busy={enviando} className={className}>
      <div ref={aviso} className="basis-full empty:hidden">
        <Aviso ok={mostrado ? undefined : ok} error={mostrado} />
      </div>
      {children}
    </form>
  );
}
