import {
  datosIniciales,
  type DatosEntrevista,
  type Sexo,
} from "@/lib/entrevista/esquema";
import { edadLegible, hoyISO } from "@/lib/fechas";
import type { SeccionInforme } from "@/lib/informe/plantilla";
import type { DatosPortada } from "@/lib/print-portada";
import {
  calcularPagosPeriodo,
  type ModalidadPago,
  type PagoPeriodo,
} from "@/lib/paquetes";
import { totalesPaquetes } from "@/lib/paquetes-dinero";
import { createAdminClient } from "@/lib/supabase/admin";

/** Datos que ve el portal de padres para un paciente. Solo lectura. */

export interface PortalAvance {
  fecha: string;
  area: string | null;
  logros: string | null;
  recomendaciones: string | null;
  participacion: number | null;
}

export interface PortalCita {
  id: string;
  fecha: string;
  tipo: string;
  modalidad: string;
  estatus: string;
}

export interface PortalDocumento {
  nombre: string;
  tipo: string;
  url: string | null;
}

export interface PortalPago {
  id: string;
  concepto: string;
  /** Monto final (ya con descuento aplicado). */
  monto: number;
  montoBase: number;
  descuento: number;
  metodoPago: string;
  referencia: string | null;
  estatus: string;
  fecha: string | null;
  creado: string;
}

export interface PortalReporte {
  id: string;
  titulo: string;
  periodo_inicio: string | null;
  periodo_fin: string | null;
  resumen: string | null;
  logros: string | null;
  recomendaciones: string | null;
  objetivos: { descripcion: string; area: string; progreso: number }[];
  fecha: string;
}

export interface PortalConsentimiento {
  id: string;
  titulo: string;
  tipo: string;
  contenido: string | null;
  firmado: boolean;
  fecha: string | null;
  firmaData: string | null;
  firmanteNombre: string | null;
  firmanteParentesco: string | null;
  requiereDecision: boolean;
  decision: string | null;
}

export interface PortalObjetivo {
  descripcion: string;
  area: string;
  prioridad: string;
  estatus: string;
  progreso: number;
}

export interface PortalPlan {
  titulo: string;
  descripcion: string | null;
  estatus: string;
  fechaInicio: string;
  objetivos: PortalObjetivo[];
}

export interface PortalSolicitud {
  fechaPreferida: string | null;
  nota: string | null;
  estatus: string;
  creado: string;
}

export async function obtenerAvances(pacienteId: string): Promise<PortalAvance[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("sesiones")
    .select("fecha_sesion, area_trabajo, logros_sesion, recomendaciones_casa, nivel_participacion, borrador")
    .eq("paciente_id", pacienteId)
    .eq("borrador", false)
    .is("deleted_at", null)
    .order("fecha_sesion", { ascending: false })
    .limit(20);

  return (data ?? []).map((s) => ({
    fecha: s.fecha_sesion,
    area: s.area_trabajo,
    logros: s.logros_sesion,
    recomendaciones: s.recomendaciones_casa,
    participacion: s.nivel_participacion,
  }));
}

export async function obtenerProximasCitas(pacienteId: string): Promise<PortalCita[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("citas")
    .select("id, fecha_inicio, tipo, modalidad, estatus")
    .eq("paciente_id", pacienteId)
    .gte("fecha_inicio", new Date().toISOString())
    .in("estatus", ["programada", "confirmada"])
    .order("fecha_inicio", { ascending: true })
    .limit(10);

  return (data ?? []).map((c) => ({
    id: c.id,
    fecha: c.fecha_inicio,
    tipo: c.tipo,
    modalidad: c.modalidad ?? "presencial",
    estatus: c.estatus ?? "programada",
  }));
}

