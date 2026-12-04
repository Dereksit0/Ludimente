import { describe, expect, it } from "vitest";

import { avisosPaquete } from "../lib/portal/avisos";
import { calcularPagosPeriodo } from "../lib/paquetes";

function paquete(opts: { abonado: number; hoy: string; restantes?: number }) {
  const pagos = calcularPagosPeriodo({
    precio: 3000,
    abonado: opts.abonado,
    modalidad: "quincenal",
    fechaInicio: "2026-10-01",
    hoy: opts.hoy,
  });
  return {
    sesionesRestantes: opts.restantes ?? 10,
    vigente: true,
    fechaCorte: "2026-10-30",
    pagos,
  };
}

describe("avisosPaquete", () => {
  it("sin novedades no avisa nada", () => {
    expect(avisosPaquete(paquete({ abonado: 1500, hoy: "2026-10-10" }), "2026-10-10")).toEqual([]);
  });

  it("avisa cuando el segundo pago está por vencer", () => {
    const a = avisosPaquete(paquete({ abonado: 1500, hoy: "2026-10-28" }), "2026-10-28");
    expect(a.map((x) => x.tipo)).toEqual(["aviso", "aviso"]);
    expect(a[0].texto).toBe("Tu pago de $1,500.00 vence en 2 días (30 de octubre).");
  });

  it("avisa que vence hoy y mañana", () => {
    expect(avisosPaquete(paquete({ abonado: 1500, hoy: "2026-10-30" }), "2026-10-30")[0].texto).toContain("vence hoy");
    expect(avisosPaquete(paquete({ abonado: 1500, hoy: "2026-10-29" }), "2026-10-29")[0].texto).toContain("vence mañana");
  });

  it("un pago vencido es urgente y va primero", () => {
    const a = avisosPaquete(paquete({ abonado: 0, hoy: "2026-10-10" }), "2026-10-10");
    expect(a[0].tipo).toBe("urgente");
    expect(a[0].texto).toContain("vencido de $1,500.00");
  });

  it("el abono parcial solo reclama lo que falta", () => {
    const a = avisosPaquete(paquete({ abonado: 1000, hoy: "2026-10-10" }), "2026-10-10");
    expect(a[0].texto).toContain("$500.00");
  });

  it("avisa cuando quedan pocas sesiones", () => {
    const a = avisosPaquete(paquete({ abonado: 3000, hoy: "2026-10-10", restantes: 2 }), "2026-10-10");
    expect(a.map((x) => x.texto)).toEqual(["Te quedan 2 sesiones en tu paquete."]);
    const una = avisosPaquete(paquete({ abonado: 3000, hoy: "2026-10-10", restantes: 1 }), "2026-10-10");
    expect(una[0].texto).toBe("Te queda 1 sesión en tu paquete.");
  });

  it("no avisa nada de un periodo que ya terminó", () => {
    const p = { ...paquete({ abonado: 3000, hoy: "2026-11-20" }), vigente: false, sesionesRestantes: 1 };
    expect(avisosPaquete(p, "2026-11-20")).toEqual([]);
  });
});

describe("avisosPaquete · periodos anteriores", () => {
  it("avisa del saldo que quedó de meses anteriores", () => {
    const a = avisosPaquete({ ...paquete({ abonado: 3000, hoy: "2026-10-10" }), saldoAnterior: 1500 }, "2026-10-10");
    expect(a[0]).toEqual({
      tipo: "urgente",
      texto: "Tienes un saldo pendiente de $1,500.00 de periodos anteriores.",
    });
  });

  it("sin saldo anterior no agrega el aviso", () => {
    expect(avisosPaquete({ ...paquete({ abonado: 3000, hoy: "2026-10-10" }), saldoAnterior: 0 }, "2026-10-10")).toEqual([]);
  });
});
