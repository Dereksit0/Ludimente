import { describe, expect, it } from "vitest";

import { fechaLocal, hoyISO } from "../lib/fechas";

/**
 * Las columnas `date` llegan como "2026-08-16". Interpretarlas con
 * `new Date()` las pone en medianoche UTC y en México se leen un día antes:
 * ese era el bug de las notas de sesión.
 */
describe("fechaLocal", () => {
  it("respeta el día de una fecha sin hora", () => {
    const d = fechaLocal("2026-08-16");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(7); // agosto
    expect(d.getDate()).toBe(16);
  });

  it("no se recorre en el primer día del mes", () => {
    expect(fechaLocal("2026-01-01").getDate()).toBe(1);
    expect(fechaLocal("2026-01-01").getMonth()).toBe(0);
  });

  it("deja pasar los timestamps completos", () => {
    const iso = "2026-08-16T15:30:00.000Z";
    expect(fechaLocal(iso).getTime()).toBe(new Date(iso).getTime());
  });

  it("devuelve tal cual un Date", () => {
    const d = new Date(2026, 7, 16, 10, 0);
    expect(fechaLocal(d)).toBe(d);
  });
});

describe("hoyISO", () => {
  it("usa el día local, no el de UTC", () => {
    // 16 de agosto a las 8 de la noche: en UTC ya es 17, pero aquí sigue 16.
    const nocheEnMexico = new Date(2026, 7, 16, 20, 0, 0);
    expect(hoyISO(nocheEnMexico)).toBe("2026-08-16");
  });

  it("rellena mes y día con cero", () => {
    expect(hoyISO(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