export async function obtenerDocumentos(pacienteId: string): Promise<PortalDocumento[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("documentos")
    .select("nombre_display, tipo, storage_path")
    .eq("paciente_id", pacienteId)
    .eq("visible_portal_padres", true)
    .order("created_at", { ascending: false });

  const docs = data ?? [];
  // URLs firmadas (1 hora) para descarga segura desde el bucket privado.
  const resultados: PortalDocumento[] = [];
  for (const d of docs) {
    const { data: signed } = await db.storage
      .from("documentos")
      .createSignedUrl(d.storage_path, 60 * 60);
    resultados.push({
      nombre: d.nombre_display,
      tipo: d.tipo,
      url: signed?.signedUrl ?? null,
    });
  }
  return resultados;
}

export async function obtenerReportesProgreso(
  pacienteId: string,
): Promise<PortalReporte[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("reportes_progreso")
    .select(
      "id, titulo, periodo_inicio, periodo_fin, resumen, logros, recomendaciones, objetivos_snapshot, created_at",
    )
    .eq("paciente_id", pacienteId)
    .eq("compartido", true)
    .order("created_at", { ascending: false })
    .limit(12);

  return (data ?? []).map((r) => ({
    id: r.id,
    titulo: r.titulo,
    periodo_inicio: r.periodo_inicio,
    periodo_fin: r.periodo_fin,
    resumen: r.resumen,
    logros: r.logros,
    recomendaciones: r.recomendaciones,
    objetivos: Array.isArray(r.objetivos_snapshot)
      ? (r.objetivos_snapshot as PortalReporte["objetivos"])
      : [],
    fecha: r.created_at,
  }));
}

export async function obtenerConsentimientos(
  pacienteId: string,
): Promise<PortalConsentimiento[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("consentimientos")
    .select(
      "id, titulo, tipo, contenido, firmado, firmado_at, firma_data, firmante_nombre, firmante_parentesco, requiere_decision, decision",
    )
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((c) => ({
    id: c.id,
    titulo: c.titulo,
    tipo: c.tipo,
    contenido: c.contenido,
    firmado: c.firmado,
    fecha: c.firmado_at,
    firmaData: c.firmado ? c.firma_data : null,
    firmanteNombre: c.firmante_nombre,
    firmanteParentesco: c.firmante_parentesco,
    requiereDecision: c.requiere_decision,
    decision: c.decision,
  }));
}

