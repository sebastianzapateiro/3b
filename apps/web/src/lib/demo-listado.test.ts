import { describe, expect, it } from "vitest";
import { TELEFONO_DEMO, modoDemo, telefonosDemo } from "@/lib/demo-listado";

/** Guardia de la vista de muestra: nunca en producción y con botón «Llamar» también en `?demo=1`. */
describe("vista de muestra de /proveedores", () => {
  it("nunca se activa en producción, ni con ?demo=1 ni sin base", () => {
    expect(modoDemo("1", false, true)).toBe(false);
    expect(modoDemo("1", false, false)).toBe(false);
    expect(modoDemo(undefined, false, false)).toBe(false);
  });

  it("en desarrollo se activa con ?demo=1 aunque haya base", () => {
    expect(modoDemo("1", true, true)).toBe(true);
  });

  it("en desarrollo sin base se activa sola, salvo con ?demo=0", () => {
    expect(modoDemo(undefined, true, false)).toBe(true);
    expect(modoDemo("0", true, false)).toBe(false);
  });

  it("en desarrollo con base y sin parámetro muestra datos reales", () => {
    expect(modoDemo(undefined, true, true)).toBe(false);
  });

  it("da un teléfono ficticio por slug, sin repetidos", () => {
    const telefonos = telefonosDemo(["demo-0", "demo-1", "demo-0"]);
    expect(telefonos).toEqual({ "demo-0": TELEFONO_DEMO, "demo-1": TELEFONO_DEMO });
    expect(TELEFONO_DEMO.startsWith("tel:+57")).toBe(true);
  });
});
