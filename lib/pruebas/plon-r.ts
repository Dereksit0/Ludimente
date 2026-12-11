/**
 * PLON-R · Prueba de Lenguaje Oral de Navarra Revisada (3 a 5 años).
 *
 * La prueba se divide en dos momentos dentro del sistema:
 *   1) APLICACIÓN: la terapeuta aplica la prueba con su manual y captura la
 *      puntuación directa de cada área.
 *   2) RESULTADOS: del puntaje capturado se saca el nivel de cada área
 *      (Normal · Necesita mejorar · Retraso), la interpretación y las filas
 *      que se llevan al informe psicopedagógico.
 *
 * Importante: los puntos de corte (baremos) son del manual de la prueba y
 * NO vienen de fábrica. Se capturan una vez en «Baremos» y, mientras no
 * estén, el nivel se elige a mano. Nada de esto sustituye el juicio clínico.
 *
 * Funciones puras, sin dependencias de la app, para probarlas solas.
 */

export const PLON_R = "plon_r";
export const PLON_R_NOMBRE = "PLON-R · Prueba de Lenguaje Oral de Navarra Revisada";

/** Edades (años cumplidos) que cubre esta versión de la prueba en el sistema. */
export const EDADES_PLON_R = [3, 4, 5] as const;
export type EdadPlonR = (typeof EDADES_PLON_R)[number];

export type AreaPlonId = "fonologia" | "morfologia_sintaxis" | "contenido" | "uso";
export type AreaBaremoId = AreaPlonId | "total";

export interface AreaPlon {
  id: AreaPlonId;
  nombre: string;
  /** Dimensión del lenguaje a la que pertenece. */
  dimension: "Forma" | "Contenido" | "Uso";
  /** Qué observa esa área, en palabras de las familias. */
  descripcion: string;
}

export const AREAS_PLON_R: AreaPlon[] = [
  {
    id: "fonologia",
    nombre: "Fonología",
    dimension: "Forma",
    descripcion: "Cómo pronuncia los sonidos y las palabras.",
  },
  {
    id: "morfologia_sintaxis",
    nombre: "Morfología-sintaxis",
    dimension: "Forma",
    descripcion: "Cómo combina las palabras para armar frases.",
  },
  {
    id: "contenido",
    nombre: "Contenido",
    dimension: "Contenido",
    descripcion: "El vocabulario y los conceptos que conoce.",
  },
  {
    id: "uso",
    nombre: "Uso",
    dimension: "Uso",
    descripcion: "Cómo usa el lenguaje para comunicarse en situaciones cotidianas.",
  },
];

export type NivelPlon = "normal" | "necesita_mejorar" | "retraso";

export const NIVELES_PLON: { id: NivelPlon; etiqueta: string }[] = [
  { id: "normal", etiqueta: "Normal" },
  { id: "necesita_mejorar", etiqueta: "Necesita mejorar" },
  { id: "retraso", etiqueta: "Retraso" },
];

export function etiquetaNivel(n: NivelPlon): string {
  return NIVELES_PLON.find((x) => x.id === n)?.etiqueta ?? n;
}

/**
 * Puntos de corte de un área para una edad.
 * `retraso`: hasta esta puntuación (incluida) el nivel es «Retraso».
 * `mejorar`: hasta esta puntuación (incluida) es «Necesita mejorar».
 * Por encima de `mejorar` el nivel es «Normal».
 */
export interface Baremo {
  edad: number;
  area: AreaBaremoId;
  maxPuntos: number | null;
  corteRetraso: number | null;
  corteMejorar: number | null;
}

/** Lo que la terapeuta captura al aplicar la prueba. */
export interface DatosPlonR {
  /** Grupo de edad del baremo que se usa (3, 4 o 5). */
  edadGrupo: number;
  /** Puntuación directa por área (texto del campo; vacío = sin capturar). */
  puntos: Partial<Record<AreaPlonId, string>>;
  /** Nivel elegido a mano; manda sobre el calculado con baremos. */
  nivelManual: Partial<Record<AreaBaremoId, NivelPlon>>;
  /** Observaciones por área. */
  notas: Partial<Record<AreaPlonId, string>>;
}

export function datosPlonRVacios(edadGrupo: number): DatosPlonR {
  return { edadGrupo, puntos: {}, nivelManual: {}, notas: {} };
}