/** Plan de intervención vigente (o el más reciente) con sus objetivos y avance. */
export async function obtenerPlanActivo(
  pacienteId: string,
): Promise<PortalPlan | null> {
  const db = createAdminClient();
  const { data: planes } = await db
    .from("planes_intervencion")
    .select("id, titulo, descripcion, estatus, fecha_inicio, created_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  if (!planes || planes.length === 0) return null;
  const plan = planes.find((p) => p.estatus === "activo") ?? planes[0];

  const { data: objetivos } = await db
    .from("objetivos_intervencion")
    .select("descripcion, area, prioridad, estatus, progreso, orden")
    .eq("plan_id", plan.id)
    .order("orden", { ascending: true });

  return {
    titulo: plan.titulo,
    descripcion: plan.descripcion,
    estatus: plan.estatus,
    fechaInicio: plan.fecha_inicio,
    objetivos: (objetivos ?? []).map((o) => ({
      descripcion: o.descripcion,
      area: o.area,
      prioridad: o.prioridad,
      estatus: o.estatus,
      progreso: o.progreso,
    })),
  };
}

/** Últimas solicitudes de cita que hizo el padre, con su estatus real. */
export async function obtenerSolicitudesCita(
  pacienteId: string,
): Promise<PortalSolicitud[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("solicitudes_cita")
    .select("fecha_preferida, nota, estatus, created_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false })
    .limit(5);

  return (data ?? []).map((s) => ({
    fechaPreferida: s.fecha_preferida,
    nota: s.nota,
    estatus: s.estatus,
    creado: s.created_at,
  }));
}

export interface PortalPaquete {
  nombre: string;
  sesionesTotales: number;
  sesionesUsadas: number;
  sesionesRestantes: number;
  modalidad: ModalidadPago;
  /** Periodo del paquete ("yyyy-mm-dd"). */
  fechaInicio: string;
  fechaCorte: string;
  /** El periodo sigue corriendo (aún no pasa la fecha de corte). */
  vigente: boolean;
  /** Pagos del periodo: uno si es mensual, dos si es quincenal. */
  pagos: PagoPeriodo[];
  /** Lo que quedó sin pagar de periodos anteriores. */
  saldoAnterior: number;
}

/**
 * Paquete más reciente del paciente con su periodo y los pagos del mismo.
 * Es "vigente" mientras no pase la fecha de corte.
 */
export async function obtenerPaqueteActivo(
  pacienteId: string,
): Promise<PortalPaquete | null> {
  const db = createAdminClient();
  // Se generan los periodos mensuales que falten (renovación automática).
  await db.rpc("renovar_paquetes");

  const { data: paquetes } = await db
    .from("paquetes_paciente")
    .select(
      "id, nombre, sesiones_totales, sesiones_usadas, precio_total, modalidad, fecha, fecha_inicio, fecha_corte, created_at",
    )
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  const p = paquetes?.[0];
  if (!p) return null;

  const { data: abonos } = await db
    .from("abonos")
    .select("paquete_paciente_id, monto")
    .in("paquete_paciente_id", (paquetes ?? []).map((x) => x.id));
  const abonadoPor = new Map<string, number>();
  for (const a of abonos ?? []) {
    abonadoPor.set(
      a.paquete_paciente_id,
      (abonadoPor.get(a.paquete_paciente_id) ?? 0) + Number(a.monto),
    );
  }
  const abonado = abonadoPor.get(p.id) ?? 0;
  const saldoAnterior = totalesPaquetes(
    (paquetes ?? []).slice(1).map((x) => ({
      precio_total: Number(x.precio_total),
      modalidad: x.modalidad,
      fecha: x.fecha,
      fecha_inicio: x.fecha_inicio,
      fecha_corte: x.fecha_corte,
      created_at: x.created_at,
      abonado: abonadoPor.get(x.id) ?? 0,
    })),
    hoyISO(),
  ).porCobrar;

  const hoy = hoyISO();
  const fechaInicio = p.fecha_inicio ?? p.fecha ?? p.created_at.slice(0, 10);
  const pagos = calcularPagosPeriodo({
    precio: Number(p.precio_total),
    abonado,
    modalidad: p.modalidad,
    fechaInicio,
    fechaCorte: p.fecha_corte,
    hoy,
  });
  const fechaCorte = p.fecha_corte ?? pagos[pagos.length - 1].vence;

  return {
    nombre: p.nombre,
    sesionesTotales: p.sesiones_totales,
    sesionesUsadas: p.sesiones_usadas,
    sesionesRestantes: p.sesiones_totales - p.sesiones_usadas,
    modalidad: p.modalidad,
    fechaInicio,
    fechaCorte,
    vigente: fechaCorte >= hoy,
    pagos,
    saldoAnterior,
  };
}

export async function obtenerPagos(pacienteId: string): Promise<PortalPago[]> {
  const db = createAdminClient();

  // Abonos de los paquetes: cada uno cuenta como un pago realizado con recibo.
  const { data: paquetes } = await db
    .from("paquetes_paciente")
    .select("id, nombre")
    .eq("paciente_id", pacienteId);
  const nombrePaquete = new Map((paquetes ?? []).map((p) => [p.id, p.nombre]));
  const { data: abonos } = nombrePaquete.size
    ? await db
        .from("abonos")
        .select("id, paquete_paciente_id, monto, metodo_pago, fecha, referencia, created_at")
        .in("paquete_paciente_id", [...nombrePaquete.keys()])
        // Los que vienen de un cobro ya aparecen como ese cobro.
        .is("pago_id", null)
    : { data: [] };
  const pagosDeAbonos: PortalPago[] = (abonos ?? []).map((a) => ({
    id: a.id,
    concepto: `Abono · ${nombrePaquete.get(a.paquete_paciente_id) ?? "Paquete"}`,
    monto: Number(a.monto),
    montoBase: Number(a.monto),
    descuento: 0,
    metodoPago: a.metodo_pago ?? "efectivo",
    referencia: a.referencia,
    estatus: "pagado",
    fecha: a.fecha,
    creado: a.created_at,
  }));

  const { data } = await db
    .from("pagos")
    .select(
      "id, concepto, monto, descuento, monto_final, metodo_pago, referencia, estatus, fecha_pago, created_at",
    )
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false })
    .limit(30);

  const pagosRegistrados: PortalPago[] = (data ?? []).map((p) => ({
    id: p.id,
    concepto: p.concepto,
    monto: Number(p.monto_final ?? 0),
    montoBase: Number(p.monto ?? 0),
    descuento: Number(p.descuento ?? 0),
    metodoPago: p.metodo_pago ?? "efectivo",
    referencia: p.referencia,
    estatus: p.estatus ?? "pendiente",
    fecha: p.fecha_pago,
    creado: p.created_at,
  }));

  return [...pagosRegistrados, ...pagosDeAbonos]
    .sort((a, b) => b.creado.localeCompare(a.creado))
    .slice(0, 30);
}

