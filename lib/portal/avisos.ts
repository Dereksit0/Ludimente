import { fechaLocal } from "../fechas";
import type { PagoPeriodo } from "../paquetes";

/**
 * Avisos que el portal le muestra a la familia sobre su paquete: pagos por
 * vencer o vencidos, sesiones que se acaban y fin del periodo. Se calculan
 * al abrir el portal (no se envían mensajes).
 */

export interface AvisoPortal {
  /** "urgente" = algo vencido; "aviso" = algo próximo. */
  tipo: "urgente" | "aviso";
  texto: string;
}

export interface PaqueteParaAvisos {
  sesionesRestantes: number;
  vigente: boolean;
  /** "yyyy-mm-dd" */
  fechaCorte: string;
  pagos: PagoPeriodo[];
  /** Lo que quedó sin pagar de periodos anteriores. */
  saldoAnterior?: number;
}

/** Días antes del vencimiento en que ya se avisa. */
const DIAS_DE_AVISO = 3;
/** Con tantas sesiones o menos se avisa que se acaba el paquete. */
const SESIONES_POR_ACABARSE = 2;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function diaLargo(iso: string): string {
  const d = fechaLocal(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
}

const mx = (n: number) =>
  `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

/** Días de diferencia entre dos fechas "yyyy-mm-dd" (positivo si `a` es posterior). */
function diasEntre(a: string, b: string): number {
  const ms = fechaLocal(a).getTime() - fechaLocal(b).getTime();
  return Math.round(ms / 86_400_000);
}

function cuando(dias: number): string {
  if (dias <= 0) return "vence hoy";
  if (dias === 1) return "vence mañana";
  return `vence en ${dias} días`;
}

export function avisosPaquete(p: PaqueteParaAvisos, hoy: string): AvisoPortal[] {
  const avisos: AvisoPortal[] = [];

  if ((p.saldoAnterior ?? 0) > 0) {
    avisos.push({
      tipo: "urgente",
      texto: `Tienes un saldo pendiente de ${mx(p.saldoAnterior!)} de periodos anteriores.`,
    });
  }

  for (const pago of p.pagos) {
    const falta = Math.round((pago.monto - pago.cubierto) * 100) / 100;
    if (pago.estatus === "vencido") {
      avisos.push({
        tipo: "urgente",
        texto: `Tienes un pago vencido de ${mx(falta)} (fecha límite: ${diaLargo(pago.vence)}).`,
      });
    } else if (pago.estatus !== "pagado") {
      const dias = diasEntre(pago.vence, hoy);
      if (dias >= 0 && dias <= DIAS_DE_AVISO) {
        avisos.push({
          tipo: "aviso",
          texto: `Tu pago de ${mx(falta)} ${cuando(dias)} (${diaLargo(pago.vence)}).`,
        });
      }
    }
  }

  if (p.vigente) {
    if (p.sesionesRestantes === 0) {
      avisos.push({
        tipo: "aviso",
        texto: "Ya usaste todas las sesiones de tu paquete de este periodo.",
      });
    } else if (p.sesionesRestantes <= SESIONES_POR_ACABARSE) {
      avisos.push({
        tipo: "aviso",
        texto: `Te ${p.sesionesRestantes === 1 ? "queda 1 sesión" : `quedan ${p.sesionesRestantes} sesiones`} en tu paquete.`,
      });
    }

    const diasAlCorte = diasEntre(p.fechaCorte, hoy);
    if (diasAlCorte >= 0 && diasAlCorte <= DIAS_DE_AVISO && p.sesionesRestantes > 0) {
      avisos.push({
        tipo: "aviso",
        texto: `Tu periodo termina el ${diaLargo(p.fechaCorte)}. Las sesiones que no uses no se acumulan al siguiente.`,
      });
    }
  }

  // Lo vencido primero.
  return avisos.sort((a, b) => Number(b.tipo === "urgente") - Number(a.tipo === "urgente"));
}
