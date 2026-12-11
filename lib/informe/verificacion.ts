/**
 * Verificación de que el informe se hace con la entrevista del paciente
 * correcto y con una entrevista al día.
 *
 *  · `compararConExpediente`: la entrevista guarda una copia del nombre y la
 *    fecha de nacimiento; si no coincide con el expediente, algo está mal.
 *  · `datosConExpediente`: la ficha de identificación del informe sale del
 *    expediente (fuente única), no de la copia de la entrevista.
 *  · `estadoOrigen`: compara el "sello" que guarda el informe (qué entrevista
 *    y de qué fecha) con la entrevista actual para avisar si cambió.
 *
 * Sin dependencias de la app: son funciones puras y se prueban solas.
 */

import {
  datosIniciales,
  type DatosEntrevista,
  type FuentePrecarga,
} from "../entrevista/esquema";

type PacienteExpediente = FuentePrecarga["paciente"];

export interface Diferencia {
  campo: "nombre" | "fecha_nacimiento";
  etiqueta: string;
  entrevista: string;
  expediente: string;
}

/** Sin acentos, en minúsculas y con espacios simples: "  José  Pérez" → "jose perez". */
function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function nombreExpediente(p: PacienteExpediente): string {
  return [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(" ").trim();
}

const texto = (d: DatosEntrevista, id: string) => {
  const v = d[id];
  return typeof v === "string" ? v.trim() : "";
};

/**
 * Diferencias entre la entrevista y el expediente. Un dato que la entrevista
 * no tiene capturado no cuenta como diferencia: solo se avisa cuando hay dos
 * valores distintos.
 */
export function compararConExpediente(
  datos: DatosEntrevista,
  paciente: PacienteExpediente,
): Diferencia[] {
  const diferencias: Diferencia[] = [];

  const nombreE = texto(datos, "alumno_nombre");
  const nombreP = nombreExpediente(paciente);
  if (nombreE && nombreP && normalizar(nombreE) !== normalizar(nombreP)) {
    diferencias.push({ campo: "nombre", etiqueta: "Nombre", entrevista: nombreE, expediente: nombreP });
  }

  const nacE = texto(datos, "alumno_nacimiento");
  const nacP = (paciente.fecha_nacimiento ?? "").trim();
  if (nacE && nacP && nacE !== nacP) {
    diferencias.push({
      campo: "fecha_nacimiento",
      etiqueta: "Fecha de nacimiento",
      entrevista: nacE,
      expediente: nacP,
    });
  }

  return diferencias;
}

/** Datos de la ficha que el informe toma siempre del expediente. */
const CAMPOS_DEL_EXPEDIENTE = [
  "alumno_nombre",
  "alumno_nacimiento",
  "alumno_sexo",
  "escuela",
  "grado",
  "turno",
] as const;

/**
 * Respuestas de la entrevista con la ficha del alumno tomada del expediente.
 * Si el expediente no tiene un dato, se queda el de la entrevista.
 */
export function datosConExpediente(
  datos: DatosEntrevista,
  paciente: PacienteExpediente,
): DatosEntrevista {
  const delExpediente = datosIniciales({ paciente, tutores: [] }, "");
  const resultado: DatosEntrevista = { ...datos };
  for (const campo of CAMPOS_DEL_EXPEDIENTE) {
    const valor = delExpediente[campo];
    if (valor !== undefined) resultado[campo] = valor;
  }
  return resultado;
}

// ─────────────────────────────────────────
// Sello de origen del informe
// ─────────────────────────────────────────

export type EstadoOrigen =
  /** El informe se generó antes de existir el sello: no se puede comprobar. */
  | "sin_sello"
  /** Se generó con la entrevista actual, sin cambios después. */
  | "vigente"
  /** La entrevista se modificó después de generar el informe. */
  | "desactualizado"
  /** El informe salió de otra entrevista (por ejemplo, la borraron y la rehicieron). */
  | "otra_entrevista"
  /** El informe tiene sello pero la entrevista ya no existe. */
  | "sin_entrevista";

export interface SelloInforme {
  entrevista_id?: string | null;
  entrevista_actualizada_at?: string | null;
}

export interface EntrevistaActual {
  id: string;
  updated_at?: string | null;
}

export function estadoOrigen(
  informe: SelloInforme,
  entrevista: EntrevistaActual | null | undefined,
): EstadoOrigen {
  if (!informe.entrevista_id && !informe.entrevista_actualizada_at) return "sin_sello";
  if (!entrevista) return "sin_entrevista";
  if (informe.entrevista_id && informe.entrevista_id !== entrevista.id) return "otra_entrevista";

  const sellada = Date.parse(informe.entrevista_actualizada_at ?? "");
  const actual = Date.parse(entrevista.updated_at ?? "");
  if (Number.isNaN(sellada) || Number.isNaN(actual)) return "vigente";
  return sellada === actual ? "vigente" : "desactualizado";
}

/** ¿Conviene confirmar antes de marcar como final o compartir? */
export const origenRequiereConfirmar = (e: EstadoOrigen): boolean =>
  e === "desactualizado" || e === "otra_entrevista" || e === "sin_entrevista";
