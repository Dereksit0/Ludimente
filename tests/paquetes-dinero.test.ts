import { describe, expect, it } from "vitest";

import { saldoYVencido, totalesPaquetes, type PaqueteConAbonado } from "../lib/paquetes-dinero";

const base: PaqueteConAbonado = {
  precio_total: 3000,
  modalidad: "quincenal",
  fecha: "2026-10-01",
  fecha_inicio: "2026-10-01",
  fecha_corte: "2026-10-30",
  created_at: "2026-10-01T10:00:00Z",
  abonado: 0,
};

describe("saldoYVencido", () => {
  it("antes de vencer: todo es saldo, nada vencido", () => {
    expect(saldoYVencido({ ...base, abonado: 1500 }, "2026-10-10")).toEqual({ saldo: 1500, vencido: 0 });
  });

  it("con el primer pago sin cubrir ya hay vencido", () => {
    expect(saldoYVencido(base, "2026-10-10")).toEqual({ saldo: 3000, vencido: 1500 });
  });

  it("pasado el corte, el segundo pago también está vencido", () => {
    expect(saldoYVencido({ ...base, abonado: 1500 }, "2026-10-31")).toEqual({ saldo: 1500, vencido: 1500 });
  });

  it("pagado completo no debe nada", () => {
    expect(saldoYVencido({ ...base, abonado: 3000 }, "2026-12-01")).toEqual({ saldo: 0, vencido: 0 });
  });

  it("un abono parcial vencido solo reclama lo que falta", () => {
    expect(saldoYVencido({ ...base, abonado: 1000 }, "2026-10-10")).toEqual({ saldo: 2000, vencido: 500 });
  });

  it("un sobrepago no da saldo negativo", () => {
    expect(saldoYVencido({ ...base, abonado: 3500 }, "2026-10-10").saldo).toBe(0);
  });
});

describe("totalesPaquetes", () => {
  it("suma saldo, vencido y cuenta los paquetes con deuda vencida", () => {
    const lista = [
      { ...base, abonado: 1500 },
      { ...base, abonado: 0 },
      { ...base, abonado: 3000 },
    ];
    expect(totalesPaquetes(lista, "2026-10-10")).toEqual({ porCobrar: 4500, vencido: 1500, conVencido: 1 });
  });

  it("lista vacía = ceros", () => {
    expect(totalesPaquetes([], "2026-10-10")).toEqual({ porCobrar: 0, vencido: 0, conVencido: 0 });
  });
});