/** Lee lo guardado en jsonb sin confiar en su forma. */
export function leerDatosPlonR(crudo: unknown, edadPorDefecto: number): DatosPlonR {
  const base = datosPlonRVacios(edadPorDefecto);
  if (!crudo || typeof crudo !== "object") return base;
  const o = crudo as Record<string, unknown>;
  const mapa = (v: unknown): Record<string, string> => {
    const r: Record<string, string> = {};
    if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        if (typeof x === "string") r[k] = x;
        else if (typeof x === "number") r[k] = String(x);
      }
    }
    return r;
  };
  const niveles = mapa(o.nivelManual);
  const nivelManual: DatosPlonR["nivelManual"] = {};
  for (const [k, v] of Object.entries(niveles)) {
    if (NIVELES_PLON.some((n) => n.id === v)) {
      nivelManual[k as AreaBaremoId] = v as NivelPlon;
    }
  }
  return {
    edadGrupo: typeof o.edadGrupo === "number" ? o.edadGrupo : edadPorDefecto,
    puntos: mapa(o.puntos) as DatosPlonR["puntos"],
    nivelManual,
    notas: mapa(o.notas) as DatosPlonR["notas"],
  };
}

/** Años cumplidos a la fecha de aplicación (ambas en AAAA-MM-DD). */
export function edadEnAnios(nacimientoISO: string, fechaISO: string): number | null {
  const n = /^(\d{4})-(\d{2})-(\d{2})/.exec(nacimientoISO);
  const f = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaISO);
  if (!n || !f) return null;
  let anios = Number(f[1]) - Number(n[1]);
  if (Number(f[2]) < Number(n[2]) || (Number(f[2]) === Number(n[2]) && Number(f[3]) < Number(n[3]))) {
    anios -= 1;
  }
  return anios >= 0 ? anios : null;
}

/** Grupo de baremo sugerido para una edad; null si queda fuera de 3 a 5. */
export function grupoSugerido(edadAnios: number | null): EdadPlonR | null {
  return EDADES_PLON_R.find((e) => e === edadAnios) ?? null;
}

