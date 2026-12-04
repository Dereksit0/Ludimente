/**
 * ENTREVISTA INICIAL A PADRES — definición estructurada.
 *
 * Es el mismo formato del consultorio (ficha de identificación, antecedentes
 * del desarrollo, ambiente familiar, historia médica y escolar), pero cada
 * dato se guarda por campo en vez de texto libre. Así el informe
 * psicopedagógico puede leer la entrevista sin adivinar.
 *
 * Sin dependencias de la app a propósito: son funciones puras y se prueban solas.
 */

export type Campo =
  | { id: string; tipo: "seccion"; label: string }
  | { id: string; tipo: "texto"; label: string; ancho?: "completo" }
  | { id: string; tipo: "fecha"; label: string }
  /** Edad calculada a partir de otra fecha del formulario. Solo lectura. */
  | { id: string; tipo: "edad"; label: string; deCampo: string }
  | { id: string; tipo: "area"; label: string }
  | { id: string; tipo: "opcion"; label: string; opciones: string[] }
  | { id: string; tipo: "si_no"; label: string }
  /** Varias casillas; con `otro` se agrega un campo "Otro" en `<id>_otro`. */
  | { id: string; tipo: "multi"; label: string; opciones: string[]; otro?: boolean }
  /** Casillas donde cada una lleva la edad a la que ocurrió. */
  | { id: string; tipo: "con_edad"; label: string; opciones: string[] };

export interface Paso {
  id: string;
  titulo: string;
  campos: Campo[];
}

/** Valor guardado por campo: texto, lista de opciones o {opción: edad}. */
export type Valor = string | string[] | Record<string, string>;
export type DatosEntrevista = Record<string, Valor>;

export type Sexo = "femenino" | "masculino" | "otro" | null | undefined;

export const SI_NO = ["Sí", "No"];

