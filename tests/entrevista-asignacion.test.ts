import { describe, expect, it } from "vitest";

import { calcularNombreMenor, normalizarBusqueda } from "../lib/entrevista/asignacion";

describe("normalizarBusqueda", () => {
  it("quita acentos, mayúsculas y espacios repetidos", () => {
    expect(normalizarBusqueda("  María   JOSÉ  Pérez ")).toBe("maria jose perez");
  });
});

describe("calcularNombreMenor", () => {
  it("devuelve el nombre capturado sin espacios sobrantes", () => {
    expect(calcularNombreMenor({ alumno_nombre: "  Ana López " })).toBe("Ana López");
  });

  it("devuelve null si no hay nombre o está en blanco", () => {
    expect(calcularNombreMenor({})).toBeNull();
    expect(calcularNombreMenor({ alumno_nombre: "   " })).toBeNull();
  });

  it("ignora valores que no son texto", () => {
    expect(calcularNombreMenor({ alumno_nombre: ["x"] })).toBeNull();
  });
});
