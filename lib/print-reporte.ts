import type { ReportesData } from "@/hooks/use-reportes";
import {
  abrirDocumentoMembretado,
  escMembrete as esc,
  type ConfigMembrete,
} from "@/lib/print-membrete";

const mx = (n: number) =>
  `$${Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

interface OpcionesReporte {
  desde: string;
  hasta: string;
  terapeuta: string;
  esAdmin: boolean;
}

/** Abre una ventana imprimible (Guardar como PDF) con el reporte membretado. */
export function imprimirReporte(
  data: ReportesData,
  op: OpcionesReporte,
  config?: ConfigMembrete,
) {
  const tabla = (
    titulo: string,
    filas: { nombre: string; total: number }[],
    money = false,
  ) =>
    filas.length
      ? `<h2>${esc(titulo)}</h2><table><tbody>${filas
          .map(
            (f) =>
              `<tr><td>${esc(f.nombre)}</td><td class="right">${
                money ? mx(f.total) : f.total
              }</td></tr>`,
          )
          .join("")}</tbody></table>`
      : "";

  const body = `
  <p class="lm-doc-title">Reporte de indicadores</p>
  <p class="lm-doc-sub">Periodo ${esc(op.desde || "últimos 6 meses")} a ${esc(
    op.hasta || "hoy",
  )} · Terapeuta: ${esc(op.terapeuta)}</p>

  <div class="stats">
    <div class="stat">Pacientes<b>${data.totales.pacientes}</b></div>
    <div class="stat">Citas en periodo<b>${data.totales.citasRango}</b></div>
    <div class="stat">Asistencia<b>${data.totales.tasaAsistencia}%</b></div>
    <div class="stat">Ocupación<b>${data.totales.ocupacionPct}%</b></div>
    ${op.esAdmin ? `<div class="stat">Ingresos<b>${mx(data.totales.ingresosRango)}</b></div>` : ""}
  </div>

  ${tabla("Pacientes por estatus", data.pacientesPorEstatus)}
  ${tabla("Citas por estatus", data.citasPorEstatus)}
  ${tabla("Ausentismo por paciente", data.ausentismoPorPaciente)}
  ${tabla("Pacientes por terapeuta", data.pacientesPorTerapeuta)}
  ${tabla("Diagnósticos más frecuentes", data.diagnosticosTop)}
  ${
    op.esAdmin
      ? tabla(
          "Ingresos por mes",
          data.ingresosPorMes.map((m) => ({ nombre: m.mes, total: m.total })),
          true,
        )
      : ""
  }`;

  abrirDocumentoMembretado({
    titulo: "Reporte de indicadores - Ludimente",
    bodyHtml: body,
    config,
    extraCss: `
      .stats{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
      .stat{flex:1;min-width:110px;border:1px solid #e2d9ee;border-radius:10px;
            padding:8px 10px;font-size:11px;color:#7a6a90;background:rgba(237,224,248,.35)}
      .stat b{display:block;font-size:19px;color:#4A4A5A}
    `,
  });
}
