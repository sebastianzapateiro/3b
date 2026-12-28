/**
 * P2 · Parámetros de la hoja móvil de filtros y del selector «Ordenar» de `/proveedores` (CU-01).
 * Prueba que cambiar de zona, de vista o de orden conserve búsqueda y filtros.
 */
import { describe, expect, it } from "vitest";
import { VISTA_PROVEEDORES, VISTA_SERVICIOS, paramsConLocalidad, paramsDesdeValores, paramsSelectorOrden, type ValoresFiltros } from "@/lib/filtros";

const filtros: ValoresFiltros = { insignias: ["verificado"], cal: "4", visita: "", hoy: true, h24: false, tambien: ["suba"] };
const base = new URLSearchParams("q=plomero&localidad=suba&categoria=plomeria&servicio=Grifos&vista=servicios&orden=recientes&demo=1&mostrar=24");
// Tal como los arma la página antes de pasarlos al selector.
const baseSelector = paramsDesdeValores(filtros, base).toString();

describe("filtros de /proveedores: ubicación en la hoja móvil", () => {
  it("cambia de zona conservando búsqueda, categoría, servicios y filtros", () => {
    const p = paramsConLocalidad(filtros, base, "engativa");
    expect(p.get("localidad")).toBe("engativa");
    expect(p.get("q")).toBe("plomero");
    expect(p.get("categoria")).toBe("plomeria");
    expect(p.getAll("servicio")).toEqual(["Grifos"]);
    expect(p.getAll("insignia")).toEqual(["verificado"]);
    expect(p.get("cal")).toBe("4");
    expect(p.get("hoy")).toBe("1");
    expect(p.getAll("tambien")).toEqual(["suba"]);
    expect(p.get("demo")).toBe("1");
    expect(p.has("mostrar")).toBe(false);
  });

  it("quita la zona con «Todas las zonas» sin perder los demás filtros", () => {
    const p = paramsConLocalidad(filtros, base, "");
    expect(p.has("localidad")).toBe(false);
    expect(p.get("q")).toBe("plomero");
    expect(p.get("cal")).toBe("4");
  });
});

describe("selector «Ordenar» de /proveedores", () => {
  it("Proveedores cambia la vista sin borrar filtros ni orden previo", () => {
    const p = paramsSelectorOrden(baseSelector, VISTA_PROVEEDORES);
    expect(p.get("vista")).toBe("proveedores");
    expect(p.has("orden")).toBe(false);
    expect(p.get("localidad")).toBe("suba");
    expect(p.get("q")).toBe("plomero");
    expect(p.get("cal")).toBe("4");
    expect(p.has("mostrar")).toBe(false);
  });

  it("Servicios y un criterio de orden vuelven a la vista de servicios", () => {
    const proveedores = baseSelector.replace("vista=servicios", "vista=proveedores");
    const volver = paramsSelectorOrden(proveedores, VISTA_SERVICIOS);
    expect(volver.has("vista")).toBe(false);
    expect(volver.has("orden")).toBe(false);
    expect(volver.get("localidad")).toBe("suba");

    const ordenado = paramsSelectorOrden(proveedores, "precio");
    expect(ordenado.has("vista")).toBe(false);
    expect(ordenado.get("orden")).toBe("precio");
    expect(ordenado.get("q")).toBe("plomero");
    expect(ordenado.getAll("insignia")).toEqual(["verificado"]);

    const relevancia = paramsSelectorOrden(proveedores, "relevancia");
    expect(relevancia.has("vista")).toBe(false);
    expect(relevancia.has("orden")).toBe(false);
  });
});
