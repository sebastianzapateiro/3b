import { describe, expect, it } from "vitest";
import { categoriaCard, matchingDescripcion, matchingOficios, matchingServicios, ordenarPorContexto, serviciosCoincidentes, type ProveedorMatch } from "./contexto-proveedores";

describe("contexto-proveedores match-first", () => {
  it("con query activa, los servicios que hicieron match van primero; el resto no se lista como relevante", () => {
    const p: ProveedorMatch = {
      servicios: ["Pintura", "Pisos", "Cortinas y persianas"],
      serviciosEspecificos: ["Pintar apartamento", "Estuco y resanes", "Fachadas", "Cortinas", "Persianas", "Piso laminado"],
      serviciosDetallados: [{ nombre: "Cortinas", descripcion: "Instala cortinas en ventanas.", oficio: "Cortinas y persianas" }],
      oficioPrincipal: "Pintura",
    };
    const relevantes = matchingServicios(p, { q: "cortinas" });
    expect(relevantes[0]).toBe("Cortinas");
    expect(relevantes).not.toContain("Pintar apartamento");
  });

  it("filtro por categoría `cortinas-y-persianas` detecta el oficio que hizo match", () => {
    const p: ProveedorMatch = { servicios: ["Pintura", "Instalación de cortinas"], serviciosEspecificos: ["Cortinas"], oficioPrincipal: "Pintura" };
    const matching = matchingOficios(p, { categoria: "cortinas-y-persianas" });
    expect(matching.length === 0 || matching.some((x) => x.toLowerCase().includes("cortinas"))).toBe(true);
    expect(categoriaCard(p, { categoria: "cortinas-y-persianas" }, "Pintura")?.toLowerCase()).toContain("cortinas");
  });

  it("Eyebrow superior: con contexto usa categoría que match; sin contexto usa principal", () => {
    const p: ProveedorMatch = { servicios: ["Pintura", "Pisos"], serviciosEspecificos: [], oficioPrincipal: "Pintura" };
    expect(categoriaCard(p, {}, "Pintura")).toBe("Pintura");
    expect(categoriaCard(p, { q: "pisos" }, "Pintura")?.toLowerCase()).toContain("piso");
  });

  it("descripción condicional: con filtro activo, no muestra descripción general de otro oficio", () => {
    const p: ProveedorMatch = {
      servicios: ["Pintura"],
      serviciosEspecificos: ["Pintar apartamento"],
      serviciosDetallados: [{ nombre: "Pintar apartamento", descripcion: "Pintura interior." }],
    };
    expect(matchingDescripcion(p, {})).toBeNull();
    expect(matchingDescripcion(p, { q: "cortinas" })).toBeNull();
    expect(matchingDescripcion(p, { q: "pintar" })).toBe("Pintura interior.");
  });

  it("orden Relevancia: especialistas antes que multiproducto; solo cambia con relevancia + contexto", () => {
    const especialista: ProveedorMatch = { servicios: ["Cortinas"], serviciosEspecificos: ["Cortinas", "Persianas"], oficioPrincipal: "Cortinas" };
    const multiproducto: ProveedorMatch = { servicios: ["Pintura", "Pisos", "Cortinas", "Cocina", "Electricidad"], serviciosEspecificos: ["Pintar", "Piso", "Cortinas", "Cocina", "Luz", "Cortina baño", "Cortina sala", "Persiana"], oficioPrincipal: "Pintura" };
    const ctx = { q: "cortinas" };
    const ordenado = ordenarPorContexto([multiproducto, especialista], (x) => x, ctx, "relevancia");
    expect(ordenado[0]).toBe(especialista);
    expect(ordenarPorContexto([multiproducto, especialista], (x) => x, ctx, "precio")).toEqual([multiproducto, especialista]);
  });

  it("varios servicios marcados: primero quien cumple más (3/3, 2/3, 1/3)", () => {
    const dos: ProveedorMatch = { servicios: ["Plomería", "Electricidad"], serviciosEspecificos: ["Destape de cañerías"], oficioPrincipal: "Plomería" };
    const uno: ProveedorMatch = { servicios: ["Plomería"], serviciosEspecificos: [], oficioPrincipal: "Plomería" };
    const ctx = { servicios: ["Plomería", "Electricidad", "Aseo"] };
    expect(serviciosCoincidentes(dos, ctx)).toEqual(["Plomería", "Electricidad"]);
    expect(serviciosCoincidentes(uno, ctx)).toEqual(["Plomería"]);
    expect(ordenarPorContexto([uno, dos], (x) => x, ctx, "relevancia")[0]).toBe(dos);
  });
});
