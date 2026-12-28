import { describe, expect, it } from "vitest";
import { descripcionFicha } from "@/lib/ficha-seo";

const base = { nombre: "Compucampin", categorias: ["Programación y tecnología", "Computador y celular para adultos"], localidades: ["Usaquén", "Chapinero"] };

describe("descripcionFicha", () => {
  it("usa la presentación cuando dice algo", () => {
    const presentacion = "Reparo computadores y enseño a adultos mayores a usar el celular, con paciencia y a domicilio.";
    expect(descripcionFicha({ ...base, presentacion })).toBe(presentacion);
  });

  it("genera una frase si la presentación es solo un enlace", () => {
    const d = descripcionFicha({ ...base, presentacion: "https://www.compucampin.com/" });
    expect(d).not.toContain("http");
    expect(d).toContain("Compucampin ofrece");
    expect(d).toContain("Usaquén y Chapinero");
  });

  it("genera una frase si está vacía o es muy corta", () => {
    expect(descripcionFicha({ ...base, presentacion: null })).toContain("Compucampin ofrece");
    expect(descripcionFicha({ ...base, presentacion: "Hola" })).toContain("Compucampin ofrece");
  });

  it("con nombre y oficios largos no corta la frase generada", () => {
    const d = descripcionFicha({ ...base, nombre: "Gabriel David Diaz Castro", presentacion: "https://www.compucampin.com/" });
    expect(d.length).toBeLessThanOrEqual(155);
    expect(d.endsWith("por WhatsApp o llámalo.")).toBe(true);
  });

  it("no pasa de 155 caracteres", () => {
    expect(descripcionFicha({ ...base, presentacion: "a ".repeat(200) }).length).toBeLessThanOrEqual(155);
  });
});
