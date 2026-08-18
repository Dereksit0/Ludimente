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
  titulo: string;
  tipo: string;
  firmado: boolean;
  fecha: string | null;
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

export interface PortalRecurso {
  titulo: string;
  descripcion: string | null;
  categoria: string;
  url: string | null;
  etiquetas: string[];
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
    .select("titulo, tipo, firmado, firmado_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((c) => ({
    titulo: c.titulo,
    tipo: c.tipo,
    firmado: c.firmado,
    fecha: c.firmado_at,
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

/** Recursos de la biblioteca acordes a la edad del paciente. */
export async function obtenerRecursosParaFamilia(
  pacienteId: string,
): Promise<PortalRecurso[]> {
  const db = createAdminClient();
  const { data: pac } = await db
    .from("pacientes")
    .select("fecha_nacimiento")
    .eq("id", pacienteId)
    .maybeSingle();

  let edad: number | null = null;
  if (pac?.fecha_nacimiento) {
    const nacimiento = new Date(pac.fecha_nacimiento);
    const hoy = new Date();
    edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
  }

  const { data } = await db
    .from("recursos")
    .select("titulo, descripcion, categoria, url, etiquetas, edad_min, edad_max")
    .order("created_at", { ascending: false })
    .limit(40);

  const acordes = (data ?? []).filter((r) => {
    if (edad === null) return true;
    if (r.edad_min !== null && edad < r.edad_min) return false;
    if (r.edad_max !== null && edad > r.edad_max) return false;
    return true;
  });

  return acordes.slice(0, 8).map((r) => ({
    titulo: r.titulo,
    descripcion: r.descripcion,
    categoria: r.categoria,
    url: r.url,
    etiquetas: r.etiquetas,
  }));
}

export interface PortalPaquete {
  nombre: string;
  sesionesTotales: number;
  sesionesUsadas: number;
  sesionesRestantes: number;
}

/** Paquete de sesiones vigente (con sesiones disponibles), si tiene uno. */
export async function obtenerPaqueteActivo(
  pacienteId: string,
): Promise<PortalPaquete | null> {
  const db = createAdminClient();
  const { data: paquetes } = await db
    .from("paquetes_paciente")
    .select("nombre, sesiones_totales, sesiones_usadas, created_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  const activo = (paquetes ?? []).find(
    (p) => p.sesiones_totales - p.sesiones_usadas > 0,
  );
  if (!activo) return null;

  return {
    nombre: activo.nombre,
    sesionesTotales: activo.sesiones_totales,
    sesionesUsadas: activo.sesiones_usadas,
    sesionesRestantes: activo.sesiones_totales - activo.sesiones_usadas,
  };
}

export async function obtenerPagos(pacienteId: string): Promise<PortalPago[]> {
  const db = createAdminClient();
  const { data } = await db
    .from("pagos")
    .select(
      "id, concepto, monto, descuento, monto_final, metodo_pago, referencia, estatus, fecha_pago, created_at",
    )
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false })
    .limit(30);

  return (data ?? []).map((p) => ({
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
}

// ════════════════════════════════════════════════════════════
// Gráficas de avance del portal de padres.
// Todo sale de lo que el equipo llena en cada consulta: las sesiones
// (nivel de participación y área trabajada) y los seguimientos de los
// objetivos del plan de intervención. Nada es simulado.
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

export interface PortalGraficas {
  participacion: PuntoParticipacion[];
  areas: AreaTrabajada[];
  avance: PuntoAvance[];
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

/**
 * Arma las series de las gráficas del portal a partir de los registros
 * clínicos reales del paciente.
 */
export async function obtenerGraficas(
  pacienteId: string,
): Promise<PortalGraficas> {
  const db = createAdminClient();

  // ── Sesiones finalizadas: participación y áreas ──
  const { data: sesiones } = await db
    .from("sesiones")
    .select("fecha_sesion, numero_sesion, area_trabajo, nivel_participacion")
    .eq("paciente_id", pacienteId)
    .eq("borrador", false)
    .is("deleted_at", null)
    .order("fecha_sesion", { ascending: true });

  const todas = sesiones ?? [];

  const participacion: PuntoParticipacion[] = todas
    .filter((s) => s.nivel_participacion != null)
    .map((s) => ({
      fecha: s.fecha_sesion,
      numero: s.numero_sesion,
      nivel: Number(s.nivel_participacion),
    }))
    // En la gráfica caben cómodamente las últimas 12 sesiones.
    .slice(-12);

  const cuentaAreas = new Map<string, number>();
  for (const s of todas) {
    if (!s.area_trabajo) continue;
    const etiqueta = AREA_SESION_LABEL[s.area_trabajo] ?? s.area_trabajo;
    cuentaAreas.set(etiqueta, (cuentaAreas.get(etiqueta) ?? 0) + 1);
  }
  const areas: AreaTrabajada[] = [...cuentaAreas.entries()]
    .map(([area, sesionesArea]) => ({ area, sesiones: sesionesArea }))
    .sort((a, b) => b.sesiones - a.sesiones);

  const participacionPromedio = participacion.length
    ? Number(
        (
          participacion.reduce((s, p) => s + p.nivel, 0) / participacion.length
        ).toFixed(1),
      )
    : null;

  // ── Avance de los objetivos del plan a lo largo del tiempo ──
  const { data: planes } = await db
    .from("planes_intervencion")
    .select("id, estatus, created_at")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });

  const plan =
    (planes ?? []).find((p) => p.estatus === "activo") ?? (planes ?? [])[0];

  let avance: PuntoAvance[] = [];
  let avanceActual: number | null = null;

  if (plan) {
    const { data: objetivos } = await db
      .from("objetivos_intervencion")
      .select("id, progreso")
      .eq("plan_id", plan.id);

    const lista = objetivos ?? [];
    if (lista.length > 0) {
      avanceActual = Math.round(
        lista.reduce((s, o) => s + Number(o.progreso ?? 0), 0) / lista.length,
      );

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