/** Convierte el texto de un campo a puntuación; null si está vacío o no es válido. */
export function aPuntuacion(texto: string | undefined): number | null {
  if (texto === undefined) return null;
  const t = texto.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Nivel que corresponde a una puntuación según el baremo; null si no hay baremo. */
export function clasificar(puntos: number | null, baremo: Baremo | undefined): NivelPlon | null {
  if (puntos === null || !baremo) return null;
  const { corteRetraso, corteMejorar } = baremo;
  if (corteRetraso === null && corteMejorar === null) return null;
  if (corteRetraso !== null && puntos <= corteRetraso) return "retraso";
  if (corteMejorar !== null && puntos <= corteMejorar) return "necesita_mejorar";
  return "normal";
}

export interface ResultadoArea {
  id: AreaBaremoId;
  nombre: string;
  dimension: AreaPlon["dimension"] | "Total";
  puntos: number | null;
  maxPuntos: number | null;
  nivel: NivelPlon | null;
  /** De dónde sale el nivel: baremo cargado, elegido a mano o sin definir. */
  origen: "baremo" | "manual" | null;
}

export interface ResultadoPlonR {
  edadGrupo: number;
  areas: ResultadoArea[];
  total: ResultadoArea;
  /** Hay al menos una puntuación capturada. */
  hayCaptura: boolean;
  /** Faltan baremos para esa edad (el nivel solo puede ser manual). */
  faltanBaremos: boolean;
}

function resultadoDe(
  id: AreaBaremoId,
  nombre: string,
  dimension: ResultadoArea["dimension"],
  puntos: number | null,
  datos: DatosPlonR,
  baremos: Baremo[],
): ResultadoArea {
  const baremo = baremos.find((b) => b.edad === datos.edadGrupo && b.area === id);
  const manual = datos.nivelManual[id] ?? null;
  const calculado = clasificar(puntos, baremo);
  return {
    id,
    nombre,
    dimension,
    puntos,
    maxPuntos: baremo?.maxPuntos ?? null,
    nivel: manual ?? calculado,
    origen: manual ? "manual" : calculado ? "baremo" : null,
  };
}

/** Del puntaje capturado a los resultados de la prueba. */
export function resultadosPlonR(datos: DatosPlonR, baremos: Baremo[]): ResultadoPlonR {
  const areas = AREAS_PLON_R.map((a) =>
    resultadoDe(a.id, a.nombre, a.dimension, aPuntuacion(datos.puntos[a.id]), datos, baremos),
  );
  const todas = areas.every((a) => a.puntos !== null);
  const suma = areas.reduce((acc, a) => acc + (a.puntos ?? 0), 0);
  const total = resultadoDe("total", "Puntuación total", "Total", todas ? suma : null, datos, baremos);
  return {
    edadGrupo: datos.edadGrupo,
    areas,
    total,
    hayCaptura: areas.some((a) => a.puntos !== null),
    faltanBaremos: !baremos.some(
      (b) => b.edad === datos.edadGrupo && (b.corteRetraso !== null || b.corteMejorar !== null),
    ),
  };
}

function formatoPuntos(a: ResultadoArea): string {
  if (a.puntos === null) return "Sin capturar";
  const p = Number.isInteger(a.puntos) ? String(a.puntos) : a.puntos.toFixed(1);
  return a.maxPuntos !== null ? `${p} de ${a.maxPuntos}` : p;
}

/** «12 de 20 · Normal», o solo el puntaje si aún no hay nivel. */
export function textoResultado(a: ResultadoArea): string {
  const puntos = formatoPuntos(a);
  return a.nivel ? `${puntos} · ${etiquetaNivel(a.nivel)}` : puntos;
}

const INTERPRETACION: Record<NivelPlon, string> = {
  normal: "se ubica dentro de lo esperado para su edad.",
  necesita_mejorar:
    "se ubica ligeramente por debajo de lo esperado para su edad; conviene reforzar y dar seguimiento.",
  retraso:
    "se ubica por debajo de lo esperado para su edad; se recomienda una valoración especializada de lenguaje.",
};

/** Frase de interpretación de un área; vacía si no hay nivel. */
export function interpretacionArea(a: ResultadoArea): string {
  if (!a.nivel) return "";
  const sujeto = a.id === "total" ? "El desempeño global en lenguaje oral" : `El área de ${a.nombre.toLowerCase()}`;
  return `${sujeto} ${INTERPRETACION[a.nivel]}`;
}

/** Párrafo breve con el panorama general; vacío si aún no hay niveles. */
export function resumenGeneral(r: ResultadoPlonR): string {
  const conNivel = r.areas.filter((a) => a.nivel);
  if (conNivel.length === 0) return "";
  const lista = (n: NivelPlon) => conNivel.filter((a) => a.nivel === n).map((a) => a.nombre.toLowerCase());
  const unir = (xs: string[]) =>
    xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
  const partes: string[] = [];
  const normal = lista("normal");
  const mejorar = lista("necesita_mejorar");
  const retraso = lista("retraso");
  if (normal.length) partes.push(`dentro de lo esperado en ${unir(normal)}`);
  if (mejorar.length) partes.push(`con necesidad de reforzar ${unir(mejorar)}`);
  if (retraso.length) partes.push(`por debajo de lo esperado en ${unir(retraso)}`);
  const pendientes = r.areas.length - conNivel.length;
  const cola = pendientes > 0 ? ` Faltan ${pendientes} área(s) por valorar.` : "";
  return `En el lenguaje oral se observa un desempeño ${partes.join("; ")}.${cola}`;
}

/** Aplicación mínima que necesita el informe para citar la prueba. */
export interface AplicacionParaInforme {
  fechaAplicacion: string;
  resultado: ResultadoPlonR;
}

/** Renglón de la tabla «Instrumentos y pruebas aplicadas». */
export function filaInstrumento(a: AplicacionParaInforme, formatoFecha: (iso: string) => string): string[] {
  return [
    PLON_R_NOMBRE,
    formatoFecha(a.fechaAplicacion),
    "Desarrollo del lenguaje oral: forma (fonología y morfología-sintaxis), contenido y uso.",
  ];
}

/** Renglones de «Resumen de resultados por área»: una fila por área con puntaje. */
export function filasResultados(a: AplicacionParaInforme): string[][] {
  const filas = [...a.resultado.areas, a.resultado.total]
    .filter((x) => x.puntos !== null)
    .map((x) => [
      "Comunicativo-lingüística",
      `PLON-R · ${x.nombre}`,
      textoResultado(x),
      interpretacionArea(x),
    ]);
  return filas;
}

/** Une filas nuevas a las existentes sin repetir las que ya estaban (por contenido). */
export function agregarSinRepetir(existentes: string[][], nuevas: string[][]): string[][] {
  const clave = (f: string[]) => f.map((c) => c.trim().toLowerCase()).join("|");
  const vistas = new Set(existentes.map(clave));
  const resultado = [...existentes];
  for (const f of nuevas) {
    if (!vistas.has(clave(f))) {
      vistas.add(clave(f));
      resultado.push(f);
    }
  }
  return resultado;
}
