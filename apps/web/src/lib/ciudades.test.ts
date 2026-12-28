/** Ciudades: a qué ciudad pertenece una zona, ciudad principal del proveedor y el texto «zona, ciudad» de la ficha. */
import { describe, expect, it } from "vitest";
import { ciudadDeLocalidad, ciudadPrincipal, LOCALIDADES_BOGOTA, ZONAS_CARTAGENA } from "@las3b/shared";
import { zonaYCiudad } from "@/lib/ficha-seo";

describe("ciudades", () => {
  it("las zonas de Cartagena se reconocen por su slug y no chocan con Bogotá", () => {
    for (const z of ZONAS_CARTAGENA) expect(ciudadDeLocalidad(z.slug)).toBe("cartagena");
    for (const l of LOCALIDADES_BOGOTA) expect(ciudadDeLocalidad(l.slug)).toBe("bogota");
    const slugs = [...LOCALIDADES_BOGOTA, ...ZONAS_CARTAGENA].map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("la ciudad principal es la de la mayoría de zonas; Bogotá si empatan o no hay", () => {
    expect(ciudadPrincipal([])).toBe("bogota");
    expect(ciudadPrincipal(["cartagena"])).toBe("cartagena");
    expect(ciudadPrincipal(["cartagena", "bogota"])).toBe("bogota");
    expect(ciudadPrincipal(["cartagena", "cartagena", "bogota"])).toBe("cartagena");
  });

  it("la ficha dice la ciudad correcta", () => {
    expect(zonaYCiudad({ localidades: ["Suba", "Usaquén", "Bosa"] })).toBe("Suba y Usaquén, Bogotá");
    expect(zonaYCiudad({ localidades: ["Manga", "Crespo"], ciudad: "cartagena" })).toBe("Manga, Cartagena");
    expect(zonaYCiudad({ localidades: [], ciudad: "cartagena" })).toBe("Cartagena");
  });
});
