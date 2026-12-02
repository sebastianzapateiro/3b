"use client";
import { useEffect, useId, useRef } from "react";

export function Cajon({ abierto, titulo, alCerrar, children }: { abierto: boolean; titulo: string; alCerrar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={alCerrar} onClick={(e) => e.target === ref.current && alCerrar()} className="fixed inset-auto bottom-0 left-0 right-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[24px] bg-white p-5 text-tinta shadow-[0_12px_40px_rgba(27,38,35,0.25)] backdrop:bg-black/30 sm:inset-0 sm:left-auto sm:h-full sm:max-h-none sm:w-[min(560px,100vw)] sm:rounded-none sm:rounded-l-[24px]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={id} className="font-display text-xl font-extrabold leading-tight">{titulo}</h2>
        <button type="button" onClick={alCerrar} aria-label="Cerrar" className="-mr-2 -mt-2 flex size-11 flex-none items-center justify-center rounded-full hover:bg-piedra"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      </div>
      {children}
    </dialog>
  );
}