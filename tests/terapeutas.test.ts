import { describe, expect, it } from "vitest";

import { terapeutasDe, unirNombres } from "../lib/terapeutas";

describe("niños compartidos entre terapeutas", () => {
  it("junta al asignado y a los compartidos sin repetir", () => {
    expect(
      terapeutasDe({ psicologo_asignado_id: "a", terapeutas_compartidos: ["b", "a"] }),
    ).toEqual(["a", "b"]);
    expect(terapeutasDe({ psicologo_asignado_id: null })).toEqual([]);
  });

  it("une los nombres en español", () => {
    expect(unirNombres(["Susy"])).toBe("Susy");
    expect(unirNombres(["Susy", "Are"])).toBe("Susy y Are");
    expect(unirNombres(["Susy", "Are", "Ana"])).toBe("Susy, Are y Ana");
  });
});
