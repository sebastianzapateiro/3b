import { describe, expect, it } from "vitest";
import { expandirTokens, normalizarTexto, tokensBase } from "./busqueda-texto";

describe("búsqueda en lenguaje natural", () => {
  it("minúsculas, sin tildes, stop words, tokenización", () => {
    expect(normalizarTexto("Aseo de apartamento")).toBe("aseo de apartamento");
    expect(tokensBase("Aseo de apartamento")).toEqual(["aseo", "apartamento"]);
    expect(tokensBase("clases de inglés")).toEqual(["clases", "ingles"]);
    expect(tokensBase("arreglar fuga de agua")).toEqual(["arreglar", "fuga", "agua"]);
  });

  it("expansión por sinónimos locales + catálogo", () => {
    expect(expandirTokens("Aseo de apartamento")).toEqual(expect.arrayContaining(["aseo", "apartamento", "limpieza", "casa", "hogar", "oficina"]));
    expect(expandirTokens("plomero")).toEqual(expect.arrayContaining(["plomero", "plomeria", "tuberia", "fuga"]));
    expect(expandirTokens("persianas")).toEqual(expect.arrayContaining(["persianas", "cortinas"]));
    expect(expandirTokens("electrico")).toEqual(expect.arrayContaining(["electrico", "electricista", "electricidad"]));
  });
});