export const PASOS: Paso[] = [
  {
    id: "ficha",
    titulo: "Ficha de identificación",
    campos: [
      { id: "s_alumno", tipo: "seccion", label: "Datos {del alumno}" },
      { id: "alumno_nombre", tipo: "texto", label: "Nombre {del alumno}", ancho: "completo" },
      { id: "alumno_nacimiento", tipo: "fecha", label: "Fecha de nacimiento" },
      { id: "alumno_edad", tipo: "edad", label: "Edad", deCampo: "alumno_nacimiento" },
      { id: "alumno_sexo", tipo: "opcion", label: "Sexo", opciones: ["Femenino", "Masculino", "Otro"] },
      { id: "alumno_domicilio", tipo: "texto", label: "Domicilio", ancho: "completo" },
      { id: "escuela", tipo: "texto", label: "Nombre de la escuela", ancho: "completo" },
      { id: "grado", tipo: "texto", label: "Grado" },
      { id: "grupo", tipo: "texto", label: "Grupo" },
      { id: "turno", tipo: "opcion", label: "Turno", opciones: ["Matutino", "Vespertino", "Otro"] },
      { id: "ciclo_escolar", tipo: "texto", label: "Ciclo escolar pronto a cursar" },
      { id: "fecha_entrevista", tipo: "fecha", label: "Fecha de la entrevista" },

      { id: "s_madre", tipo: "seccion", label: "Datos de la madre" },
      { id: "madre_nombre", tipo: "texto", label: "Nombre de la madre", ancho: "completo" },
      { id: "madre_edad", tipo: "texto", label: "Edad" },
      { id: "madre_escolaridad", tipo: "texto", label: "Escolaridad" },
      { id: "madre_ocupacion", tipo: "texto", label: "Ocupación" },
      { id: "madre_tel", tipo: "texto", label: "Teléfono" },

      { id: "s_padre", tipo: "seccion", label: "Datos del padre" },
      { id: "padre_nombre", tipo: "texto", label: "Nombre del padre", ancho: "completo" },
      { id: "padre_edad", tipo: "texto", label: "Edad" },
      { id: "padre_escolaridad", tipo: "texto", label: "Escolaridad" },
      { id: "padre_ocupacion", tipo: "texto", label: "Ocupación" },
      { id: "padre_tel", tipo: "texto", label: "Teléfono" },
    ],
  },
  {
    id: "embarazo",
    titulo: "Embarazo y parto",
    campos: [
      { id: "s_embarazo", tipo: "seccion", label: "Embarazo" },
      { id: "emb_numero", tipo: "texto", label: "No. de embarazo de la madre" },
      { id: "emb_gesta", tipo: "texto", label: "No. de gesta" },
      { id: "emb_abortos", tipo: "si_no", label: "¿Hubo abortos?" },
      { id: "emb_aborto_causa", tipo: "texto", label: "Causa del aborto" },
      { id: "emb_planeado", tipo: "si_no", label: "¿Embarazo planeado?" },
      { id: "emb_actitud", tipo: "area", label: "Actitud de la familia ante el embarazo" },
      {
        id: "emb_evolucion",
        tipo: "multi",
        label: "Evolución del embarazo",
        opciones: ["Caídas", "Infecciones", "Problemas emocionales", "Intoxicaciones", "Amenaza de aborto"],
        otro: true,
      },
      { id: "emb_medicamento", tipo: "si_no", label: "¿Tomó algún medicamento durante el embarazo?" },
      { id: "emb_medicamento_cual", tipo: "texto", label: "¿Cuál?" },
      { id: "emb_prescripcion", tipo: "si_no", label: "¿Fue bajo prescripción médica?" },
      { id: "emb_alimentos", tipo: "texto", label: "Alimentos que comía durante el embarazo", ancho: "completo" },
      { id: "emb_semanas", tipo: "texto", label: "Término del embarazo (semanas)" },

      { id: "s_parto", tipo: "seccion", label: "Parto" },
      { id: "parto_lugar", tipo: "texto", label: "Lugar del parto", ancho: "completo" },
      { id: "parto_tipo", tipo: "opcion", label: "Tipo de parto", opciones: ["Normal", "Cesárea"] },
      { id: "parto_anestesia", tipo: "opcion", label: "Método de anestesia", opciones: ["General", "Bloqueo", "Ninguna"] },
      { id: "parto_complicaciones", tipo: "area", label: "Complicaciones durante el parto" },
      { id: "parto_peso", tipo: "texto", label: "Peso (kg)" },
      { id: "parto_talla", tipo: "texto", label: "Talla (cm)" },
      { id: "parto_apgar", tipo: "texto", label: "Apgar" },
      { id: "parto_coloracion", tipo: "texto", label: "Coloración" },
    ],
  },
  {
    id: "desarrollo",
    titulo: "Desarrollo",
    campos: [
      { id: "s_alimentacion", tipo: "seccion", label: "Alimentación" },
      { id: "alim_pecho", tipo: "si_no", label: "¿Tomó pecho?" },
      { id: "alim_pecho_hasta", tipo: "texto", label: "¿Hasta qué edad?" },
      { id: "alim_suplemento", tipo: "si_no", label: "¿Tomó suplemento o fórmula?" },
      { id: "alim_suplemento_hasta", tipo: "texto", label: "¿Hasta qué edad?" },
      { id: "alim_problemas", tipo: "si_no", label: "¿Hubo problemas de alimentación?" },
      { id: "alim_problemas_detalle", tipo: "texto", label: "¿Cuáles?", ancho: "completo" },

      { id: "s_motricidad", tipo: "seccion", label: "Motricidad y control de esfínteres · edad en la que…" },
      { id: "mot_cabeza", tipo: "texto", label: "Sostuvo la cabeza" },
      { id: "mot_sento", tipo: "texto", label: "Se sentó" },
      { id: "mot_gateo", tipo: "texto", label: "Gateó" },
      { id: "mot_camino", tipo: "texto", label: "Caminó solo" },
      { id: "mot_esfinteres", tipo: "texto", label: "Controló esfínteres" },

      { id: "s_lenguaje", tipo: "seccion", label: "Lenguaje · edad en la que…" },
      { id: "len_balbuceo", tipo: "texto", label: "Emitió sus primeros balbuceos" },
      { id: "len_palabras", tipo: "texto", label: "Pronunció sus primeras palabras" },
      { id: "len_frases", tipo: "texto", label: "Pronunció sus primeras frases" },
      { id: "len_actual", tipo: "area", label: "Describa el lenguaje actual {del niño}" },
      {
        id: "len_entiende",
        tipo: "opcion",
        label: "¿Se da a entender con las demás personas?",
        opciones: ["Sí", "A su manera", "No"],
      },
    ],
  },
  {
    id: "familia",
    titulo: "Ambiente familiar",
    campos: [
      {
        id: "fam_estructura",
        tipo: "opcion",
        label: "Estructura de la pareja",
        opciones: ["Casados", "Unión libre", "Separados", "Divorciados", "Madre soltera", "Viuda(o)"],
      },
      { id: "fam_vive_con", tipo: "texto", label: "¿Con quién vive {el niño}?", ancho: "completo" },
      { id: "rel_madre", tipo: "area", label: "Relación madre-{hijo}" },
      { id: "rel_padre", tipo: "area", label: "Relación padre-{hijo}" },
      { id: "rel_hermanos", tipo: "area", label: "Relación entre hermanos" },
      { id: "rel_externos", tipo: "area", label: "Relación con personas ajenas a la familia" },
      { id: "fam_cuidador", tipo: "texto", label: "¿Quién se hace cargo {del niño} en casa?", ancho: "completo" },
      {
        id: "fam_hechos",
        tipo: "area",
        label: "Hechos significativos que hayan afectado su desarrollo emocional (muerte, accidente, enfermedades, cambio de casa…)",
      },
      { id: "fam_actividades", tipo: "area", label: "Actividades más frecuentes y tiempo que conviven juntos" },
      { id: "fam_sostiene", tipo: "texto", label: "¿Quién sostiene económicamente a la familia?", ancho: "completo" },
      { id: "fam_ingreso", tipo: "texto", label: "Ingreso mensual aproximado" },

      { id: "s_vivienda", tipo: "seccion", label: "Vivienda" },
      { id: "viv_tipo", tipo: "opcion", label: "Casa", opciones: ["Propia", "Rentada", "Prestada"] },
      {
        id: "viv_servicios",
        tipo: "multi",
        label: "Servicios con los que cuenta",
        opciones: ["Agua", "Luz", "Drenaje", "Calle pavimentada"],
      },
      { id: "viv_estructura", tipo: "texto", label: "Estructura de la casa (pisos, fachada, habitaciones…)", ancho: "completo" },
    ],
  },
  {
    id: "vida",
    titulo: "Vida diaria",
    campos: [
      { id: "dia_libre", tipo: "area", label: "Actividades {del niño} en sus tiempos libres" },
      { id: "dia_gustos", tipo: "area", label: "Qué le gusta" },
      { id: "dia_desagrados", tipo: "area", label: "Qué le desagrada" },

      { id: "s_sueno", tipo: "seccion", label: "Sueño" },
      { id: "sueno_horario", tipo: "texto", label: "Horario de sueño" },
      { id: "sueno_horas", tipo: "texto", label: "Horas que duerme" },
      { id: "sueno_donde", tipo: "opcion", label: "Duerme en", opciones: ["Cama independiente", "Cama compartida"] },
      { id: "sueno_con", tipo: "texto", label: "¿Con quién?" },
      { id: "sueno_tranquilo", tipo: "si_no", label: "¿Duerme tranquilo?" },
      {
        id: "sueno_problemas",
        tipo: "multi",
        label: "¿Cómo duerme?",
        opciones: ["Necesita luz para dormir", "Sonambulismo", "Rechina los dientes", "Pesadillas"],
        otro: true,
      },

      { id: "s_conducta", tipo: "seccion", label: "Autonomía y conducta" },
      { id: "dia_independencia", tipo: "area", label: "Actividades que logra realizar de manera independiente" },
      {
        id: "conductas",
        tipo: "multi",
        label: "Conductas que ha presentado con cierta frecuencia",
        opciones: [
          "Berrinches",
          "Llanto excesivo",
          "Agresividad",
          "Incontinencia intestinal",
          "Masturbación",
          "Rechaza los alimentos",
          "Se orina en la cama",
          "Succión del pulgar",
        ],
        otro: true,
      },
      { id: "conductas_detalle", tipo: "area", label: "¿Cuándo ocurren? (por ejemplo, cuando está ansioso o hiperactivo)" },
      { id: "conductas_actitud", tipo: "area", label: "Actitud asumida por los padres ante estas conductas" },
      { id: "dia_hogar", tipo: "area", label: "Actividades del hogar que realiza" },
      { id: "dia_descripcion", tipo: "area", label: "Describa a su {hijo}" },
    ],
  },
  {
    id: "salud",
    titulo: "Salud y antecedentes",
    campos: [
      { id: "s_heredo", tipo: "seccion", label: "Antecedentes heredo-familiares" },
      {
        id: "hered",
        tipo: "multi",
        label: "En la familia existe…",
        opciones: [
          "Alcoholismo",
          "Fármaco-dependencia",
          "Epilepsia",
          "Condición mental",
          "Diabetes",
          "Enfermedades venéreas",
          "Hipoacusia",
          "Hipertensión",
          "Enfermedades emocionales",
          "Problemas de lenguaje",
        ],
        otro: true,
      },
      { id: "hered_detalle", tipo: "area", label: "¿Quién lo padece? (parentesco)" },

      { id: "s_medica", tipo: "seccion", label: "Historia médica" },
      { id: "med_vacunas", tipo: "si_no", label: "¿Tiene todas las vacunas?" },
      { id: "med_operaciones", tipo: "si_no", label: "¿Se le ha realizado alguna operación?" },
      { id: "med_operacion_detalle", tipo: "texto", label: "¿Cuál y a qué edad?", ancho: "completo" },
      {
        id: "med_padecimientos",
        tipo: "con_edad",
        label: "Padecimientos que ha sufrido {el niño} (marca y anota la edad)",
        opciones: [
          "Convulsiones",
          "Problemas de audición",
          "Dolores de cabeza",
          "Problemas de ojos y oídos",
          "Problemas de garganta",
          "Fiebres altas",
          "Problemas del corazón",
          "Deficiencias pulmonares",
          "Bronquitis",
          "Hernias",
          "Diarreas",
          "Alergia a los alimentos",
          "Problemas de obesidad",
          "Bajo peso",
          "Anemia",
        ],
      },
      { id: "med_otros", tipo: "area", label: "Otros padecimientos o notas médicas" },
    ],
  },
  {
    id: "escuela",
    titulo: "Historia escolar",
    campos: [
      { id: "esc_inicio", tipo: "texto", label: "Edad en que inició su vida escolar" },
      { id: "esc_pre_anios", tipo: "texto", label: "Años cursados en preescolar" },
      { id: "esc_pre_dificultades", tipo: "area", label: "Dificultades en preescolar" },
      { id: "esc_pre_logros", tipo: "area", label: "Logros en preescolar" },
      { id: "esc_pre_maestros", tipo: "texto", label: "Relación con maestros de preescolar" },
      { id: "esc_pre_companeros", tipo: "texto", label: "Relación con compañeros de preescolar" },
      { id: "esc_prim_anios", tipo: "texto", label: "Años cursados en primaria" },
      { id: "esc_prim_dificultades", tipo: "area", label: "Dificultades en primaria" },
      { id: "esc_prim_logros", tipo: "area", label: "Logros en primaria" },
      { id: "esc_prim_maestros", tipo: "texto", label: "Relación con maestros de primaria" },
      { id: "esc_faltas", tipo: "si_no", label: "¿Falta con frecuencia a clases?" },
      { id: "esc_faltas_porque", tipo: "texto", label: "¿Por qué?", ancho: "completo" },
      { id: "esc_interes", tipo: "opcion", label: "¿Muestra interés por la escuela?", opciones: ["Sí", "No", "A veces"] },
      { id: "esc_reprobado", tipo: "si_no", label: "¿Ha reprobado algún grado?" },
      { id: "esc_reprobado_detalle", tipo: "texto", label: "¿Cuál y por qué?", ancho: "completo" },
      { id: "esc_aprovechamiento", tipo: "area", label: "¿Cómo considera el nivel de aprovechamiento de su {hijo} en la escuela?" },
      { id: "esc_soluciones", tipo: "area", label: "¿Qué intentos de solución ha llevado a cabo para atender las dificultades?" },
      { id: "esc_tareas", tipo: "texto", label: "¿Quién ayuda a resolver las tareas?", ancho: "completo" },
    ],
  },
  {
    id: "cierre",
    titulo: "Observaciones y firmas",
    campos: [
      { id: "observaciones", tipo: "area", label: "Observaciones generales" },
      { id: "aplico", tipo: "texto", label: "Aplicada por", ancho: "completo" },
      { id: "informante", tipo: "texto", label: "Nombre de quien responde (madre, padre o tutor)", ancho: "completo" },
    ],
  },
];

