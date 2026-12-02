"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ReenviarVerificacion({ correo }: { correo: string }) {
  const [estado, setEstado] = useState<"idle" | "enviando" | "listo" | "error">("idle");
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={estado === "enviando" || estado === "listo"}
        className="rounded-[10px] border-[1.5px] border-borde-campo bg-white px-3 py-1.5 text-[13px] font-semibold text-tinta hover:text-verde disabled:opacity-60"
        onClick={async () => {
          setEstado("enviando");
          const { error } = await authClient.sendVerificationEmail({ email: correo, callbackURL: "/panel?bienvenida=1" });
          setEstado(error ? "error" : "listo");
        }}
      >
        {estado === "enviando" ? "Enviando…" : estado === "listo" ? "Correo enviado" : "Reenviar correo"}
      </button>
      {estado === "error" && <span className="text-[13px] text-ladrillo-oscuro">No pudimos enviarlo. Intenta de nuevo.</span>}
    </span>
  );
}