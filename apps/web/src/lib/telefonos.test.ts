import { describe, expect, it } from "vitest";
import { telefonoParaLlamar } from "@/lib/telefonos";

describe("Botón Llamar de las fichas de oficio", () => {
  it("acepta el número ya normalizado con +57", () => {
    expect(telefonoParaLlamar("+573001234567")).toBe("tel:+573001234567");
  });

  it("compone el indicativo cuando el número está guardado sin él", () => {
    expect(telefonoParaLlamar("300 123 4567")).toBe("tel:+573001234567");
  });

  it("no devuelve enlace cuando no hay WhatsApp", () => {
    expect(telefonoParaLlamar(null)).toBeNull();
    expect(telefonoParaLlamar("")).toBeNull();
  });
});
