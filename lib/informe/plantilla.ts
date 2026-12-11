/**
 * Borrador del informe psicopedagógico a partir de la entrevista inicial.
 *
 * Estructura (basada en los modelos de informe psicopedagógico y en el
 * apartado de "antecedentes del desarrollo" de la SEP): identificación,
 * fuentes de información, motivo, antecedentes (embarazo, desarrollo,
 * salud, familia, vida diaria, escuela), evaluación por áreas,
 * interpretación y recomendaciones.
 *
 * Los apartados de antecedentes se redactan con plantilla: cada frase sale de
 * una respuesta de la entrevista y se omite si esa respuesta está vacía, así
 * que nada se inventa. Lo que viene de la entrevista se presenta siempre como
 * "referido por la familia". La evaluación por áreas, la interpretación y las
 * recomendaciones se dejan vacías: las redacta la terapeuta.
 *
 * Sin dependencias de la app: son funciones puras y se prueban solas.
 */

import {
  conEdad,
  edadDesde,
  lista,
  texto,
  valorLegible,
  PASOS,
  type DatosEntrevista,
  type Sexo,
} from "../entrevista/esquema";

export interface TablaInforme {
  /** Encabezados de columna; sin ellos es una tabla de datos (etiqueta · valor). */
  encabezados?: string[];
  filas: string[][];
}

export interface SeccionInforme {
  id: string;
  titulo: string;
  texto: string;
  /** Tabla que acompaña al texto (se imprime como tabla, no como párrafo). */
  tabla?: TablaInforme;
  /** Título del bloque al que pertenece (por ejemplo, "Evaluación por áreas"). */
  grupo?: string;
}

export interface ContextoInforme {
  /** Nombre completo del paciente tal como está en el expediente. */
  nombre: string;
  sexo: Sexo;
  motivoConsulta?: string | null;
  /** Fecha de hoy "yyyy-mm-dd" (para la edad al momento del informe). */
  hoyISO: string;
  /** Número de expediente, para la ficha de identificación. */
  expediente?: string | null;
}

export const GRUPO_AREAS = "Situación actual: evaluación por áreas";

/**
 * Secciones cuya tabla llena la terapeuta (renglón por renglón) en lugar de
 * salir de la entrevista. El valor son los encabezados de las columnas.
 */
export const TABLAS_EDITABLES: Record<string, string[]> = {
  instrumentos: ["Prueba o instrumento", "Fecha de aplicación", "Qué evalúa"],
  resultados_areas: ["Área", "Prueba o actividad", "Resultado", "Interpretación"],
};

/** Secciones que redacta la terapeuta (el borrador las deja vacías). */
export const SECCIONES_ANALISIS = [
  "resumen",
  "instrumentos",
  "conducta_evaluacion",
  "area_cognitiva",
  "area_motriz",
  "area_lenguaje",
  "area_social",
  "area_socioemocional",
  "resultados_areas",
  "fortalezas",
  "hallazgos",
  "areas_atencion",
  "recomendaciones",
] as const;

