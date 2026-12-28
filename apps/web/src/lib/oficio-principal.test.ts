/** Oficio principal: el elegido manda; sin elegido (o si ya no es suyo), el primero alfabético. El principal va primero. */
import { describe, expect, it } from "vitest";
import { oficioPrincipal, ordenarOficios, rutaPrincipalProveedor } from "@las3b/shared";

const OFICIOS = ["Plomería", "Construcción y remodelación", "Pintura y acabados"];

describe("oficio principal", () => {
  it("sin elegido es el primero alfabético (la URL de siempre)", () => {
    expect(oficioPrincipal(OFICIOS)).toBe("Construcción y remodelación");
    expect(rutaPrincipalProveedor("alexander-sanchez", OFICIOS)).toBe("/alexander-sanchez/construccion-y-remodelacion");
  });

  it("el elegido manda en la URL principal", () => {
    expect(oficioPrincipal(OFICIOS, "Plomería")).toBe("Plomería");
    expect(rutaPrincipalProveedor("alexander-sanchez", OFICIOS, "Pintura y acabados")).toBe("/alexander-sanchez/pintura-y-acabados");
  });

  it("un elegido que ya no es suyo se ignora", () => {
    expect(oficioPrincipal(OFICIOS, "Electricidad")).toBe("Construcción y remodelación");
    expect(oficioPrincipal([], "Plomería")).toBeUndefined();
  });

  it("ordenarOficios pone el principal primero y respeta el resto", () => {
    expect(ordenarOficios(OFICIOS, "Pintura y acabados")).toEqual(["Pintura y acabados", "Plomería", "Construcción y remodelación"]);
    expect(ordenarOficios(OFICIOS)).toEqual(["Construcción y remodelación", "Plomería", "Pintura y acabados"]);
  });
});
