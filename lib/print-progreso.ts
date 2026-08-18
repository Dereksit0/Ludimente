import type { ObjetivoSnapshot, ReporteListItem } from "@/hooks/use-reportes-progreso";
import {
  abrirDocumentoMembretado,
  escMembrete as esc,
  type ConfigMembrete,
} from "@/lib/print-membrete";
import { portadaHtml, type DatosPortada } from "@/lib/print-portada";
import { AREA_OBJETIVO_LABEL, ESTATUS_OBJETIVO_LABEL } from "@/types/app.types";
import type { AreaObjetivo, EstatusObjetivo } from "@/types/database.types";

const fecha = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("es-MX") : "";

/**
 * Reporte listo para imprimir, sin depender de la forma exacta de la fila
 * de la base. Así lo puede imprimir tanto el expediente como el portal de
 * padres (que solo recibe los campos publicables).
 */
export interface ReporteImprimible {
  titulo: string;
  pacienteNombre: string;
  expediente?: string | null;
  periodoInicio?: string | null;
  periodoFin?: string | null;
  /** Fecha de emisión (ISO). */
  emitido: string;
  resumen?: string | null;
  logros?: string | null;
  recomendaciones?: string | null;
  objetivos: {
    descripcion: string;
    area: string;
    progreso: number;
    estatus?: string | null;
  }[];
}

/**
 * Abre una ventana imprimible (Guardar como PDF) con el reporte de progreso,
 * en la hoja membretada. Con `portada` se agrega la carátula como página 1.
 */
export function imprimirReporteProgreso(
  reporte: ReporteListItem,
  config?: ConfigMembrete,
  portada?: DatosPortada | null,
) {
  const snapshot =
    (reporte.objetivos_snapshot as unknown as ObjetivoSnapshot[]) ?? [];
  imprimirReporte(
    {
      titulo: reporte.titulo,
      pacienteNombre: reporte.paciente_nombre,
      expediente: reporte.expediente,
      periodoInicio: reporte.periodo_inicio,
      periodoFin: reporte.periodo_fin,
      emitido: reporte.created_at,
      resumen: reporte.resumen,
      logros: reporte.logros,
      recomendaciones: reporte.recomendaciones,
      objetivos: snapshot.map((o) => ({
        descripcion: o.descripcion,
        area: o.area,
        progreso: o.progreso,
        estatus: o.estatus,
      })),
    },
    config,
    portada,
  );
}

/** Imprime un reporte de progreso ya normalizado, en la hoja membretada. */
export function imprimirReporte(
  reporte: ReporteImprimible,
  config?: ConfigMembrete,
  portada?: DatosPortada | null,
) {
  const objetivos = reporte.objetivos;

  const filasObjetivos = objetivos
    .map(
      (o) => `<tr>
        <td>${esc(o.descripcion)}</td>
        <td>${esc(AREA_OBJETIVO_LABEL[o.area as AreaObjetivo] ?? o.area)}</td>
        <td class="right">${esc(o.progreso)}%</td>
        <td>${esc(ESTATUS_OBJETIVO_LABEL[o.estatus as EstatusObjetivo] ?? o.estatus ?? "")}</td>
      </tr>`,
    )
    .join("");

  const periodo =
    reporte.periodoInicio || reporte.periodoFin
      ? `${fecha(reporte.periodoInicio)} — ${fecha(reporte.periodoFin)}`
      : "";

  const bloque = (titulo: string, texto?: string | null) =>
    texto && texto.trim()
      ? `<h2>${esc(titulo)}</h2><p class="texto">${esc(texto)}</p>`
      : "";

  const body = `
  <p class="lm-doc-title">Reporte de progreso</p>
  <p class="lm-doc-sub">${esc(reporte.titulo)}</p>

  <div class="lm-meta">
    <span><strong>Paciente:</strong> ${esc(reporte.pacienteNombre)}</span>
    ${reporte.expediente ? `<span><strong>Expediente:</strong> ${esc(reporte.expediente)}</span>` : ""}
    ${periodo ? `<span><strong>Periodo:</strong> ${esc(periodo)}</span>` : ""}
    <span><strong>Emitido:</strong> ${esc(fecha(reporte.emitido))}</span>
  </div>

  ${bloque("Resumen del periodo", reporte.resumen)}
  ${bloque("Logros destacados", reporte.logros)}

  ${
    objetivos.length
      ? `<h2>Avance de objetivos</h2>
         <table>
           <thead><tr><th>Objetivo</th><th>Área</th><th class="right">Avance</th><th>Estado</th></tr></thead>
           <tbody>${filasObjetivos}</tbody>
         </table>`
      : ""
  }

  ${bloque("Recomendaciones para casa", reporte.recomendaciones)}

  <div class="lm-firma">Nombre y firma del profesional</div>
  <p class="lm-nota">Documento informativo para la familia.</p>`;

  abrirDocumentoMembretado({
    titulo: `Reporte de progreso - ${reporte.pacienteNombre}`,
    bodyHtml: body,
    config,
    extraCss: `.texto{white-space:pre-line}`,
    portadaHtml: portada ? portadaHtml(portada, config) : undefined,
  });
}