// ─────────────────────────────────────────
// Helpers puros
// ─────────────────────────────────────────

/**
 * Cambia los marcadores según el sexo del paciente: {niño} → niño/niña,
 * {el niño} → el niño/la niña, {del niño} → del niño/de la niña, y lo mismo
 * con {hijo}/{alumno}. Sin dato de sexo se usa el masculino genérico del
 * formato original.
 */
export function etiqueta(texto: string, sexo: Sexo): string {
  const f = sexo === "femenino";
  return texto
    .replace(/{del niño}/g, f ? "de la niña" : "del niño")
    .replace(/{el niño}/g, f ? "la niña" : "el niño")
    .replace(/{niño}/g, f ? "niña" : "niño")
    .replace(/{hijo}/g, f ? "hija" : "hijo")
    .replace(/{del alumno}/g, f ? "de la alumna" : "del alumno");
}

/** Edad legible ("9 años 10 meses") a partir de una fecha "yyyy-mm-dd". */
export function edadDesde(fechaISO: string, hoy: Date = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaISO);
  if (!m) return "";
  const nacio = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (nacio.getTime() > hoy.getTime()) return "";
  let meses =
    (hoy.getFullYear() - nacio.getFullYear()) * 12 +
    (hoy.getMonth() - nacio.getMonth());
  if (hoy.getDate() < nacio.getDate()) meses -= 1;
  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const a = `${anios} ${anios === 1 ? "año" : "años"}`;
  const r = `${resto} ${resto === 1 ? "mes" : "meses"}`;
  if (anios === 0) return r;
  return resto === 0 ? a : `${a} ${r}`;
}

