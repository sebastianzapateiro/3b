import { describe, expect, it } from "vitest";
import { TELEFONO_DEMO, listadoDemoProveedores, listadoDemoServicios, modoDemo, telefonosDemo } from "@/lib/demo-listado";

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

/** La vista por defecto agrupa una tarjeta por proveedor (calidad antes que volumen) y los lotes salen estables. */
describe("listado demo agrupado de /proveedores", () => {
  it("servicios en relevancia: una tarjeta por proveedor, con serviciosMas y total de proveedores", () => {
    const r = listadoDemoServicios({ orden: "relevancia" }, 240);
    const slugs = r.items.map((s) => s.proveedor.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(r.total).toBe(slugs.length);
    expect(r.items.some((s) => (s.serviciosMas ?? 0) > 0)).toBe(true);
  });

  it("servicios en otro orden: no agrupa y el total cuenta servicios", () => {
    const r = listadoDemoServicios({ orden: "precio" }, 240);
    expect(r.items.length).toBeGreaterThan(24);
    expect(r.total).toBe(r.items.length);
  });

  it("proveedores: lista única por slug (sin tarjetas repetidas)", () => {
    const r = listadoDemoProveedores({ orden: "relevancia" }, 240);
    const slugs = r.items.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(r.total).toBe(slugs.length);
    expect(slugs.length).toBe(24);
  });

  it("el filtro de texto reduce los resultados", () => {
    const todo = listadoDemoServicios({ orden: "relevancia" }, 240).total;
    const filtrado = listadoDemoServicios({ q: "plomeria", orden: "relevancia" }, 240).total;
    expect(filtrado).toBeGreaterThan(0);
    expect(filtrado).toBeLessThan(todo);
  });
});
