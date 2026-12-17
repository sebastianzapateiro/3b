"use client";

/** B1 · Botones del formulario de recordatorios: marcar una tanda y enviar (con confirmación y sin doble clic). */
import { useFormStatus } from "react-dom";
import { botonOscuro } from "@/components/admin/Ui";

export function BotonesRecordatorio({ maximo }: { maximo: number }) {
  const { pending } = useFormStatus();
  const casillas = (f: HTMLFormElement) => [...f.querySelectorAll<HTMLInputElement>("input[name='id']:not(:disabled)")];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={(e) => casillas(e.currentTarget.form!).forEach((c, i) => (c.checked = i < maximo))} className="flex min-h-11 items-center rounded-xl border-[1.5px] border-borde-campo bg-white px-4 text-sm font-semibold">
        Marcar los primeros {maximo}
      </button>
      <button
        type="submit"
        disabled={pending}
        onClick={(e) => {
          const n = casillas(e.currentTarget.form!).filter((c) => c.checked).length;
          if (n > 0 && !window.confirm(`Se enviará el correo a ${n} proveedor(es). ¿Continuar?`)) e.preventDefault();
        }}
        className={`${botonOscuro} disabled:opacity-60`}
      >
        {pending ? "Enviando…" : "Enviar recordatorio"}
      </button>
    </div>
  );
}
