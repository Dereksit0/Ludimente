"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  Clock,
  Smile,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
 * Reportes del avance del niño para la familia.
 *
 * Cada gráfica lleva UNA sola serie, así que va en un solo color de marca
 * (#9B70C4, contraste validado sobre blanco) y no necesita leyenda: el
 * título dice qué se está viendo. La única excepción es el ánimo, que es
 * una escala de cinco pasos y sí lleva leyenda con su rampa de un solo
 * tono (validada: tonos monótonos y el paso claro se distingue del fondo).
 * Las cifras exactas quedan siempre visibles en texto, para quien no
 * distinga bien los colores o imprima la página.
 */

const MARCA = "#9B70C4";
const REJILLA = "#EDE0F8";
const TINTA_SUAVE = "#7A7A8A";

/**
 * Rampa ordinal de un solo tono para la escala de ánimo (validada: tonos
 * monótonos y el paso más claro se distingue del fondo blanco). En los dos
 * pasos claros la etiqueta va en tinta oscura, para que se lea.
 */
const RAMPA_ANIMO: Record<string, { fondo: string; tinta: string }> = {
  muy_bien: { fondo: "#C6A4E2", tinta: "#3F1259" },
  bien: { fondo: "#B084D3", tinta: "#3F1259" },
  regular: { fondo: "#9B70C4", tinta: "#FFFFFF" },
  mal: { fondo: "#82539F", tinta: "#FFFFFF" },
  muy_mal: { fondo: "#68407D", tinta: "#FFFFFF" },
};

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

function CajaTooltip({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-xl border border-luda-lila/25 bg-white px-3 py-2 shadow-luda">
      <p className="text-xs text-luda-gris-light">{titulo}</p>
      <p className="text-sm font-bold text-luda-gris">{valor}</p>
    </div>
  );
}

function Seccion({
  titulo,
  ayuda,
  children,
  pie,
}: {
  titulo: string;
  ayuda: string;
  children: React.ReactNode;
  pie?: React.ReactNode;
}) {
  return (
    <section>
      <h4 className="text-sm font-bold text-luda-gris">{titulo}</h4>
      <p className="mb-2 text-xs text-luda-gris-light">{ayuda}</p>
      {children}
      {pie && <p className="mt-1 text-xs text-luda-gris-light">{pie}</p>}
    </section>
  );
}

function Cifra({
  etiqueta,
  valor,
  sufijo,
  barra,
}: {
  etiqueta: string;
  valor: string | number;
  sufijo?: string;
  barra?: number;
}) {
  return (
    <div className="rounded-xl bg-luda-lila-light/50 px-4 py-3">
      <p className="text-xs font-semibold text-luda-gris-light">{etiqueta}</p>
      <p className="text-2xl font-bold text-luda-gris">
        {valor}
        {sufijo && (
          <span className="text-sm font-semibold text-luda-gris-light">
            {" "}
            {sufijo}
          </span>
        )}
      </p>
      {barra !== undefined && (
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
          <div
            className="h-full rounded-full"
            style={{ width: `${barra}%`, backgroundColor: MARCA }}
          />
        </div>
      )}
    </div>
  );
}

export function PortalGraficasAvance({ datos }: { datos: PortalGraficas }) {
  const {
    participacion,
    areas,
    avance,
    avancePorArea,
    objetivos,
    animo,
    sesionesPorMes,
    asistencia,
    avanceActual,
    participacionPromedio,
  } = datos;

  const animoConDatos = animo.filter((a) => a.sesiones > 0);
  const totalAnimo = animoConDatos.reduce((s, a) => s + a.sesiones, 0);
  const deBuenAnimo = animo
    .filter((a) => a.clave === "muy_bien" || a.clave === "bien")
    .reduce((s, a) => s + a.sesiones, 0);

  const hayAlgo =
    participacion.length > 0 ||
    areas.length > 0 ||
    avance.length > 0 ||
    avancePorArea.length > 0 ||
    sesionesPorMes.length > 0 ||
    asistencia.total > 0;

  if (!hayAlgo) {
    return (
      <LudaCard>
        <LudaCardHeader>
          <LudaCardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-luda-lila-dark" /> Avance de tu
            hijo/a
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
        {/* ── Las cifras que encabezan todo ── */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {avanceActual !== null && (
            <Cifra
              etiqueta="Avance del plan"
              valor={`${avanceActual}%`}
              barra={avanceActual}
            />
          )}
          {objetivos && (
            <Cifra
              etiqueta="Objetivos logrados"
              valor={objetivos.logrados}
              sufijo={`de ${objetivos.total}`}
            />
          )}
          <Cifra
            etiqueta="Sesiones registradas"
            valor={datos.sesionesRegistradas}
          />
          {participacionPromedio !== null && (
            <Cifra
              etiqueta="Participación promedio"
              valor={participacionPromedio}
              sufijo="de 5"
            />
          )}
        </div>

        {/* ── Avance del plan en el tiempo ── */}
        {avance.length > 1 && (
          <Seccion
            titulo="Cómo ha avanzado el plan"
            ayuda="Promedio de los objetivos del plan, cada vez que la terapeuta registró un avance."
            pie={`Del ${diaLargo(avance[0]!.fecha)} (${avance[0]!.promedio}%) al ${diaLargo(
              avance[avance.length - 1]!.fecha,
            )} (${avance[avance.length - 1]!.promedio}%).`}
          >
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={avance}
                  margin={{ top: 8, right: 16, bottom: 0, left: -18 }}
                >
                  <CartesianGrid stroke={REJILLA} strokeWidth={1} vertical={false} />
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
                    activeDot={{ r: 5, fill: MARCA, stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Seccion>
        )}

        {/* ── Avance por área del plan ── */}
        {avancePorArea.length > 0 && (
          <Seccion
            titulo="Avance por área"
            ayuda="Qué tan avanzados van los objetivos de cada área del plan."
          >
            <div className="space-y-2.5">
              {avancePorArea.map((a) => (
                <div key={a.area}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-luda-gris">
                      {a.area}
                      <span className="ml-1 font-normal text-luda-gris-light">
                        ({a.objetivos}{" "}
                        {a.objetivos === 1 ? "objetivo" : "objetivos"})
                      </span>
                    </span>
                    <span className="font-bold text-luda-gris">
                      {a.promedio}%
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-luda-lila-light">
                    <div
                      className="h-full rounded-r-full"
                      style={{
                        width: `${Math.max(a.promedio, 1)}%`,
                        backgroundColor: MARCA,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Seccion>
        )}

        {/* ── Participación por sesión ── */}
        {participacion.length > 1 && (
          <Seccion
            titulo="Participación en cada sesión"
            ayuda="Qué tan participativo estuvo, del 1 (muy baja) al 5 (excelente)."
            pie={`Última sesión: ${
              NIVEL_TEXTO[participacion[participacion.length - 1]!.nivel]
            } (${participacion[participacion.length - 1]!.nivel} de 5).`}
          >
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={participacion}
                  margin={{ top: 8, right: 16, bottom: 0, left: -26 }}
                >
                  <CartesianGrid stroke={REJILLA} strokeWidth={1} vertical={false} />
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
                    activeDot={{ r: 5, fill: MARCA, stroke: "#fff", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Seccion>
        )}

        {/* ── Ánimo con el que llegó a las sesiones ── */}
        {totalAnimo > 0 && (
          <Seccion
            titulo="Cómo se sintió en las sesiones"
            ayuda="El ánimo que la terapeuta observó en cada sesión."
            pie={`Llegó de buen ánimo en ${deBuenAnimo} de ${totalAnimo} ${
              totalAnimo === 1 ? "sesión" : "sesiones"
            }.`}
          >
            <div className="flex h-7 gap-[2px] overflow-hidden rounded-full">
              {animoConDatos.map((a) => {
                const pct = (a.sesiones / totalAnimo) * 100;
                const paso = RAMPA_ANIMO[a.clave];
                return (
                  <div
                    key={a.clave}
                    className="flex items-center justify-center first:rounded-l-full last:rounded-r-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: paso?.fondo ?? MARCA,
                    }}
                    title={`${a.etiqueta}: ${a.sesiones}`}
                  >
                    {pct >= 14 && (
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: paso?.tinta ?? "#FFFFFF" }}
                      >
                        {a.sesiones}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {animoConDatos.map((a) => (
                <span
                  key={a.clave}
                  className="flex items-center gap-1.5 text-xs text-luda-gris-light"
                >
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: RAMPA_ANIMO[a.clave]?.fondo ?? MARCA,
                    }}
                  />
                  {a.etiqueta}: <b className="text-luda-gris">{a.sesiones}</b>
                </span>
              ))}
            </div>
          </Seccion>
        )}

        {/* ── Constancia: sesiones por mes ── */}
        {sesionesPorMes.length > 1 && (
          <Seccion
            titulo="Sesiones por mes"
            ayuda="La constancia ayuda mucho al avance: esto es cuántas sesiones tuvo cada mes."
          >
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sesionesPorMes}
                  barCategoryGap={10}
                  margin={{ top: 14, right: 8, bottom: 0, left: -28 }}
                >
                  <CartesianGrid stroke={REJILLA} strokeWidth={1} vertical={false} />
                  <XAxis
                    dataKey="mes"
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: TINTA_SUAVE }}
                    stroke={REJILLA}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(155,112,196,.06)" }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <CajaTooltip
                          titulo={String(payload[0]!.payload.mes)}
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
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                    label={{ position: "top", fontSize: 11, fill: TINTA_SUAVE }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Seccion>
        )}

        {/* ── Áreas trabajadas en las sesiones ── */}
        {areas.length > 0 && (
          <Seccion
            titulo="En qué se ha trabajado"
            ayuda="Número de sesiones dedicadas a cada área."
          >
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
                    label={{ position: "right", fontSize: 11, fill: TINTA_SUAVE }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Seccion>
        )}

        {/* ── Asistencia a las citas ── */}
        {asistencia.total > 0 && (
          <Seccion
            titulo="Asistencia a las citas"
            ayuda="De las citas que ya pasaron, a cuántas asistió."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3">
                <CalendarCheck className="h-5 w-5 shrink-0 text-green-700" />
                <div>
                  <p className="text-lg font-bold text-green-700">
                    {asistencia.asistio}
                  </p>
                  <p className="text-xs font-semibold text-green-700">
                    Asistió
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-yellow-50 px-4 py-3">
                <Clock className="h-5 w-5 shrink-0 text-yellow-700" />
                <div>
                  <p className="text-lg font-bold text-yellow-700">
                    {asistencia.cancelo}
                  </p>
                  <p className="text-xs font-semibold text-yellow-700">
                    Canceladas o reagendadas
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3">
                <CalendarX className="h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="text-lg font-bold text-red-600">
                    {asistencia.noAsistio}
                  </p>
                  <p className="text-xs font-semibold text-red-600">
                    No asistió
                  </p>
                </div>
              </div>
            </div>
            {asistencia.porcentaje !== null && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-luda-gris-light">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-luda-lila-dark" />
                Asistencia del{" "}
                <b className="text-luda-gris">{asistencia.porcentaje}%</b> sobre
                las {asistencia.total} citas con resultado.
              </p>
            )}
          </Seccion>
        )}

        {participacion.length === 1 && (
          <p className="flex items-start gap-2 rounded-xl bg-luda-amarillo-light px-4 py-3 text-xs text-luda-gris">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-luda-lila-dark" />
            Con una sola sesión registrada todavía no se puede dibujar la
            evolución. En la siguiente consulta ya verás la gráfica.
          </p>
        )}

        {totalAnimo === 0 && participacion.length > 1 && (
          <p className="flex items-start gap-2 text-xs text-luda-gris-light">
            <Smile className="mt-0.5 h-4 w-4 shrink-0 text-luda-lila" />
            Cuando la terapeuta registre el ánimo de las sesiones, aparecerá
            aquí también.
          </p>
        )}
      </LudaCardContent>
    </LudaCard>
  );
}
