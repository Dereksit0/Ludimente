import { fechaLocal, hoyISO } from "./fechas";

export type ModalidadPago = "mensual" | "quincenal";

export const MODALIDAD_PAGO_OPCIONES: { value: ModalidadPago; label: string }[] = [
  { value: "mensual", label: "Mensual (un solo pago)" },
  { value: "quincenal", label: "Quincenal (dos pagos de la mitad)" },
];

/** El periodo dura 30 días contando el de ingreso: del 1 al 30. */
export const DIAS_PERIODO = 30;

/** Suma días a una fecha "yyyy-mm-dd" sin que la zona horaria la recorra. */
export function sumarDias(fechaISO: string, dias: number): string {
  const d = fechaLocal(fechaISO);
  d.setDate(d.getDate() + dias);
  return hoyISO(d);
}

/** Fecha de corte del periodo: ingreso + 29 días (entra el 1, corta el 30). */
export function corteDelPeriodo(fechaInicio: string): string {
  return sumarDias(fechaInicio, DIAS_PERIODO - 1);
}

/** Inicio y fin de un paquete asignado, aun si le faltan fechas guardadas. */
export function periodoDe(pp: {
  fecha_inicio: string | null;
  fecha_corte: string | null;
  fecha: string | null;
  created_at: string;
}): { inicio: string; fin: string } {
  const inicio = pp.fecha_inicio ?? pp.fecha ?? pp.created_at.slice(0, 10);
  return { inicio, fin: pp.fecha_corte ?? corteDelPeriodo(inicio) };
}

export type EstatusPagoPeriodo = "pagado" | "parcial" | "pendiente" | "vencido";

export interface PagoPeriodo {
  numero: number;
  monto: number;
  /** Fecha límite de este pago ("yyyy-mm-dd"). */
  vence: string;
  /** Cuánto de este pago ya está cubierto. */
  cubierto: number;
  estatus: EstatusPagoPeriodo;
}

const centavos = (n: number) => Math.round(n * 100) / 100;

/**
 * Pagos del periodo de un paquete. Mensual = un pago al ingreso; quincenal =
 * dos pagos iguales (el primero al ingreso y el segundo en el corte). Lo
 * abonado se aplica en orden: primero cubre el pago 1 y el resto el pago 2.
 */
export function calcularPagosPeriodo(opts: {
  precio: number;
  abonado: number;
  modalidad: ModalidadPago;
  fechaInicio: string;
  fechaCorte?: string | null;
  hoy?: string;
}): PagoPeriodo[] {
  const { precio, abonado, modalidad, fechaInicio } = opts;
  const hoy = opts.hoy ?? hoyISO();
  const corte = opts.fechaCorte ?? corteDelPeriodo(fechaInicio);

  const montos =
    modalidad === "quincenal"
      ? [centavos(precio / 2), centavos(precio - centavos(precio / 2))]
      : [centavos(precio)];
  const vencimientos = modalidad === "quincenal" ? [fechaInicio, corte] : [fechaInicio];

  let restante = Math.max(abonado, 0);
  return montos.map((monto, i) => {
    const cubierto = centavos(Math.min(restante, monto));
    restante = centavos(restante - cubierto);
    const vence = vencimientos[i];
    const liquidado = cubierto >= monto - 0.005;
    let estatus: EstatusPagoPeriodo;
    if (liquidado) estatus = "pagado";
    else if (vence < hoy) estatus = "vencido";
    else if (cubierto > 0) estatus = "parcial";
    else estatus = "pendiente";
    return { numero: i + 1, monto, vence, cubierto, estatus };
  });
}

export const ESTATUS_PAGO_PERIODO_LABEL: Record<EstatusPagoPeriodo, string> = {
  pagado: "Pagado",
  parcial: "Pago parcial",
  pendiente: "Pendiente",
  vencido: "Vencido",
};

export const ESTATUS_PAGO_PERIODO_CLASES: Record<EstatusPagoPeriodo, string> = {
  pagado: "bg-green-50 text-green-700",
  parcial: "bg-blue-50 text-blue-700",
  pendiente: "bg-yellow-50 text-yellow-700",
  vencido: "bg-red-50 text-red-600",
};
