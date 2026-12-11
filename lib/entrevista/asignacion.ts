/**
 * Utilidades puras para las entrevistas que todavía no tienen paciente.
 * Sin dependencias de la app para poder probarlas solas.
 */
import type { DatosEntrevista } from "./esquema";

/** Minúsculas, sin acentos ni espacios repetidos: para comparar nombres. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Nombre del menor capturado en la entrevista, o null si aún no se escribe. */
export function calcularNombreMenor(datos: DatosEntrevista): string | null {
  const v = datos.alumno_nombre;
  const nombre = typeof v === "string" ? v.trim() : "";
  return nombre === "" ? null : nombre;
}