// ════════════════════════════════════════════════════════════
// Entrevista inicial e informe en el portal.
// ════════════════════════════════════════════════════════════

export interface PortalEntrevista {
  datos: DatosEntrevista;
  estatus: "borrador" | "por_revisar" | "completa";
  sexo: Sexo;
  /** Ya existe una firma guardada. */
  conFirma: boolean;
}

/**
 * Entrevista del paciente para que la familia la llene. Si aún no existe,
 * se arma con lo que ya sabemos del expediente (sin guardar nada todavía).
 */
export async function obtenerEntrevistaPortal(
  pacienteId: string,
): Promise<PortalEntrevista> {
  const db = createAdminClient();
  const [{ data: pac }, { data: existente }] = await Promise.all([
    db
      .from("pacientes")
      .select(
        "nombre, apellido_paterno, apellido_materno, fecha_nacimiento, sexo, escuela, grado_escolar, turno_escolar",
      )
      .eq("id", pacienteId)
      .maybeSingle(),
    db
      .from("entrevistas_iniciales")
      .select("datos, estatus, firma_informante")
      .eq("paciente_id", pacienteId)
      .maybeSingle(),
  ]);

  const sexo = (pac?.sexo ?? null) as Sexo;
  if (existente) {
    return {
      datos: (existente.datos ?? {}) as DatosEntrevista,
      estatus: existente.estatus,
      sexo,
      conFirma: Boolean(existente.firma_informante),
    };
  }

  const { data: tutores } = await db
    .from("tutores")
    .select("parentesco, nombre_completo, telefono_principal, ocupacion, nivel_estudios")
    .eq("paciente_id", pacienteId);

  return {
    datos: pac ? datosIniciales({ paciente: pac, tutores: tutores ?? [] }, hoyISO()) : {},
    estatus: "borrador",
    sexo,
    conFirma: false,
  };
}

export interface PortalInforme {
  secciones: SeccionInforme[];
  evaluadoras: string[];
  portada: DatosPortada;
}

