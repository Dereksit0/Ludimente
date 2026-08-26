import {
  differenceInMonths,
  differenceInYears,
  format,
  parseISO,
} from "date-fns";
import { es } from "date-fns/locale";

/** Convierte una fecha (Date | ISO string) a Date de forma segura. */
function aDate(fecha: Date | string): Date {
  return typeof fecha === "string" ? parseISO(fecha) : fecha;
}

/** Edad en años cumplidos a partir de la fecha de nacimiento. */
export function calcularEdad(fechaNacimiento: Date | string): number {
  return differenceInYears(new Date(), aDate(fechaNacimiento));
}

/** Edad legible: "7 años" o "8 meses" para menores de un año. */
export function edadLegible(fechaNacimiento: Date | string): string {
  const nacimiento = aDate(fechaNacimiento);
  const anios = differenceInYears(new Date(), nacimiento);
  if (anios >= 1) return `${anios} ${anios === 1 ? "año" : "años"}`;
  const meses = differenceInMonths(new Date(), nacimiento);
  return `${meses} ${meses === 1 ? "mes" : "meses"}`;
}

/** Formatea una fecha en español: "12 de marzo de 2026". */
export function fechaLarga(fecha: Date | string): string {
  return format(aDate(fecha), "d 'de' MMMM 'de' yyyy", { locale: es });
}

/** Formatea una fecha corta: "12 mar 2026". */
export function fechaCorta(fecha: Date | string): string {
  return format(aDate(fecha), "d MMM yyyy", { locale: es });
}

/** Formatea fecha y hora: "12 mar 2026, 3:45 p. m." */
export function fechaHora(fecha: Date | string): string {
  return format(aDate(fecha), "d MMM yyyy, h:mm a", { locale: es });
}

/**
 * Convierte una fecha "solo día" (columnas `date`, formato "2026-08-16") en
 * un Date del día correcto.
 *
 * `new Date("2026-08-16")` la interpreta como medianoche UTC, que en México
 * (UTC-6) cae el día anterior: por eso una nota guardada el 16 se veía como
 * 15. Aquí se arma como medianoche local, así que el día no se recorre.
 * Si viene un timestamp completo (con hora), se respeta tal cual.
 */
export function fechaLocal(fecha: Date | string): Date {
  if (fecha instanceof Date) return fecha;
  const soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (soloDia) {
    return new Date(
      Number(soloDia[1]),
      Number(soloDia[2]) - 1,
      Number(soloDia[3]),
    );
  }
  return new Date(fecha);
}

/**
 * Hoy en formato "YYYY-MM-DD" según la hora local.
 * `toISOString()` da la fecha en UTC: después de las 6 de la tarde en México
 * ya devuelve el día siguiente.
 */
export function hoyISO(fecha: Date = new Date()): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}
