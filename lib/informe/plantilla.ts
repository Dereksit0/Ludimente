/**
 * Borrador del informe psicopedagógico a partir de la entrevista inicial.
 *
 * Las secciones de datos (generales, desarrollo, familia, salud, escuela) se
 * redactan con plantilla: cada frase sale de una respuesta de la entrevista y
 * se omite si esa respuesta está vacía, así que nada se inventa. "Hallazgos"
 * y "Áreas de atención" se dejan vacías: las redacta la terapeuta.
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

export interface SeccionInforme {
  id: string;
  titulo: string;
  texto: string;
}

export interface ContextoInforme {
  /** Nombre completo del paciente tal como está en el expediente. */
  nombre: string;
  sexo: Sexo;
  motivoConsulta?: string | null;
  /** Fecha de hoy "yyyy-mm-dd" (para la edad al momento del informe). */
  hoyISO: string;
}

/** Secciones que redacta la terapeuta (el borrador las deja vacías). */
export const SECCIONES_ANALISIS = ["hallazgos", "areas_atencion"] as const;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function fechaLargaES(iso: string): string {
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

function generales(d: DatosEntrevista, c: ContextoInforme): string {
  const t = (id: string) => texto(d, id).trim();
  const edad = edadDesde(t("alumno_nacimiento"), fechaDe(c.hoyISO));
  const grado = t("grado");
  const grupo = t("grupo");
  const escuela = t("escuela");
  const turno = t("turno").toLowerCase();

  const escolar = grado
    ? `Cursa ${/^\d/.test(grado) ? `el grado ${grado}` : grado}${grupo ? `, grupo ${grupo}` : ""}${escuela ? ` en ${escuela}` : ""}${turno ? `, turno ${turno}` : ""}`
    : escuela
      ? `Asiste a ${escuela}${turno ? `, turno ${turno}` : ""}`
      : "";

  const informante = t("informante") || t("madre_nombre");
  const fecha = t("fecha_entrevista");
  const entrevista =
    fecha || informante
      ? `La entrevista inicial se realizó${fecha ? ` el ${fechaLargaES(fecha)}` : ""}${informante ? ` con ${informante}` : ""}`
      : "";

  const padres = (rol: "madre" | "padre") => {
    const nombre = t(`${rol}_nombre`);
    if (!nombre) return "";
    const datos = [
      t(`${rol}_edad`) && `${t(`${rol}_edad`)} años`,
      t(`${rol}_escolaridad`) && `escolaridad: ${t(`${rol}_escolaridad`)}`,
      t(`${rol}_ocupacion`) && `ocupación: ${t(`${rol}_ocupacion`)}`,
    ].filter(Boolean);
    return `${rol === "madre" ? "Madre" : "Padre"}: ${nombre}${datos.length ? ` (${datos.join("; ")})` : ""}`;
  };

  return parrafo(
    edad && `${c.nombre} tiene ${edad}`,
    escolar,
    entrevista,
    padres("madre"),
    padres("padre"),
  );
}

function desarrollo(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim();

  // Embarazo
  const planeado = t("emb_planeado");
  const embarazo = parrafo(
    (t("emb_numero") || planeado) &&
      `Embarazo${t("emb_numero") ? ` número ${t("emb_numero")}` : ""}${planeado === "Sí" ? ", planeado" : planeado === "No" ? ", no planeado" : ""}`,
    t("emb_actitud") && `Actitud de la familia ante el embarazo: ${t("emb_actitud")}`,
    multi(d, "emb_evolucion").length > 0 &&
      `Durante el embarazo se reportó: ${enumerar(multi(d, "emb_evolucion").map(minuscula))}`,
    t("emb_medicamento") === "Sí" &&
      `La madre tomó ${t("emb_medicamento_cual") || "medicamento"}${t("emb_prescripcion") === "Sí" ? ", bajo prescripción médica" : t("emb_prescripcion") === "No" ? ", sin prescripción médica" : ""}`,
    t("emb_semanas") && `El embarazo llegó a ${t("emb_semanas")} semanas`,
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
      `El nacimiento fue ${tipo === "Cesárea" ? "por cesárea" : tipo === "Normal" ? "por parto normal" : "atendido"}${anestesia ? `, con anestesia ${anestesia.toLowerCase()}` : ""}${t("parto_lugar") ? `, en ${t("parto_lugar")}` : ""}`,
    t("parto_complicaciones") && `Complicaciones durante el parto: ${t("parto_complicaciones")}`,
    medidas.length > 0 && `Al nacer: ${medidas.join(", ")}`,
  );

  // Alimentación
  const alimentacion = parrafo(
    t("alim_pecho") === "Sí" &&
      `Tomó pecho${t("alim_pecho_hasta") ? ` hasta ${t("alim_pecho_hasta")}` : ""}`,
    t("alim_suplemento") === "Sí" &&
      `Recibió suplemento o fórmula${t("alim_suplemento_hasta") ? ` hasta ${t("alim_suplemento_hasta")}` : ""}`,
    t("alim_problemas") === "Sí" &&
      `Se reportaron problemas de alimentación${t("alim_problemas_detalle") ? `: ${t("alim_problemas_detalle")}` : ""}`,
  );

  // Hitos: motricidad y lenguaje
  const hitos = (pares: [string, string][]) =>
    pares
      .filter(([, id]) => t(id))
      .map(([etiqueta, id]) => `${etiqueta} (${t(id)})`);
  const motores = hitos([
    ["sostuvo la cabeza", "mot_cabeza"],
    ["se sentó", "mot_sento"],
    ["gateó", "mot_gateo"],
    ["caminó solo", "mot_camino"],
    ["controló esfínteres", "mot_esfinteres"],
  ]);
  const lenguaje = hitos([
    ["primeros balbuceos", "len_balbuceo"],
    ["primeras palabras", "len_palabras"],
    ["primeras frases", "len_frases"],
  ]);
  const hitosTexto = parrafo(
    motores.length > 0 && `Hitos motores referidos por la familia: ${motores.join("; ")}`,
    lenguaje.length > 0 && `Hitos del lenguaje referidos por la familia: ${lenguaje.join("; ")}`,
    t("len_actual") && `Lenguaje actual: ${t("len_actual")}`,
    t("len_entiende") &&
      `Sobre si se da a entender con otras personas, la familia responde: ${t("len_entiende").toLowerCase()}`,
  );

  return [embarazo, parto, alimentacion, hitosTexto].filter(Boolean).join("\n\n");
}

function familia(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim();
  const con = (etiqueta: string, id: string) => t(id) && `${etiqueta}: ${t(id)}`;

  const nucleo = parrafo(
    t("fam_estructura") && `Estructura de la pareja parental: ${t("fam_estructura").toLowerCase()}`,
    con("Vive con", "fam_vive_con"),
    con("Está al cuidado de", "fam_cuidador"),
    con("Relación con la madre", "rel_madre"),
    con("Relación con el padre", "rel_padre"),
    con("Relación entre hermanos", "rel_hermanos"),
    con("Relación con personas ajenas a la familia", "rel_externos"),
    con("Hechos significativos que han afectado su desarrollo emocional", "fam_hechos"),
    con("Actividades frecuentes en familia", "fam_actividades"),
    con("Sostén económico de la familia", "fam_sostiene"),
    con("Ingreso mensual aproximado", "fam_ingreso"),
  );

  const servicios = multi(d, "viv_servicios");
  const vivienda = parrafo(
    (t("viv_tipo") || servicios.length > 0 || t("viv_estructura")) &&
      `Vivienda${t("viv_tipo") ? ` ${t("viv_tipo").toLowerCase()}` : ""}${servicios.length ? `, con ${enumerar(servicios.map(minuscula))}` : ""}${t("viv_estructura") ? `. ${t("viv_estructura")}` : ""}`,
  );

  const problemasSueno = multi(d, "sueno_problemas");
  const sueno = parrafo(
    (t("sueno_horario") || t("sueno_horas") || t("sueno_donde")) &&
      `Sueño: ${[
        t("sueno_horario") && `horario ${t("sueno_horario")}`,
        t("sueno_horas") && `duerme ${t("sueno_horas")} horas`,
        t("sueno_donde") && `en ${t("sueno_donde").toLowerCase()}`,
        t("sueno_con") && `con ${t("sueno_con")}`,
      ]
        .filter(Boolean)
        .join(", ")}`,
    t("sueno_tranquilo") && `¿Duerme tranquilo? ${t("sueno_tranquilo")}`,
    problemasSueno.length > 0 && `Durante el sueño se reportó: ${enumerar(problemasSueno.map(minuscula))}`,
  );

  const conductas = multi(d, "conductas");
  const vida = parrafo(
    con("Tiempo libre", "dia_libre"),
    con("Le gusta", "dia_gustos"),
    con("Le desagrada", "dia_desagrados"),
    con("Actividades que realiza de manera independiente", "dia_independencia"),
    con("Actividades del hogar", "dia_hogar"),
    conductas.length > 0 &&
      `Conductas presentadas con cierta frecuencia: ${enumerar(conductas.map(minuscula))}`,
    con("Cuándo ocurren", "conductas_detalle"),
    con("Actitud de los padres ante estas conductas", "conductas_actitud"),
    con("Descripción general que hace la familia", "dia_descripcion"),
  );

  return [nucleo, vivienda, sueno, vida].filter(Boolean).join("\n\n");
}

function medica(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim();
  const padecimientos = Object.entries(conEdad(d, "med_padecimientos")).map(([n, e]) =>
    e.trim() ? `${minuscula(n)} (${e.trim()})` : minuscula(n),
  );
  const hered = multi(d, "hered");

  return parrafo(
    t("med_vacunas") === "Sí" && "Cuenta con el esquema de vacunación completo",
    t("med_vacunas") === "No" && "El esquema de vacunación está incompleto",
    t("med_operaciones") === "Sí" &&
      `Ha tenido intervenciones quirúrgicas${t("med_operacion_detalle") ? `: ${t("med_operacion_detalle")}` : ""}`,
    t("med_operaciones") === "No" && "No se le han realizado operaciones",
    padecimientos.length > 0 && `Padecimientos referidos: ${padecimientos.join(", ")}`,
    t("med_otros") && `Otros datos médicos: ${t("med_otros")}`,
    hered.length > 0 &&
      `Antecedentes heredo-familiares: ${enumerar(hered.map(minuscula))}${t("hered_detalle") ? ` (${t("hered_detalle")})` : ""}`,
  );
}

function escolar(d: DatosEntrevista): string {
  const t = (id: string) => texto(d, id).trim();
  const con = (etiqueta: string, id: string) => t(id) && `${etiqueta}: ${t(id)}`;

  const preescolar = parrafo(
    con("Edad de inicio de la vida escolar", "esc_inicio"),
    con("Años cursados en preescolar", "esc_pre_anios"),
    con("Dificultades en preescolar", "esc_pre_dificultades"),
    con("Logros en preescolar", "esc_pre_logros"),
    con("Relación con maestros en preescolar", "esc_pre_maestros"),
    con("Relación con compañeros en preescolar", "esc_pre_companeros"),
  );
  const primaria = parrafo(
    con("Años cursados en primaria", "esc_prim_anios"),
    con("Dificultades en primaria", "esc_prim_dificultades"),
    con("Logros en primaria", "esc_prim_logros"),
    con("Relación con maestros en primaria", "esc_prim_maestros"),
  );
  const actual = parrafo(
    t("esc_faltas") === "Sí" &&
      `Falta con frecuencia a clases${t("esc_faltas_porque") ? `: ${t("esc_faltas_porque")}` : ""}`,
    t("esc_faltas") === "No" && "No falta con frecuencia a clases",
    t("esc_interes") && `Interés por la escuela: ${t("esc_interes").toLowerCase()}`,
    t("esc_reprobado") === "Sí" &&
      `Ha reprobado un grado${t("esc_reprobado_detalle") ? `: ${t("esc_reprobado_detalle")}` : ""}`,
    t("esc_reprobado") === "No" && "No ha reprobado ningún grado",
    con("Aprovechamiento escolar según la familia", "esc_aprovechamiento"),
    con("Intentos de solución previos", "esc_soluciones"),
    con("Quién apoya con las tareas", "esc_tareas"),
  );

  return [preescolar, primaria, actual].filter(Boolean).join("\n\n");
}

function fechaDe(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}

/** Borrador completo, en el orden en que se lee el informe. */
export function generarBorrador(d: DatosEntrevista, c: ContextoInforme): SeccionInforme[] {
  return [
    { id: "generales", titulo: "Datos generales", texto: generales(d, c) },
    { id: "motivo", titulo: "Motivo de consulta", texto: (c.motivoConsulta ?? "").trim() },
    { id: "desarrollo", titulo: "Antecedentes del desarrollo", texto: desarrollo(d) },
    { id: "familia", titulo: "Contexto familiar", texto: familia(d) },
    { id: "medica", titulo: "Historia médica", texto: medica(d) },
    { id: "escolar", titulo: "Historia escolar", texto: escolar(d) },
    { id: "observaciones", titulo: "Observaciones de la entrevista", texto: texto(d, "observaciones").trim() },
    { id: "hallazgos", titulo: "Hallazgos relevantes", texto: "" },
    { id: "areas_atencion", titulo: "Áreas de atención", texto: "" },
  ];
}

/** ¿La entrevista tiene respuestas más allá de lo precargado del expediente? */
export function entrevistaTieneDatos(d: DatosEntrevista): boolean {
  // La ficha viene precargada del expediente: solo cuentan los demás pasos.
  return PASOS.slice(1).some((p) => p.campos.some((campo) => valorLegible(campo, d) !== ""));
}