/** Informe psicopedagógico, solo si está final y la terapeuta lo compartió. */
export async function obtenerInformeCompartido(
  pacienteId: string,
): Promise<PortalInforme | null> {
  const db = createAdminClient();
  const { data: informe } = await db
    .from("informes_psicopedagogicos")
    .select("secciones, evaluadoras")
    .eq("paciente_id", pacienteId)
    .eq("estatus", "final")
    .eq("compartido_portal", true)
    .maybeSingle();
  if (!informe) return null;

  const { data: pac } = await db
    .from("pacientes")
    .select(
      "nombre, apellido_paterno, apellido_materno, fecha_nacimiento, grado_escolar, escuela, numero_expediente",
    )
    .eq("id", pacienteId)
    .maybeSingle();
  if (!pac) return null;

  const evaluadoras = informe.evaluadoras ?? [];
  return {
    secciones: (informe.secciones ?? []) as unknown as SeccionInforme[],
    evaluadoras,
    portada: {
      titulo: "INFORME PSICOPEDAGÓGICO",
      nombre_paciente: [pac.nombre, pac.apellido_paterno, pac.apellido_materno]
        .filter(Boolean)
        .join(" "),
      edad: edadLegible(pac.fecha_nacimiento),
      grado: pac.grado_escolar,
      escuela: pac.escuela,
      evaluadores: evaluadoras,
      fecha_informe: hoyISO(),
      numero_expediente: pac.numero_expediente,
    },
  };
}

// ════════════════════════════════════════════════════════════
// Gráficas de avance del portal de padres.
// Todo sale de lo que el equipo llena en cada consulta: las sesiones
// (participación, área trabajada y ánimo), los seguimientos de los
// objetivos del plan y el resultado de las citas. Nada es simulado.
// ════════════════════════════════════════════════════════════

export interface PuntoParticipacion {
  /** Fecha de la sesión (ISO). */
  fecha: string;
  /** Número de sesión, para el eje. */
  numero: number;
  /** 1 a 5, como lo registró la terapeuta. */
  nivel: number;
}

export interface AreaTrabajada {
  area: string;
  sesiones: number;
}

export interface PuntoAvance {
  /** Fecha del seguimiento (ISO). */
  fecha: string;
  /** Promedio de avance de los objetivos del plan, 0-100. */
  promedio: number;
}

export interface AvanceArea {
  area: string;
  /** Promedio de avance de los objetivos de esa área (0-100). */
  promedio: number;
  objetivos: number;
}

export interface ResumenObjetivos {
  total: number;
  logrados: number;
  enProgreso: number;
  pendientes: number;
}

export interface AnimoSesion {
  etiqueta: string;
  clave: string;
  sesiones: number;
}

export interface SesionesMes {
  /** Etiqueta corta: "ago 26". */
  mes: string;
  sesiones: number;
}

export interface ResumenAsistencia {
  /** Citas que ya pasaron y tienen resultado registrado. */
  total: number;
  asistio: number;
  cancelo: number;
  noAsistio: number;
  porcentaje: number | null;
}

export interface PortalGraficas {
  participacion: PuntoParticipacion[];
  areas: AreaTrabajada[];
  avance: PuntoAvance[];
  avancePorArea: AvanceArea[];
  objetivos: ResumenObjetivos | null;
  animo: AnimoSesion[];
  sesionesPorMes: SesionesMes[];
  asistencia: ResumenAsistencia;
  /** Avance promedio actual de los objetivos del plan (0-100). */
  avanceActual: number | null;
  /** Sesiones registradas (no borradores). */
  sesionesRegistradas: number;
  /** Promedio de participación de las últimas sesiones (1-5). */
  participacionPromedio: number | null;
}

const AREA_SESION_LABEL: Record<string, string> = {
  lectura: "Lectura",
  escritura: "Escritura",
  matematicas: "Matemáticas",
  atencion: "Atención",
  memoria: "Memoria",
  lenguaje: "Lenguaje",
  socio_emocional: "Socioemocional",
  motor: "Motor",
  otro: "Otro",
};

const AREA_OBJETIVO_LABEL: Record<string, string> = {
  lenguaje: "Lenguaje",
  aprendizaje: "Aprendizaje",
  conducta: "Conducta",
  motriz: "Motriz",
  socioemocional: "Socioemocional",
  atencion: "Atención",
  autonomia: "Autonomía",
  otro: "Otro",
};

/** El orden es una escala: de mejor a peor ánimo. */
const ANIMO_ESCALA = [
  { clave: "muy_bien", etiqueta: "Muy bien" },
  { clave: "bien", etiqueta: "Bien" },
  { clave: "regular", etiqueta: "Regular" },
  { clave: "mal", etiqueta: "Mal" },
  { clave: "muy_mal", etiqueta: "Muy mal" },
];

