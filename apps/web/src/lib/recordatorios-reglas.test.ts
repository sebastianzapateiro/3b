/** B1 · Qué se le recuerda a cada proveedor y cómo sale el correo según esté publicado o en borrador. */
import { describe, expect, it } from "vitest";
import { completaTuPagina } from "./plantillas";
import { faltantes, type DatosRecordatorio } from "./recordatorios-reglas";

const completo: DatosRecordatorio = { estado: "aprobado", fotoPerfil: "https://x/f.webp", presentacion: "Hola", servicios: 1, localidades: 1, fotos: 3, identidad: false };
const correo = { nombre: "Andrea", nombrePublico: "Andrea <Plomería>", slug: "andrea", oficio: "Plomería", zonas: ["Suba"], fotoPerfil: null, faltan: ["Tu foto de perfil"] };

describe("recordatorio para completar la página", () => {
  it("publicado y completo: no se le escribe (la identidad no se pide ya publicado)", () => {
    expect(faltantes(completo)).toEqual([]);
  });
  it("borrador vacío: pide también servicios e identidad", () => {
    const f = faltantes({ ...completo, estado: "borrador", fotoPerfil: null, presentacion: " ", servicios: 0, localidades: 0, fotos: 0 });
    expect(f).toHaveLength(6);
  });
  it("publicado: enlaza la página y permite compartirla", () => {
    const m = completaTuPagina({ ...correo, publicada: true });
    expect(m.texto).toContain("/andrea");
    expect(m.html).toContain("https://wa.me/?text=");
  });
  it("borrador: no enlaza una página que todavía no existe", () => {
    const m = completaTuPagina({ ...correo, publicada: false });
    expect(m.texto).not.toContain("/andrea");
    expect(m.html).not.toContain("wa.me");
  });
  it("escapa el nombre en la vista previa", () => {
    expect(completaTuPagina({ ...correo, publicada: false }).html).toContain("Andrea &lt;Plomería&gt;");
  });
});
