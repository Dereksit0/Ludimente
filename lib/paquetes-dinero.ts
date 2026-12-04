import { calcularPagosPeriodo, type ModalidadPago } from "./paquetes";

/**
 * Dinero de los paquetes: lo que falta por cobrar y lo que ya venció.
 * Cobranza, Finanzas y el dashboard usan esta misma cuenta para no
 * contradecirse.
 */

export interface PaqueteConAbonado {
  precio_total: number;
  modalidad: ModalidadPago;
  fecha: string | null;
  fecha_inicio: string | null;
  fecha_corte: string | null;
  /** Fecha de creación (ISO con hora); se usa si el paquete no trae inicio. */
  created_at: string;
  /** Suma de los abonos registrados. */
  abonado: number;
}

const centavos = (n: number) => Math.round(n * 100) / 100;

/** Saldo del paquete y la parte de ese saldo que ya está vencida. */
export function saldoYVencido(p: PaqueteConAbonado, hoy: string) {
  const saldo = Math.max(centavos(Number(p.precio_total) - p.abonado), 0);
  const inicio = p.fecha_inicio ?? p.fecha ?? p.created_at.slice(0, 10);
  const vencido = calcularPagosPeriodo({
    precio: Number(p.precio_total),
    abonado: p.abonado,
    modalidad: p.modalidad,
    fechaInicio: inicio,
    fechaCorte: p.fecha_corte,
    hoy,
  })
    .filter((pago) => pago.estatus === "vencido")
    .reduce((s, pago) => s + (pago.monto - pago.cubierto), 0);
  return { saldo, vencido: centavos(vencido) };
}

/** Totales de una lista de paquetes. */
export function totalesPaquetes(lista: PaqueteConAbonado[], hoy: string) {
  let porCobrar = 0;
  let vencido = 0;
  let conVencido = 0;
  for (const p of lista) {
    const r = saldoYVencido(p, hoy);
    porCobrar += r.saldo;
    vencido += r.vencido;
    if (r.vencido > 0) conVencido += 1;
  }
  return { porCobrar: centavos(porCobrar), vencido: centavos(vencido), conVencido };
}