const MES_CORTO = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/**
 * Arma todas las series de las gráficas del portal a partir de los
 * registros clínicos reales del paciente.
 */
export async function obtenerGraficas(
  pacienteId: string,
): Promise<PortalGraficas> {
  const db = createAdminClient();

  const [{ data: sesiones }, { data: citas }] = await Promise.all([
    db
      .from("sesiones")
      .select(
        "fecha_sesion, numero_sesion, area_trabajo, nivel_participacion, humor_paciente",
      )
      .eq("paciente_id", pacienteId)
      .eq("borrador", false)
      .is("deleted_at", null)
      .order("fecha_sesion", { ascending: true }),
    db
      .from("citas")
      .select("estatus, fecha_inicio")
      .eq("paciente_id", pacienteId)
      .lt("fecha_inicio", new Date().toISOString()),
  ]);

  const todas = sesiones ?? [];

  // ── Participación sesión por sesión ──
  const participacion: PuntoParticipacion[] = todas
    .filter((s) => s.nivel_participacion != null)
    .map((s) => ({
      fecha: s.fecha_sesion,
      numero: s.numero_sesion,
      nivel: Number(s.nivel_participacion),
    }))
    // En la gráfica caben cómodamente las últimas 12 sesiones.
    .slice(-12);

  const participacionPromedio = participacion.length
    ? Number(
        (
          participacion.reduce((s, p) => s + p.nivel, 0) / participacion.length
        ).toFixed(1),
      )
    : null;

  // ── Áreas trabajadas ──
  const cuentaAreas = new Map<string, number>();
  for (const s of todas) {
    if (!s.area_trabajo) continue;
    const etiqueta = AREA_SESION_LABEL[s.area_trabajo] ?? s.area_trabajo;
    cuentaAreas.set(etiqueta, (cuentaAreas.get(etiqueta) ?? 0) + 1);
  }
  const areas: AreaTrabajada[] = [...cuentaAreas.entries()]
    .map(([area, sesionesArea]) => ({ area, sesiones: sesionesArea }))
    .sort((a, b) => b.sesiones - a.sesiones);

  // ── Ánimo en las sesiones (escala de mejor a peor) ──
  const cuentaAnimo = new Map<string, number>();
  for (const s of todas) {
    if (!s.humor_paciente) continue;
    cuentaAnimo.set(
      s.humor_paciente,
      (cuentaAnimo.get(s.humor_paciente) ?? 0) + 1,
    );
  }
  const animo: AnimoSesion[] = ANIMO_ESCALA.map((a) => ({
    ...a,
    sesiones: cuentaAnimo.get(a.clave) ?? 0,
  })).filter(() => cuentaAnimo.size > 0);

  // ── Sesiones por mes (constancia de la terapia) ──
  const cuentaMes = new Map<string, number>();
  for (const s of todas) {
    const d = new Date(`${s.fecha_sesion}T12:00:00`);
    const clave = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`;
    cuentaMes.set(clave, (cuentaMes.get(clave) ?? 0) + 1);
  }
  const sesionesPorMes: SesionesMes[] = [...cuentaMes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([clave, sesionesMes]) => {
      const [anio, mes] = clave.split("-");
      return {
        mes: `${MES_CORTO[Number(mes)]} ${anio!.slice(2)}`,
        sesiones: sesionesMes,
      };
    });

  // ── Asistencia a las citas que ya pasaron ──
  const listaCitas = citas ?? [];
  const asistio = listaCitas.filter((c) => c.estatus === "completada").length;
  const cancelo = listaCitas.filter(
    (c) => c.estatus === "cancelada" || c.estatus === "reagendada",
  ).length;
  const noAsistio = listaCitas.filter((c) => c.estatus === "no_asistio").length;
  const totalConResultado = asistio + cancelo + noAsistio;
  const asistencia: ResumenAsistencia = {
    total: totalConResultado,
    asistio,
    cancelo,
    noAsistio,
    porcentaje: totalConResultado
      ? Math.round((asistio / totalConResultado) * 100)
      : null,
  };

  // ── Objetivos del plan: avance en el tiempo, por área y por estatus ──
  const { data: planes } = await db
    .from("planes_intervencion")
    .select("id, estatus, created_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  const plan =
    (planes ?? []).find((p) => p.estatus === "activo") ?? (planes ?? [])[0];

  let avance: PuntoAvance[] = [];
  let avancePorArea: AvanceArea[] = [];
  let objetivos: ResumenObjetivos | null = null;
  let avanceActual: number | null = null;

  if (plan) {
    const { data: filas } = await db
      .from("objetivos_intervencion")
      .select("id, area, estatus, progreso")
      .eq("plan_id", plan.id);

    const lista = filas ?? [];
    if (lista.length > 0) {
      avanceActual = Math.round(
        lista.reduce((s, o) => s + Number(o.progreso ?? 0), 0) / lista.length,
      );

      objetivos = {
        total: lista.length,
        logrados: lista.filter((o) => o.estatus === "logrado").length,
        enProgreso: lista.filter((o) => o.estatus === "en_progreso").length,
        pendientes: lista.filter((o) => o.estatus === "pendiente").length,
      };

      const porArea = new Map<string, { suma: number; n: number }>();
      for (const o of lista) {
        const etiqueta = AREA_OBJETIVO_LABEL[o.area] ?? o.area;
        const acc = porArea.get(etiqueta) ?? { suma: 0, n: 0 };
        acc.suma += Number(o.progreso ?? 0);
        acc.n += 1;
        porArea.set(etiqueta, acc);
      }
      avancePorArea = [...porArea.entries()]
        .map(([area, { suma, n }]) => ({
          area,
          promedio: Math.round(suma / n),
          objetivos: n,
        }))
        .sort((a, b) => b.promedio - a.promedio);

      const { data: seguimientos } = await db
        .from("objetivo_seguimientos")
        .select("objetivo_id, fecha, progreso")
        .in(
          "objetivo_id",
          lista.map((o) => o.id),
        )
        .order("fecha", { ascending: true });

      // Cada objetivo arranca en 0; en cada fecha con seguimiento se
      // recalcula el promedio del plan con el último valor conocido de
      // cada objetivo. Así la curva refleja el avance real acumulado.
      const ultimo = new Map<string, number>(lista.map((o) => [o.id, 0]));
      const porFecha = new Map<string, number>();
      for (const s of seguimientos ?? []) {
        ultimo.set(s.objetivo_id, Number(s.progreso ?? 0));
        const suma = [...ultimo.values()].reduce((a, b) => a + b, 0);
        porFecha.set(s.fecha, Math.round(suma / lista.length));
      }
      avance = [...porFecha.entries()].map(([fecha, promedio]) => ({
        fecha,
        promedio,
      }));
    }
  }

  return {
    participacion,
    areas,
    avance,
    avancePorArea,
    objetivos,
    animo,
    sesionesPorMes,
    asistencia,
    avanceActual,
    sesionesRegistradas: todas.length,
    participacionPromedio,
  };
}

/** Datos del consultorio que necesita el recibo membretado del portal. */
export async function obtenerConfigRecibos() {
  const db = createAdminClient();
  const { data } = await db
    .from("configuracion")
    .select(
      "nombre_consultorio, slogan, direccion, telefono, email, instagram, facebook, logo_url, membrete_url",
    )
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

/** Número de expediente del paciente, para encabezar los PDF del portal. */
export async function obtenerExpediente(
  pacienteId: string,
): Promise<string | null> {
  const db = createAdminClient();
  const { data } = await db
    .from("pacientes")
    .select("numero_expediente")
    .eq("id", pacienteId)
    .maybeSingle();
  return data?.numero_expediente ?? null;
}