export function texto(datos: DatosEntrevista, id: string): string {
  const v = datos[id];
  return typeof v === "string" ? v : "";
}

export function lista(datos: DatosEntrevista, id: string): string[] {
  const v = datos[id];
  return Array.isArray(v) ? v : [];
}

export function conEdad(datos: DatosEntrevista, id: string): Record<string, string> {
  const v = datos[id];
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}

/** Datos mínimos del expediente con los que se precarga la entrevista. */
export interface FuentePrecarga {
  paciente: {
    nombre: string;
    apellido_paterno: string;
    apellido_materno?: string | null;
    fecha_nacimiento: string;
    sexo?: Sexo;
    escuela?: string | null;
    grado_escolar?: string | null;
    turno_escolar?: "matutino" | "vespertino" | "otro" | null;
  };
  tutores: {
    parentesco: string;
    nombre_completo: string;
    telefono_principal: string;
    ocupacion?: string | null;
    nivel_estudios?: string | null;
  }[];
}

const SEXO_LABEL = { femenino: "Femenino", masculino: "Masculino", otro: "Otro" } as const;
const TURNO_LABEL = { matutino: "Matutino", vespertino: "Vespertino", otro: "Otro" } as const;

/** Respuestas iniciales tomadas del expediente (solo lo que ya se sabe). */
export function datosIniciales(
  { paciente: p, tutores }: FuentePrecarga,
  hoyISO: string,
): DatosEntrevista {
  const d: DatosEntrevista = {};
  const poner = (id: string, v: string | null | undefined) => {
    if (v && v.trim()) d[id] = v.trim();
  };

  poner(
    "alumno_nombre",
    [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(" "),
  );
  poner("alumno_nacimiento", p.fecha_nacimiento);
  if (p.sexo) d.alumno_sexo = SEXO_LABEL[p.sexo];
  poner("escuela", p.escuela);
  poner("grado", p.grado_escolar);
  if (p.turno_escolar) d.turno = TURNO_LABEL[p.turno_escolar];
  d.fecha_entrevista = hoyISO;

  for (const [parentesco, prefijo] of [
    ["Madre", "madre"],
    ["Padre", "padre"],
  ] as const) {
    const t = tutores.find((x) => x.parentesco === parentesco);
    if (!t) continue;
    poner(`${prefijo}_nombre`, t.nombre_completo);
    poner(`${prefijo}_tel`, t.telefono_principal);
    poner(`${prefijo}_ocupacion`, t.ocupacion);
    poner(`${prefijo}_escolaridad`, t.nivel_estudios);
  }
  return d;
}

/** ¿Este campo cuenta como pregunta que se responde? */
function esPregunta(c: Campo): boolean {
  return c.tipo !== "seccion" && c.tipo !== "edad";
}

function estaRespondido(c: Campo, datos: DatosEntrevista): boolean {
  switch (c.tipo) {
    case "multi":
      return lista(datos, c.id).length > 0 || texto(datos, `${c.id}_otro`).trim() !== "";
    case "con_edad":
      return Object.keys(conEdad(datos, c.id)).length > 0;
    case "seccion":
    case "edad":
      return false;
    default:
      return texto(datos, c.id).trim() !== "";
  }
}

/** Avance de un paso: cuántas preguntas tienen respuesta. */
export function avancePaso(paso: Paso, datos: DatosEntrevista) {
  const preguntas = paso.campos.filter(esPregunta);
  const respondidas = preguntas.filter((c) => estaRespondido(c, datos)).length;
  return { respondidas, total: preguntas.length };
}

/** Texto legible de la respuesta de un campo; vacío si no hay respuesta. */
export function valorLegible(c: Campo, datos: DatosEntrevista): string {
  switch (c.tipo) {
    case "seccion":
      return "";
    case "edad":
      return edadDesde(texto(datos, c.deCampo));
    case "multi": {
      const otro = texto(datos, `${c.id}_otro`).trim();
      return [...lista(datos, c.id), ...(otro ? [otro] : [])].join(", ");
    }
    case "con_edad":
      return Object.entries(conEdad(datos, c.id))
        .map(([nombre, edad]) => (edad.trim() ? `${nombre} (${edad.trim()})` : nombre))
        .join(", ");
    default:
      return texto(datos, c.id).trim();
  }
}

/**
 * Entrevista como texto plano "Pregunta: respuesta", solo con lo respondido.
 * Sirve para imprimirla o revisarla sin campos vacíos.
 */
export function datosATexto(datos: DatosEntrevista, sexo: Sexo): string {
  const bloques: string[] = [];
  for (const paso of PASOS) {
    const lineas: string[] = [];
    for (const c of paso.campos) {
      const v = valorLegible(c, datos);
      if (v) lineas.push(`${etiqueta(c.label, sexo)}: ${v}`);
    }
    if (lineas.length) bloques.push(`## ${paso.titulo}\n${lineas.join("\n")}`);
  }
  return bloques.join("\n\n");
}


// ─────────────────────────────────────────
// Validación de lo que llega de fuera (portal de padres)
// ─────────────────────────────────────────

const MAX_TEXTO = 2000;
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Campos que solo llena el equipo y que la familia no ve ni modifica. */
export const CAMPOS_SOLO_EQUIPO = ["aplico"];

/** Ids de los campos que la familia puede responder (incluye los "otro"). */
export function idsDeFamilia(): string[] {
  const ids: string[] = [];
  for (const paso of PASOS) {
    for (const c of paso.campos) {
      if (c.tipo === "seccion" || c.tipo === "edad") continue;
      if (CAMPOS_SOLO_EQUIPO.includes(c.id)) continue;
      ids.push(c.id);
      if (c.tipo === "multi" && c.otro) ids.push(`${c.id}_otro`);
    }
  }
  return ids;
}

/**
 * Deja solo respuestas válidas según el esquema: ids conocidos, opciones que
 * existen, fechas con formato y textos acotados. Todo lo demás se descarta.
 * Nunca incluye los campos solo del equipo. Las respuestas vacías se omiten.
 */
export function sanearDatos(entrada: unknown): DatosEntrevista {
  const crudo =
    entrada && typeof entrada === "object" && !Array.isArray(entrada)
      ? (entrada as Record<string, unknown>)
      : {};
  const salida: DatosEntrevista = {};

  const cadena = (v: unknown, max = MAX_TEXTO) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";

  for (const paso of PASOS) {
    for (const c of paso.campos) {
      if (c.tipo === "seccion" || c.tipo === "edad") continue;
      if (CAMPOS_SOLO_EQUIPO.includes(c.id)) continue;
      const v = crudo[c.id];

      switch (c.tipo) {
        case "texto":
        case "area": {
          const t = cadena(v);
          if (t) salida[c.id] = t;
          break;
        }
        case "fecha": {
          const t = cadena(v, 10);
          if (FECHA_ISO.test(t)) salida[c.id] = t;
          break;
        }
        case "opcion": {
          const t = cadena(v);
          if (c.opciones.includes(t)) salida[c.id] = t;
          break;
        }
        case "si_no": {
          const t = cadena(v);
          if (SI_NO.includes(t)) salida[c.id] = t;
          break;
        }
        case "multi": {
          const marcadas = Array.isArray(v)
            ? c.opciones.filter((o) => (v as unknown[]).includes(o))
            : [];
          if (marcadas.length) salida[c.id] = marcadas;
          if (c.otro) {
            const otro = cadena(crudo[`${c.id}_otro`]);
            if (otro) salida[`${c.id}_otro`] = otro;
          }
          break;
        }
        case "con_edad": {
          if (!v || typeof v !== "object" || Array.isArray(v)) break;
          const reg: Record<string, string> = {};
          for (const o of c.opciones) {
            const edad = (v as Record<string, unknown>)[o];
            if (edad !== undefined) reg[o] = cadena(edad, 60);
          }
          if (Object.keys(reg).length) salida[c.id] = reg;
          break;
        }
      }
    }
  }
  return salida;
}
