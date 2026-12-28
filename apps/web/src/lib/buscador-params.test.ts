import { describe, expect, it } from "vitest";
import { alternarServicio, debeLimpiarTexto, limpiarServicios, paramsBuscador, quitarServicio, serviciosDesdeParams } from "@/lib/buscador-params";

/**
 * Buscador de /proveedores: limpiar la búsqueda con la «x» y selección múltiple de servicios.
 * Prueban la lógica pura de los parámetros (sin navegador).
 */
describe("buscador de /proveedores: parámetros", () => {
  const hidden = [
    { name: "insignia", value: "verificado" },
    { name: "insignia", value: "formalizado" },
    { name: "vista", value: "proveedores" },
  ];

  it("(a) limpiar el texto con la «x» quita `q` y conserva localidad, filtros y servicios", () => {
    const p = paramsBuscador({ q: "", zona: "suba", servicios: ["Plomería"], hidden });
    expect(p.get("q")).toBeNull();
    expect(p.get("localidad")).toBe("suba");
    expect(p.getAll("insignia")).toEqual(["verificado", "formalizado"]);
    expect(p.getAll("servicio")).toEqual(["Plomería"]);
    expect(p.get("vista")).toBe("proveedores");
    expect(debeLimpiarTexto("", "plomero")).toBe(true);
    expect(debeLimpiarTexto("", "")).toBe(false);
    expect(debeLimpiarTexto("plom", "plomero")).toBe(false);
  });

  it("(b) seleccionar varios servicios los escribe todos en `servicio`, sin repetir", () => {
    let s: string[] = [];
    s = alternarServicio(s, "Plomería");
    s = alternarServicio(s, "Electricidad");
    s = alternarServicio(s, "Plomería"); // desmarca
    s = alternarServicio(s, "Electricidad"); // desmarca
    s = alternarServicio(s, "Plomería");
    s = alternarServicio(s, "Electricidad");
    expect(s).toEqual(["Plomería", "Electricidad"]);
    const p = paramsBuscador({ q: "fuga", servicios: s });
    expect(p.getAll("servicio")).toEqual(["Plomería", "Electricidad"]);
    expect(p.get("q")).toBe("fuga");
    expect(serviciosDesdeParams(p)).toEqual(["Plomería", "Electricidad"]);
  });

  it("(c) quitar un solo chip deja los demás y actualiza la URL", () => {
    const seleccion = ["Plomería", "Electricidad", "Aseo y limpieza"];
    const resto = quitarServicio(seleccion, "Electricidad");
    expect(resto).toEqual(["Plomería", "Aseo y limpieza"]);
    const p = paramsBuscador({ servicios: resto, hidden });
    expect(p.getAll("servicio")).toEqual(["Plomería", "Aseo y limpieza"]);
  });

  it("la selección va como checkbox: alternar quita el mismo, sin importar mayúsculas ni espacios de más", () => {
    expect(alternarServicio(["Plomería"], "plomería")).toEqual([]);
    expect(alternarServicio(["Plomería"], "Plomerías")).toEqual(["Plomería", "Plomerías"]);
  });

  it("prioriza una sola vez, sin vacíos y con tope", () => {
    expect(limpiarServicios(["", "  ", "Plomería", " plomería ", null])).toEqual(["Plomería"]);
    expect(limpiarServicios(Array.from({ length: 20 }, (_, i) => `Servicio ${i}`))).toHaveLength(8);
  });

  it("una búsqueda nueva no arrastra `mostrar` (vuelve al primer lote) ni duplica `vista`", () => {
    const p = paramsBuscador({ base: new URLSearchParams("mostrar=24"), q: "plomero", hidden });
    expect(p.get("mostrar")).toBeNull();
    expect(p.getAll("vista")).toEqual(["proveedores"]);
  });
});
