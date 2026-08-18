"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Sparkles, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import type { PortalGraficas } from "@/lib/portal/data";

/**
 * Gráficas del avance del niño para la familia.
 *
 * Cada gráfica lleva UNA sola serie, así que va en un solo color de marca
 * (#9B70C4, validado en contraste sobre blanco) y no necesita leyenda: el
 * título dice qué se está viendo. Las cifras exactas quedan siempre
 * visibles en texto debajo de cada gráfica, para quien no distinga bien
 * los colores o imprima la página.
 */

const MARCA = "#9B70C4";
const REJILLA = "#EDE0F8";
const TINTA_SUAVE = "#7A7A8A";

const NIVEL_TEXTO: Record<number, string> = {
  1: "Muy baja",
  2: "Baja",
  3: "Regular",
  4: "Buena",
  5: "Excelente",
};

const dia = (iso: string) => format(parseISO(iso), "d MMM", { locale: es });
const diaLargo = (iso: string) =>
  format(parseISO(iso), "d 'de' MMMM yyyy", { locale: es });

/** Caja del tooltip, con los tokens de texto (nunca el color de la serie). */
function CajaTooltip({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  return (
    <div className="rounded-xl border border-luda-lila/25 bg-white px-3 py-2 shadow-luda">
      <p className="text-xs text-luda-gris-light">{titulo}</p>
      <p className="text-sm font-bold text-luda-gris">{valor}</p>
    </div>
  );
}

export function PortalGraficasAvance({ datos }: { datos: PortalGraficas }) {
  const { participacion, areas, avance, avanceActual, participacionPromedio } =
    datos;

  const hayAlgo =
    participacion.length > 0 || areas.length > 0 || avance.length > 0;

  if (!hayAlgo) {
    return (
      <LudaCard>
        <LudaCardHeader>
          <LudaCardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-luda-lila-dark" /> Avance de{" "}
            {datos.sesionesRegistradas === 0 ? "tu hijo/a" : "las sesiones"}
          </LudaCardTitle>
        </LudaCardHeader>
        <LudaCardContent>
          <p className="text-sm text-luda-gris-light">
            En cuanto tengan sesiones registradas, aquí verás las gráficas del
            avance.
          </p>
        </LudaCardContent>
      </LudaCard>
    );
  }

  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-luda-lila-dark" /> Avance de tu
          hijo/a
        </LudaCardTitle>
        <p className="text-xs text-luda-gris-light">
          Sale de lo que la terapeuta registra en cada consulta.
        </p>
      </LudaCardHeader>

      <LudaCardContent className="space-y-7">
        {/* ── Resumen: las cifras que encabezan todo ── */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {avanceActual !== null && (
            <div className="rounded-xl bg-luda-lila-light/50 px-4 py-3">
              <p className="text-xs font-semibold text-luda-gris-light">
                Avance del plan
              </p>
              <p className="text-2xl font-bold text-luda-gris">
                {avanceActual}%
              </p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${avanceActual}%`,
                    backgroundColor: MARCA,
                  }}
                />
              </div>
            </div>
          )}
          <div className="rounded-xl bg-luda-lila-light/50 px-4 py-3">
            <p className="text-xs font-semibold text-luda-gris-light">
              Sesiones registradas
            </p>
            <p className="text-2xl font-bold text-luda-gris">
              {datos.sesionesRegistradas}
            </p>
          </div>
          {participacionPromedio !== null && (
            <div className="rounded-xl bg-luda-lila-light/50 px-4 py-3">
              <p className="text-xs font-semibold text-luda-gris-light">
                Participación promedio
              </p>
              <p className="text-2xl font-bold text-luda-gris">
                {participacionPromedio}
                <span className="text-sm font-semibold text-luda-gris-light">
                  {" "}
                  de 5
                </span>
              </p>
            </div>
          )}
        </div>

        {/* ── Avance de los objetivos en el tiempo ── */}
        {avance.length > 1 && (
          <section>
            <h4 className="text-sm font-bold text-luda-gris">
              Cómo ha avanzado el plan
            </h4>
            <p className="mb-2 text-xs text-luda-gris-light">
              Promedio de los objetivos del plan, cada vez que la terapeuta
              registró un avance.
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={avance}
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
                        <CajaTooltip
                          titulo={diaLargo(String(payload[0]!.payload.fecha))}
                          valor={`${payload[0]!.value}% de avance`}
                        />
                      ) : null
                    }
                  />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="promedio"
                    stroke={MARCA}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill={MARCA}
                    fillOpacity={0.1}
                    dot={{ r: 4, fill: MARCA, stroke: "#fff", strokeWidth: 2 }}
                    activeDot={{
                      r: 5,
                      fill: MARCA,
                      stroke: "#fff",
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1 text-xs text-luda-gris-light">
              Del {diaLargo(avance[0]!.fecha)} ({avance[0]!.promedio}%) al{" "}
              {diaLargo(avance[avance.length - 1]!.fecha)} (
              {avance[avance.length - 1]!.promedio}%).
            </p>
          </section>
        )}

        {/* ── Participación por sesión ── */}
        {participacion.length > 1 && (
          <section>
            <h4 className="text-sm font-bold text-luda-gris">
              Participación en cada sesión
            </h4>
            <p className="mb-2 text-xs text-luda-gris-light">
              Qué tan participativo estuvo, del 1 (muy baja) al 5 (excelente).
            </p>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={participacion}
                  margin={{ top: 8, right: 16, bottom: 0, left: -26 }}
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
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <CajaTooltip
                          titulo={diaLargo(String(payload[0]!.payload.fecha))}
                          valor={`${NIVEL_TEXTO[Number(payload[0]!.value)] ?? ""} (${payload[0]!.value} de 5)`}
                        />
                      ) : null
                    }
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="nivel"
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
              Última sesión:{" "}
              {NIVEL_TEXTO[participacion[participacion.length - 1]!.nivel]} (
              {participacion[participacion.length - 1]!.nivel} de 5).
            </p>
          </section>
        )}

        {/* ── Áreas trabajadas ── */}
        {areas.length > 0 && (
          <section>
            <h4 className="text-sm font-bold text-luda-gris">
              En qué se ha trabajado
            </h4>
            <p className="mb-2 text-xs text-luda-gris-light">
              Número de sesiones dedicadas a cada área.
            </p>
            <div
              className="w-full"
              style={{ height: Math.max(120, areas.length * 34 + 24) }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={areas}
                  layout="vertical"
                  barCategoryGap={6}
                  margin={{ top: 0, right: 34, bottom: 0, left: 8 }}
                >
                  <CartesianGrid
                    stroke={REJILLA}
                    strokeWidth={1}
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="area"
                    width={104}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(155,112,196,.06)" }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <CajaTooltip
                          titulo={String(payload[0]!.payload.area)}
                          valor={`${payload[0]!.value} ${
                            Number(payload[0]!.value) === 1
                              ? "sesión"
                              : "sesiones"
                          }`}
                        />
                      ) : null
                    }
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="sesiones"
                    fill={MARCA}
                    radius={[0, 4, 4, 0]}
                    maxBarSize={24}
                    label={{
                      position: "right",
                      fontSize: 11,
                      fill: TINTA_SUAVE,
                    }}
                  >
                    {areas.map((a) => (
                      <Cell key={a.area} fill={MARCA} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {participacion.length === 1 && (
          <p className="flex items-start gap-2 rounded-xl bg-luda-amarillo-light px-4 py-3 text-xs text-luda-gris">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-luda-lila-dark" />
            Con una sola sesión registrada todavía no se puede dibujar la
            evolución. En la siguiente consulta ya verás la gráfica.
          </p>
        )}
      </LudaCardContent>
    </LudaCard>
  );
}
