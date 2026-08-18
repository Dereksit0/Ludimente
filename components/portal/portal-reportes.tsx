"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Download, LineChart as IconoLinea } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import type { PortalReporte } from "@/lib/portal/data";
import type { ConfigMembrete } from "@/lib/print-membrete";
import { imprimirReporte } from "@/lib/print-progreso";

/**
 * Reportes de progreso que el equipo comparte con la familia.
 *
 * Además del texto de cada reporte, muestra cómo cambió el promedio de los
 * objetivos de un reporte al siguiente (una sola serie, en el lila de
 * marca) y permite descargar cada reporte en PDF membretado.
 */

const MARCA = "#9B70C4";
const REJILLA = "#EDE0F8";
const TINTA_SUAVE = "#7A7A8A";

const dia = (iso: string) => format(parseISO(iso), "d MMM", { locale: es });
const diaLargo = (iso: string) =>
  format(parseISO(iso), "d 'de' MMMM yyyy", { locale: es });

const promedioDe = (r: PortalReporte) =>
  r.objetivos.length
    ? Math.round(
        r.objetivos.reduce((s, o) => s + o.progreso, 0) / r.objetivos.length,
      )
    : null;

export function PortalReportes({
  reportes,
  pacienteNombre,
  expediente,
  config,
}: {
  reportes: PortalReporte[];
  pacienteNombre: string;
  expediente?: string | null;
  config: ConfigMembrete;
}) {
  // Del más viejo al más nuevo, para que la línea del tiempo se lea de
  // izquierda a derecha.
  const serie = [...reportes]
    .reverse()
    .map((r) => ({ fecha: r.fecha, titulo: r.titulo, promedio: promedioDe(r) }))
    .filter((p): p is { fecha: string; titulo: string; promedio: number } =>
      p.promedio !== null,
    );

  function descargar(r: PortalReporte) {
    imprimirReporte(
      {
        titulo: r.titulo,
        pacienteNombre,
        expediente,
        periodoInicio: r.periodo_inicio,
        periodoFin: r.periodo_fin,
        emitido: r.fecha,
        resumen: r.resumen,
        logros: r.logros,
        recomendaciones: r.recomendaciones,
        objetivos: r.objetivos,
      },
      config,
    );
  }

  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <IconoLinea className="h-5 w-5 text-luda-lila-dark" /> Reportes de
          progreso
        </LudaCardTitle>
        <p className="text-xs text-luda-gris-light">
          Los informes que el equipo comparte contigo. Puedes descargar cada
          uno en PDF.
        </p>
      </LudaCardHeader>

      <LudaCardContent className="space-y-5">
        {reportes.length === 0 && (
          <p className="text-sm text-luda-gris-light">
            Aún no hay reportes compartidos contigo.
          </p>
        )}

        {/* ── Cómo cambió el avance entre reportes ── */}
        {serie.length > 1 && (
          <section>
            <h4 className="text-sm font-bold text-luda-gris">
              Avance de un reporte a otro
            </h4>
            <p className="mb-2 text-xs text-luda-gris-light">
              Promedio de los objetivos en cada reporte compartido.
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={serie}
                  margin={{ top: 8, right: 16, bottom: 0, left: -18 }}
                >
                  <CartesianGrid
                    stroke={REJILLA}
                    strokeWidth={1}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="fecha"
                    tickFormatter={dia}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="rounded-xl border border-luda-lila/25 bg-white px-3 py-2 shadow-luda">
                          <p className="text-xs text-luda-gris-light">
                            {String(payload[0]!.payload.titulo)} ·{" "}
                            {diaLargo(String(payload[0]!.payload.fecha))}
                          </p>
                          <p className="text-sm font-bold text-luda-gris">
                            {payload[0]!.value}% de avance
                          </p>
                        </div>
                      ) : null
                    }
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="promedio"
                    stroke={MARCA}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dot={{ r: 4, fill: MARCA, stroke: "#fff", strokeWidth: 2 }}
                    activeDot={{
                      r: 5,
                      fill: MARCA,
                      stroke: "#fff",
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-xs text-luda-gris-light">
              Del primer reporte ({serie[0]!.promedio}%) al más reciente (
              {serie[serie.length - 1]!.promedio}%).
            </p>
          </section>
        )}

        {/* ── Cada reporte ── */}
        {reportes.map((r) => {
          const prom = promedioDe(r);
          return (
            <article
              key={r.id}
              className="rounded-xl border border-luda-lila/15 p-4"
            >
              <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-luda-lila-dark">
                    {r.titulo}
                  </p>
                  <p className="text-xs text-luda-gris-light">
                    {diaLargo(r.fecha)}
                    {r.periodo_inicio && r.periodo_fin
                      ? ` · Periodo ${dia(r.periodo_inicio)} a ${dia(r.periodo_fin)}`
                      : ""}
                    {prom !== null ? ` · Avance promedio ${prom}%` : ""}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => descargar(r)}>
                  <Download className="h-4 w-4" /> PDF
                </Button>
              </div>

              {r.resumen && (
                <p className="mt-2 text-sm text-luda-gris">{r.resumen}</p>
              )}
              {r.logros && (
                <p className="mt-1 text-sm text-luda-gris">
                  <span className="font-semibold">Logros: </span>
                  {r.logros}
                </p>
              )}

              {r.objetivos.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {r.objetivos.map((o, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between text-xs text-luda-gris">
                        <span className="min-w-0 truncate pr-2">
                          {o.descripcion}
                        </span>
                        <span className="shrink-0 font-semibold">
                          {o.progreso}%
                        </span>
                      </div>
                      <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-luda-lila-light">
                        <div
                          className="h-full rounded-r-full"
                          style={{
                            width: `${Math.max(o.progreso, 1)}%`,
                            backgroundColor: MARCA,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {r.recomendaciones && (
                <p className="mt-3 text-sm text-luda-gris">
                  <span className="font-semibold">Para casa: </span>
                  {r.recomendaciones}
                </p>
              )}
            </article>
          );
        })}
      </LudaCardContent>
    </LudaCard>
  );
}