/** Qué se espera que la terapeuta escriba en cada sección de análisis. */
export const GUIA_ANALISIS: Record<string, string> = {
  resumen:
    "Una página como máximo: motivo de consulta, hallazgos principales y recomendaciones clave. Es lo primero que lee la familia o la escuela; escríbelo al final, cuando ya tengas todo el informe.",
  instrumentos:
    "Registra con qué evaluaste (pruebas formales y actividades informales), la fecha y qué mide cada una. Agrega un renglón por instrumento.",
  conducta_evaluacion:
    "Cómo se comportó durante la evaluación: actitud, cooperación, atención, lenguaje y tolerancia a la frustración. Da contexto para interpretar los resultados.",
  resultados_areas:
    "Resumen en tabla: por área, la prueba o actividad, el resultado y qué significa. Agrega un renglón por resultado.",
  fortalezas:
    "Lo que el niño o la niña hace bien, sus intereses y los apoyos con los que cuenta. Orienta la intervención y equilibra el informe.",
  area_cognitiva:
    "Funcionamiento intelectual y procesos de aprendizaje (atención, memoria, razonamiento), con las pruebas o actividades que aplicaste.",
  area_motriz: "Motricidad fina y gruesa, coordinación y grafomotricidad observadas en la evaluación.",
  area_lenguaje: "Lenguaje oral y escrito: comprensión, expresión, lectura y escritura observadas en la evaluación.",
  area_social: "Adaptación e inserción social: autonomía, relación con pares y adultos, cumplimiento de normas.",
  area_socioemocional: "Regulación emocional, autoestima, motivación y conducta observadas en la evaluación.",
  hallazgos:
    "Integra lo referido por la familia con lo observado en la evaluación. Responde al motivo de consulta, sin repetir dato por dato.",
  areas_atencion: "Las áreas que requieren atención o seguimiento, ordenadas por prioridad.",
  recomendaciones:
    "Acciones concretas, ligadas a los hallazgos: en terapia, en casa y en la escuela. Una por renglón, con viñeta (•).",
};

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export function fechaLargaES(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/** "a, b y c" */
function enumerar(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

const minuscula = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

/** Cierra la frase con punto si no trae signo final. */
function frase(s: string): string {
  const limpio = s.trim();
  if (!limpio) return "";
  return /[.!?…]$/.test(limpio) ? limpio : `${limpio}.`;
}

/** Une frases con espacio, ignorando las vacías. */
const parrafo = (...frases: (string | false | null | undefined)[]) =>
  frases.filter((f): f is string => Boolean(f)).map(frase).filter(Boolean).join(" ");

/** Agrega la unidad si lo escrito es solo un número ("2.6" → "2.6 kg"). */
function conUnidad(valor: string, unidad: string): string {
  return /[a-zA-Z]/.test(valor) ? valor : `${valor} ${unidad}`;
}

function multi(d: DatosEntrevista, id: string): string[] {
  const otro = texto(d, `${id}_otro`).trim();
  return [...lista(d, id), ...(otro ? [otro] : [])];
}

/**
 * Antepone "Según refiere la madre," a un párrafo, para dejar claro que lo
 * que sigue es información de la familia y no una observación de la terapeuta.
 */
function atribuir(parrafoTexto: string, fuente: string): string {
  if (!parrafoTexto) return "";
  return `Según refiere ${fuente}, ${minuscula(parrafoTexto)}`;
}

/** Quién respondió la entrevista: "la madre", "el padre" o "la familia". */
function fuenteFamiliar(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim().toLowerCase();
  const informante = t("informante");
  if (!informante) return "la familia";
  if (informante === t("madre_nombre") || /^(mam[aá]|madre)$/.test(informante)) return "la madre";
  if (informante === t("padre_nombre") || /^(pap[aá]|padre)$/.test(informante)) return "el padre";
  return "la familia";
}

function sexoEfectivo(d: DatosEntrevista, c: ContextoInforme): Sexo {
  if (c.sexo) return c.sexo;
  const s = texto(d, "alumno_sexo");
  return s === "Femenino" ? "femenino" : s === "Masculino" ? "masculino" : s === "Otro" ? "otro" : null;
}

/** "una niña" / "un niño" / "un(a) menor" según el sexo del expediente. */
function sustantivoMenor(sexo: Sexo): string {
  if (sexo === "femenino") return "una niña";
  if (sexo === "otro") return "un(a) menor";
  return "un niño";
}

function fechaDe(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}

// ─────────────────────────────────────────
// Secciones
// ─────────────────────────────────────────

function identificacion(d: DatosEntrevista, c: ContextoInforme): SeccionInforme {
  const t = (id: string) => texto(d, id).trim();
  const sexo = sexoEfectivo(d, c);
  const edad = edadDesde(t("alumno_nacimiento"), fechaDe(c.hoyISO));
  const grado = t("grado");
  const grupo = t("grupo");
  const escuela = t("escuela");
  const turno = t("turno");

  const escolar = grado
    ? `cursa ${/^\d/.test(grado) ? `el grado ${grado}` : minuscula(grado)}${grupo ? `, grupo ${grupo}` : ""}${escuela ? ` en ${escuela}` : ""}${turno ? `, turno ${turno.toLowerCase()}` : ""}`
    : escuela
      ? `asiste a ${escuela}${turno ? `, turno ${turno.toLowerCase()}` : ""}`
      : "";

  const intro = edad
    ? `${c.nombre} es ${sustantivoMenor(sexo)} de ${edad}${escolar ? ` que ${escolar}` : ""}`
    : escolar
      ? `${c.nombre} ${escolar}`
      : "";

  const padres = (rol: "madre" | "padre") => {
    const nombre = t(`${rol}_nombre`);
    if (!nombre) return "";
    const datos = [
      t(`${rol}_edad`) && `${t(`${rol}_edad`)} años`,
      t(`${rol}_escolaridad`) && `escolaridad: ${t(`${rol}_escolaridad`)}`,
      t(`${rol}_ocupacion`) && `ocupación: ${t(`${rol}_ocupacion`)}`,
    ].filter(Boolean);
    return datos.length ? `${nombre} (${datos.join("; ")})` : nombre;
  };

  const nacimiento = t("alumno_nacimiento");
  const fechaEntrevista = t("fecha_entrevista");
  const pares: [string, string][] = [
    ["Nombre", c.nombre],
    ["Fecha de nacimiento", nacimiento ? fechaLargaES(nacimiento) : ""],
    ["Edad", edad],
    ["Sexo", t("alumno_sexo") || (sexo === "femenino" ? "Femenino" : sexo === "masculino" ? "Masculino" : sexo === "otro" ? "Otro" : "")],
    ["Escuela", escuela],
    ["Grado y grupo", grado ? `${grado}${grupo ? ` · Grupo ${grupo}` : ""}` : ""],
    ["Turno", turno],
    ["Ciclo escolar", t("ciclo_escolar")],
    ["Madre", padres("madre")],
    ["Padre", padres("padre")],
    ["Fecha de la entrevista", fechaEntrevista ? fechaLargaES(fechaEntrevista) : ""],
    ["Expediente", (c.expediente ?? "").trim()],
  ];

  return {
    id: "identificacion",
    titulo: "Datos de identificación",
    texto: parrafo(intro),
    tabla: { filas: pares.filter(([, v]) => v) },
  };
}

function fuentes(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim();
  const fecha = t("fecha_entrevista");
  const fuente = fuenteFamiliar(d);
  const informante = t("informante") || t("madre_nombre");
  const quien =
    fuente === "la familia"
      ? informante && ` con ${informante}`
      : ` a ${fuente}${informante ? `, ${informante}` : ""}`;

  return parrafo(
    `La información de este informe proviene de la entrevista inicial${fecha ? ` realizada el ${fechaLargaES(fecha)}` : ""}${quien || ""} y de los datos registrados en el expediente`,
    "Lo relativo al embarazo, el desarrollo, la salud y la historia escolar corresponde a lo referido por la familia",
    "Los apartados de evaluación, interpretación y recomendaciones son resultado del análisis de la evaluadora",
  );
}

function desarrollo(d: DatosEntrevista, fuente: string): string {
  const t = (id: string) => texto(d, id).trim();

  // Embarazo
  const planeado = t("emb_planeado");
  const numero = t("emb_numero");
  const evolucion = multi(d, "emb_evolucion");
  const embarazo = parrafo(
    (numero || planeado) &&
      `Se trató del embarazo${numero ? ` número ${numero}` : ""}${fuente === "la madre" ? "" : " de la madre"}${planeado === "Sí" ? ", planeado" : planeado === "No" ? ", no planeado" : ""}`,
    t("emb_gesta") && `Número de gestas: ${t("emb_gesta")}`,
    t("emb_abortos") === "Sí" &&
      `Hubo abortos previos${t("emb_aborto_causa") ? ` (causa: ${t("emb_aborto_causa")})` : ""}`,
    t("emb_abortos") === "No" && "No hubo abortos previos",
    t("emb_actitud") && `Actitud de la familia ante el embarazo: ${t("emb_actitud")}`,
    evolucion.length > 0 &&
      `Durante el embarazo se reportó: ${enumerar(evolucion.map(minuscula))}`,
    t("emb_medicamento") === "Sí" &&
      `La madre tomó ${t("emb_medicamento_cual") || "algún medicamento"}${t("emb_prescripcion") === "Sí" ? ", bajo prescripción médica" : t("emb_prescripcion") === "No" ? ", sin prescripción médica" : ""}`,
    t("emb_medicamento") === "No" && "La madre no tomó medicamentos durante el embarazo",
    t("emb_alimentos") && `Alimentos que consumía durante el embarazo: ${t("emb_alimentos")}`,
    t("emb_semanas") && `El embarazo llegó a ${conUnidad(t("emb_semanas"), "semanas")}`,
  );

  // Parto y nacimiento
  const tipo = t("parto_tipo");
  const anestesia = t("parto_anestesia");
  const medidas = [
    t("parto_peso") && `peso ${conUnidad(t("parto_peso"), "kg")}`,
    t("parto_talla") && `talla ${conUnidad(t("parto_talla"), "cm")}`,
    t("parto_apgar") && `Apgar ${t("parto_apgar")}`,
    t("parto_coloracion") && `coloración ${t("parto_coloracion")}`,
  ].filter(Boolean);
  const parto = parrafo(
    (tipo || anestesia || t("parto_lugar")) &&
      `El nacimiento fue ${tipo === "Cesárea" ? "por cesárea" : tipo === "Normal" ? "por parto normal" : "atendido"}${anestesia === "Ninguna" ? ", sin anestesia" : anestesia ? `, con anestesia ${anestesia.toLowerCase()}` : ""}${t("parto_lugar") ? `, en ${t("parto_lugar")}` : ""}`,
    t("parto_complicaciones") && `Complicaciones durante el parto: ${t("parto_complicaciones")}`,
    medidas.length > 0 && `Al nacer registró ${enumerar(medidas as string[])}`,
  );

  // Alimentación en los primeros meses
  const alimentacion = parrafo(
    t("alim_pecho") === "Sí" &&
      `Tomó pecho${t("alim_pecho_hasta") ? ` hasta ${t("alim_pecho_hasta")}` : ""}`,
    t("alim_suplemento") === "Sí" &&
      `Recibió suplemento o fórmula${t("alim_suplemento_hasta") ? ` hasta ${t("alim_suplemento_hasta")}` : ""}`,
    t("alim_problemas") === "Sí" &&
      `Se reportaron problemas de alimentación${t("alim_problemas_detalle") ? `: ${t("alim_problemas_detalle")}` : ""}`,
    t("alim_problemas") === "No" && "No se reportaron problemas de alimentación",
  );

  const bloques = [embarazo, parto, alimentacion].filter(Boolean);
  if (bloques.length === 0) return "";
  bloques[0] = atribuir(bloques[0], fuente);
  return bloques.join("\n\n");
}

function hitos(d: DatosEntrevista, fuente: string): { texto: string; tabla?: TablaInforme } {
  const t = (id: string) => texto(d, id).trim();

  const pares: [string, string, string][] = [
    ["Motricidad", "Sostuvo la cabeza", "mot_cabeza"],
    ["Motricidad", "Se sentó", "mot_sento"],
    ["Motricidad", "Gateó", "mot_gateo"],
    ["Motricidad", "Caminó solo", "mot_camino"],
    ["Control de esfínteres", "Controló esfínteres", "mot_esfinteres"],
    ["Lenguaje", "Primeros balbuceos", "len_balbuceo"],
    ["Lenguaje", "Primeras palabras", "len_palabras"],
    ["Lenguaje", "Primeras frases", "len_frases"],
  ];
  const filas = pares.filter(([, , id]) => t(id)).map(([area, hito, id]) => [area, hito, t(id)]);

  const entiende = t("len_entiende");
  const texto_ = parrafo(
    t("len_actual") && `Respecto del lenguaje actual, ${fuente} lo describe así: ${t("len_actual")}`,
    entiende === "Sí" && "Se da a entender con las demás personas",
    entiende === "A su manera" && "Se da a entender con las demás personas a su manera",
    entiende === "No" && "No logra darse a entender con las demás personas",
  );

  return {
    texto: texto_,
    tabla: filas.length
      ? { encabezados: ["Área", "Hito del desarrollo", "Edad referida"], filas }
      : undefined,
  };
}

function medica(d: DatosEntrevista, fuente: string): string {
  const t = (id: string) => texto(d, id).trim();
  const padecimientos = Object.entries(conEdad(d, "med_padecimientos")).map(([n, e]) =>
    e.trim() ? `${minuscula(n)} (${e.trim()})` : minuscula(n),
  );
  const hered = multi(d, "hered");

  const p = parrafo(
    t("med_vacunas") === "Sí" && "Cuenta con el esquema de vacunación completo",
    t("med_vacunas") === "No" && "El esquema de vacunación está incompleto",
    t("med_operaciones") === "Sí" &&
      `Ha tenido intervenciones quirúrgicas${t("med_operacion_detalle") ? `: ${t("med_operacion_detalle")}` : ""}`,
    t("med_operaciones") === "No" && "No se le han realizado operaciones",
    padecimientos.length > 0 && `Ha presentado ${enumerar(padecimientos)}`,
    t("med_otros") && `Otros datos médicos: ${t("med_otros")}`,
    hered.length > 0 &&
      `En cuanto a los antecedentes heredo-familiares, se reportan ${enumerar(hered.map(minuscula))}${t("hered_detalle") ? ` (${t("hered_detalle")})` : ""}`,
  );
  return atribuir(p, fuente);
}

function familia(d: DatosEntrevista, fuente: string): string {
  const t = (id: string) => texto(d, id).trim();
  const estructura: Record<string, string> = {
    Casados: "Los padres están casados",
    "Unión libre": "Los padres viven en unión libre",
    Separados: "Los padres están separados",
    Divorciados: "Los padres están divorciados",
    "Madre soltera": "La madre es madre soltera",
    "Viuda(o)": "Uno de los padres es viudo(a)",
  };

  const nucleo = parrafo(
    estructura[t("fam_estructura")],
    t("fam_vive_con") && `Vive con ${t("fam_vive_con")}`,
    t("fam_cuidador") && `En casa está al cuidado de ${t("fam_cuidador")}`,
  );

  const relaciones = [
    ["Con la madre", "rel_madre"],
    ["Con el padre", "rel_padre"],
    ["Entre hermanos", "rel_hermanos"],
    ["Con personas ajenas a la familia", "rel_externos"],
  ]
    .filter(([, id]) => t(id))
    .map(([etiqueta, id]) => `• ${etiqueta}: ${frase(t(id))}`);
  const relacionesTexto = relaciones.length
    ? `En cuanto a las relaciones familiares, se describen las siguientes:\n${relaciones.join("\n")}`
    : "";

  const contexto = parrafo(
    t("fam_hechos") &&
      `Hechos significativos que han podido afectar su desarrollo emocional: ${t("fam_hechos")}`,
    t("fam_actividades") && `Actividades frecuentes y tiempo de convivencia en familia: ${t("fam_actividades")}`,
    t("fam_sostiene") && `El sostén económico de la familia es ${t("fam_sostiene")}`,
    t("fam_ingreso") && `El ingreso mensual aproximado es de ${t("fam_ingreso")}`,
  );

  const servicios = multi(d, "viv_servicios");
  const vivienda = parrafo(
    (t("viv_tipo") || servicios.length > 0) &&
      `La vivienda es${t("viv_tipo") ? ` ${t("viv_tipo").toLowerCase()}` : ""}${servicios.length ? `${t("viv_tipo") ? " y" : ""} cuenta con ${enumerar(servicios.map(minuscula))}` : ""}`,
    t("viv_estructura") && `Estructura de la vivienda: ${t("viv_estructura")}`,
  );

  const bloques = [nucleo, relacionesTexto, contexto, vivienda].filter(Boolean);
  if (bloques.length === 0) return "";
  // La atribución va en el primer párrafo (nunca en la lista de relaciones).
  const i = bloques.findIndex((b) => !b.startsWith("En cuanto a las relaciones"));
  if (i >= 0) bloques[i] = atribuir(bloques[i], fuente);
  return bloques.join("\n\n");
}

function vida(d: DatosEntrevista, fuente: string): string {
  const t = (id: string) => texto(d, id).trim();
  const conductas = multi(d, "conductas");
  const problemasSueno = multi(d, "sueno_problemas");

  const general = parrafo(t("dia_descripcion") && `La familia describe al menor de la siguiente manera: ${t("dia_descripcion")}`);

  const rutina = parrafo(
    t("dia_libre") && `En su tiempo libre: ${t("dia_libre")}`,
    t("dia_gustos") && `Le gusta ${t("dia_gustos")}`,
    t("dia_desagrados") && `Le desagrada ${t("dia_desagrados")}`,
    t("dia_independencia") && `Actividades que logra realizar de manera independiente: ${t("dia_independencia")}`,
    t("dia_hogar") && `Actividades del hogar que realiza: ${t("dia_hogar")}`,
  );

  const sueno = parrafo(
    (t("sueno_horario") || t("sueno_horas") || t("sueno_donde")) &&
      `En cuanto al sueño: ${[
        t("sueno_horario") && `horario ${t("sueno_horario")}`,
        t("sueno_horas") && `duerme ${conUnidad(t("sueno_horas"), "horas")}`,
        t("sueno_donde") && `en ${t("sueno_donde").toLowerCase()}`,
        t("sueno_con") && `con ${t("sueno_con")}`,
      ]
        .filter(Boolean)
        .join(", ")}`,
    t("sueno_tranquilo") === "Sí" && "Duerme de manera tranquila",
    t("sueno_tranquilo") === "No" && "No duerme de manera tranquila",
    problemasSueno.length > 0 && `Durante el sueño se reportó: ${enumerar(problemasSueno.map(minuscula))}`,
  );

  const conducta = parrafo(
    conductas.length > 0 &&
      `Se reportan con cierta frecuencia las siguientes conductas: ${enumerar(conductas.map(minuscula))}`,
    t("conductas_detalle") && `Cuándo ocurren: ${t("conductas_detalle")}`,
    t("conductas_actitud") && `Actitud de los padres ante estas conductas: ${t("conductas_actitud")}`,
  );

  const bloques = [general, rutina, sueno, conducta].filter(Boolean);
  if (bloques.length === 0) return "";
  bloques[0] = atribuir(bloques[0], fuente);
  return bloques.join("\n\n");
}

function escolar(d: DatosEntrevista, fuente: string): string {
  const t = (id: string) => texto(d, id).trim();

  const preescolar = parrafo(
    t("esc_inicio") && `Inició su vida escolar a los ${conUnidad(t("esc_inicio"), "años")}`,
    t("esc_pre_anios") && `Cursó ${conUnidad(t("esc_pre_anios"), "años")} de preescolar`,
    t("esc_pre_dificultades") && `Dificultades en preescolar: ${t("esc_pre_dificultades")}`,
    t("esc_pre_logros") && `Logros en preescolar: ${t("esc_pre_logros")}`,
    t("esc_pre_maestros") && `Relación con las maestras y maestros de preescolar: ${t("esc_pre_maestros")}`,
    t("esc_pre_companeros") && `Relación con los compañeros de preescolar: ${t("esc_pre_companeros")}`,
  );
  const primaria = parrafo(
    t("esc_prim_anios") && `Ha cursado ${conUnidad(t("esc_prim_anios"), "años")} de primaria`,
    t("esc_prim_dificultades") && `Dificultades en primaria: ${t("esc_prim_dificultades")}`,
    t("esc_prim_logros") && `Logros en primaria: ${t("esc_prim_logros")}`,
    t("esc_prim_maestros") && `Relación con maestras y maestros de primaria: ${t("esc_prim_maestros")}`,
  );
  const actual = parrafo(
    t("esc_faltas") === "Sí" &&
      `Falta con frecuencia a clases${t("esc_faltas_porque") ? `: ${t("esc_faltas_porque")}` : ""}`,
    t("esc_faltas") === "No" && "No falta con frecuencia a clases",
    t("esc_interes") && `Interés por la escuela: ${t("esc_interes").toLowerCase()}`,
    t("esc_reprobado") === "Sí" &&
      `Ha reprobado un grado${t("esc_reprobado_detalle") ? `: ${t("esc_reprobado_detalle")}` : ""}`,
    t("esc_reprobado") === "No" && "No ha reprobado ningún grado",
    t("esc_aprovechamiento") && `Sobre el aprovechamiento escolar, la familia considera: ${t("esc_aprovechamiento")}`,
    t("esc_soluciones") && `Intentos de solución previos: ${t("esc_soluciones")}`,
    t("esc_tareas") && `Apoya con las tareas: ${t("esc_tareas")}`,
  );

  const bloques = [preescolar, primaria, actual].filter(Boolean);
  if (bloques.length === 0) return "";
  bloques[0] = atribuir(bloques[0], fuente);
  return bloques.join("\n\n");
}

const analisis = (id: string, titulo: string, grupo?: string): SeccionInforme => ({
  id,
  titulo,
  texto: "",
  ...(TABLAS_EDITABLES[id] ? { tabla: { encabezados: TABLAS_EDITABLES[id], filas: [] } } : {}),
  ...(grupo ? { grupo } : {}),
});

/** Borrador completo, en el orden en que se lee el informe. */
export function generarBorrador(d: DatosEntrevista, c: ContextoInforme): SeccionInforme[] {
  const fuente = fuenteFamiliar(d);
  const h = hitos(d, fuente);

  return [
    analisis("resumen", "Resumen ejecutivo"),
    identificacion(d, c),
    { id: "fuentes", titulo: "Fuentes de información", texto: fuentes(d) },
    { id: "motivo", titulo: "Motivo de consulta", texto: (c.motivoConsulta ?? "").trim() },
    { id: "desarrollo", titulo: "Embarazo, parto y alimentación", texto: desarrollo(d, fuente) },
    { id: "hitos", titulo: "Desarrollo motor y del lenguaje", texto: h.texto, ...(h.tabla ? { tabla: h.tabla } : {}) },
    { id: "medica", titulo: "Historia médica y antecedentes heredo-familiares", texto: medica(d, fuente) },
    { id: "familia", titulo: "Contexto familiar", texto: familia(d, fuente) },
    { id: "vida", titulo: "Vida diaria, conducta y autonomía", texto: vida(d, fuente) },
    { id: "escolar", titulo: "Historia escolar", texto: escolar(d, fuente) },
    { id: "observaciones", titulo: "Observaciones de la entrevista", texto: texto(d, "observaciones").trim() },
    analisis("instrumentos", "Instrumentos y pruebas aplicadas"),
    analisis("conducta_evaluacion", "Conducta durante la evaluación"),
    analisis("area_cognitiva", "Área cognitiva e intelectual", GRUPO_AREAS),
    analisis("area_motriz", "Área motriz", GRUPO_AREAS),
    analisis("area_lenguaje", "Área comunicativo-lingüística", GRUPO_AREAS),
    analisis("area_social", "Adaptación e inserción social", GRUPO_AREAS),
    analisis("area_socioemocional", "Área socioemocional", GRUPO_AREAS),
    analisis("resultados_areas", "Resumen de resultados por área", GRUPO_AREAS),
    analisis("fortalezas", "Fortalezas e intereses"),
    analisis("hallazgos", "Interpretación y hallazgos relevantes"),
    analisis("areas_atencion", "Áreas de atención"),
    analisis("recomendaciones", "Recomendaciones"),
  ];
}

/** ¿La entrevista tiene respuestas más allá de lo precargado del expediente? */
export function entrevistaTieneDatos(d: DatosEntrevista): boolean {
  // La ficha viene precargada del expediente: solo cuentan los demás pasos.
  return PASOS.slice(1).some((p) => p.campos.some((campo) => valorLegible(campo, d) !== ""));
}
