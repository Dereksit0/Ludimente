import { describe, expect, it } from "vitest";

import { calcularPagosPeriodo, corteDelPeriodo, sumarDias } from "../lib/paquetes";

describe("corteDelPeriodo", () => {
  it("entra el 1 y corta el 30", () => {
    expect(corteDelPeriodo("2026-10-01")).toBe("2026-10-30");
  });

  it("cruza de mes sin recorrerse un día", () => {
    expect(corteDelPeriodo("2026-10-17")).toBe("2026-11-15");
    expect(sumarDias("2026-12-20", 15)).toBe("2027-01-04");
  });
});

describe("calcularPagosPeriodo", () => {
  const base = {
    precio: 3000,
    modalidad: "quincenal" as const,
    fechaInicio: "2026-10-01",
  };

  it("quincenal: dos pagos de la mitad, al ingreso y al corte", () => {
    const p = calcularPagosPeriodo({ ...base, abonado: 0, hoy: "2026-10-01" });
    expect(p.map((x) => x.monto)).toEqual([1500, 1500]);
    expect(p.map((x) => x.vence)).toEqual(["2026-10-01", "2026-10-30"]);
    expect(p.map((x) => x.estatus)).toEqual(["pendiente", "pendiente"]);
  });

  it("quincenal: lo abonado cubre primero el pago 1", () => {
    const p = calcularPagosPeriodo({ ...base, abonado: 1500, hoy: "2026-10-10" });
    expect(p.map((x) => x.estatus)).toEqual(["pagado", "pendiente"]);
  });

  it("quincenal: el segundo pago se marca vencido pasado el corte", () => {
    const p = calcularPagosPeriodo({ ...base, abonado: 1500, hoy: "2026-10-31" });
    expect(p.map((x) => x.estatus)).toEqual(["pagado", "vencido"]);
  });

  it("quincenal: un abono parcial queda como parcial", () => {
    const p = calcularPagosPeriodo({ ...base, abonado: 2000, hoy: "2026-10-10" });
    expect(p[1].cubierto).toBe(500);
    expect(p[1].estatus).toBe("parcial");
  });

  it("reparte sin perder centavos cuando la mitad no es exacta", () => {
    const p = calcularPagosPeriodo({
      ...base,
      precio: 1120.5,
      abonado: 0,
      hoy: "2026-10-01",
    });
    expect(p[0].monto + p[1].monto).toBeCloseTo(1120.5, 2);
  });

  it("mensual: un solo pago al ingreso", () => {
    const p = calcularPagosPeriodo({
      precio: 1120,
      abonado: 1120,
      modalidad: "mensual",
      fechaInicio: "2026-10-01",
      hoy: "2026-10-05",
    });
    expect(p).toHaveLength(1);
    expect(p[0].estatus).toBe("pagado");
  });
});
