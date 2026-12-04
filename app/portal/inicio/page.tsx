import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  FileText,
  LogOut,
  Package,
  Sparkles,
  Target,
} from "lucide-react";

import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import { Estrella } from "@/components/ui/ludi-mascota";
import {
  obtenerAvances,
  obtenerConfigRecibos,
  obtenerExpediente,
  obtenerGraficas,
  obtenerConsentimientos,
  obtenerDocumentos,
  obtenerEntrevistaPortal,
  obtenerInformeCompartido,
  obtenerPagos,
  obtenerPaqueteActivo,
  obtenerPlanActivo,
  obtenerProximasCitas,
  obtenerReportesProgreso,
  obtenerSolicitudesCita,
} from "@/lib/portal/data";
import { avisosPaquete } from "@/lib/portal/avisos";
import { leerSesionPortal } from "@/lib/portal/session";
import { hoyISO } from "@/lib/fechas";
import {
  ESTATUS_PAGO_PERIODO_CLASES,
  ESTATUS_PAGO_PERIODO_LABEL,
} from "@/lib/paquetes";
import { LogoLudimente } from "@/components/ui/logo-ludimente";
import { PortalCitas } from "@/components/portal/portal-citas";
import { PortalConsentimientos } from "@/components/portal/portal-consentimientos";
import { PortalEntrevistaCard } from "@/components/portal/portal-entrevista";
import { PortalInformeCard } from "@/components/portal/portal-informe";
import { PortalGraficasAvance } from "@/components/portal/portal-graficas";
import { PortalPagos } from "@/components/portal/portal-pagos";
import { PortalReportes } from "@/components/portal/portal-reportes";
import {
  AREA_OBJETIVO_LABEL,
  ESTATUS_PLAN_LABEL,
  PRIORIDAD_OBJETIVO_LABEL,
} from "@/types/app.types";
import type {
  AreaObjetivo,
  EstatusPlan,
  PrioridadObjetivo,
} from "@/types/database.types";

import { portalLogoutAction } from "../actions";

export const metadata: Metadata = { title: "Mi portal · Ludimente" };

const AREA_LABEL: Record<string, string> = {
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

/** Fecha "solo día" del periodo del paquete (yyyy-mm-dd). */
function diaPeriodo(iso: string) {
  return format(parseISO(iso), "d 'de' MMMM", { locale: es });
}

function fechaCorta(iso: string) {
  return format(new Date(iso), "d 'de' MMMM yyyy", { locale: es });
}

export default async function PortalInicioPage() {
  const sesion = leerSesionPortal();
  if (!sesion) redirect("/portal");

  const [
    avances,
    citas,
    documentos,
    pagos,
    reportes,
    consentimientos,
    plan,
    solicitudes,
    paquete,
    graficas,
    configRecibos,
    expediente,
    entrevista,
    informe,
  ] = await Promise.all([
    obtenerAvances(sesion.pid),
    obtenerProximasCitas(sesion.pid),
    obtenerDocumentos(sesion.pid),
    obtenerPagos(sesion.pid),
    obtenerReportesProgreso(sesion.pid),
    obtenerConsentimientos(sesion.pid),
    obtenerPlanActivo(sesion.pid),
    obtenerSolicitudesCita(sesion.pid),
    obtenerPaqueteActivo(sesion.pid),
    obtenerGraficas(sesion.pid),
    obtenerConfigRecibos(),
    obtenerExpediente(sesion.pid),
    obtenerEntrevistaPortal(sesion.pid),
    obtenerInformeCompartido(sesion.pid),
  ]);
  const avisos = paquete ? avisosPaquete(paquete, hoyISO()) : [];

  return (
    <main className="min-h-screen bg-luda-fondo">
      {/* Encabezado */}
      <header className="border-b border-luda-lila/15 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div>
            <p className="flex items-center gap-1.5 font-fredoka text-xl text-luda-lila-dark">
              <LogoLudimente parte="pulpito" className="w-8 shrink-0" /> Ludimente
              <Estrella className="h-3.5 w-3.5 text-luda-amarillo" />
            </p>
            <p className="text-xs font-semibold text-luda-gris-light">
              Hola, {sesion.tut.split(" ")[0]} · Portal de {sesion.pac}
            </p>
          </div>
          <form action={portalLogoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-luda-gris-light transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        {/* Avisos del paquete: pagos por vencer, sesiones que se acaban */}
        {avisos.length > 0 && (
          <section aria-label="Avisos" className="space-y-2">
            {avisos.map((a, i) => (
              <p
                key={i}
                role={a.tipo === "urgente" ? "alert" : undefined}
                className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                  a.tipo === "urgente"
                    ? "border-l-4 border-l-red-400 bg-red-50 text-red-600"
                    : "border-l-4 border-l-yellow-400 bg-yellow-50 text-yellow-700"
                }`}
              >
                {a.texto}
              </p>
            ))}
          </section>
        )}

        {/* Próximas citas (confirmar / solicitar) */}
        <PortalCitas citas={citas} solicitudes={solicitudes} />

        {/* Entrevista inicial: la familia la llena desde aquí */}
        <PortalEntrevistaCard inicial={entrevista} />

        {/* Informe psicopedagógico, solo si el equipo lo compartió */}
        {informe && configRecibos && (
          <PortalInformeCard informe={informe} config={configRecibos} />
        )}

        {/* Gráficas del avance (datos reales de sesiones y objetivos) */}
        <PortalGraficasAvance datos={graficas} />

        {/* Paquete de sesiones */}
        <LudaCard>
          <LudaCardHeader>
            <LudaCardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-luda-lila-dark" /> Paquete de
              sesiones
            </LudaCardTitle>
          </LudaCardHeader>
          <LudaCardContent>
            {paquete ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-luda-gris">
                    {paquete.nombre}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      paquete.vigente
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-luda-gris-light"
                    }`}
                  >
                    {paquete.vigente ? "Vigente" : "Periodo terminado"}
                  </span>
                </div>
                <p className="text-xs text-luda-gris-light">
                  Del {diaPeriodo(paquete.fechaInicio)} al{" "}
                  {diaPeriodo(paquete.fechaCorte)} ·{" "}
                  {paquete.modalidad === "quincenal"
                    ? "Pago quincenal"
                    : "Pago mensual"}
                </p>
                <p className="text-sm text-luda-gris-light">
                  {paquete.sesionesRestantes} de {paquete.sesionesTotales}{" "}
                  sesiones disponibles
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-luda-lila-light">
                  <div
                    className="h-full rounded-full bg-luda-lila"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (paquete.sesionesUsadas / paquete.sesionesTotales) *
                            100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs font-bold text-luda-gris">
                    Pagos del periodo
                  </p>
                  {paquete.pagos.map((p) => (
                    <div
                      key={p.numero}
                      className="flex flex-wrap items-center gap-2 rounded-xl bg-luda-fondo px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-luda-gris">
                        {paquete.pagos.length > 1
                          ? `Pago ${p.numero} de ${paquete.pagos.length}`
                          : "Pago único"}
                      </span>
                      <span className="text-luda-gris">
                        ${p.monto.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-luda-gris-light">
                        · fecha límite {diaPeriodo(p.vence)}
                      </span>
                      <span
                        className={`ml-auto rounded-full px-2 py-0.5 font-semibold ${ESTATUS_PAGO_PERIODO_CLASES[p.estatus]}`}
                      >
                        {ESTATUS_PAGO_PERIODO_LABEL[p.estatus]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-luda-gris-light">
                No tienes un paquete de sesiones activo en este momento.
                Contáctanos si quieres contratar uno.
              </p>
            )}
          </LudaCardContent>
        </LudaCard>

        {/* Plan de intervención */}
        {plan && (
          <LudaCard>
            <LudaCardHeader>
              <LudaCardTitle className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-luda-lila-dark" /> Plan de
                  intervención
                </span>
                <span className="rounded-full bg-luda-lila-light px-2.5 py-0.5 text-xs font-semibold text-luda-lila-dark">
                  {ESTATUS_PLAN_LABEL[plan.estatus as EstatusPlan] ?? plan.estatus}
                </span>
              </LudaCardTitle>
            </LudaCardHeader>
            <LudaCardContent className="space-y-3">
              <p className="text-sm font-bold text-luda-gris">{plan.titulo}</p>
              {plan.descripcion && (
                <p className="text-sm text-luda-gris">{plan.descripcion}</p>
              )}
              {plan.objetivos.length === 0 ? (
                <p className="text-sm text-luda-gris-light">
                  Este plan todavía no tiene objetivos registrados.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {plan.objetivos.map((o, i) => (
                    <div key={i} className="rounded-xl border border-luda-lila/15 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-luda-gris">
                          {o.descripcion}
                        </p>
                        <span className="shrink-0 text-xs font-semibold text-luda-gris-light">
                          {o.progreso}%
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-luda-lila/20 bg-luda-lila-light/60 px-2 py-0.5 text-[11px] font-semibold text-luda-lila-dark">
                          {AREA_OBJETIVO_LABEL[o.area as AreaObjetivo] ?? o.area}
                        </span>
                        <span className="rounded-full border border-luda-lila/20 px-2 py-0.5 text-[11px] font-semibold text-luda-gris-light">
                          Prioridad{" "}
                          {(
                            PRIORIDAD_OBJETIVO_LABEL[o.prioridad as PrioridadObjetivo] ??
                            o.prioridad
                          ).toLowerCase()}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-luda-lila-light">
                        <div
                          className="h-full rounded-full bg-luda-lila"
                          style={{ width: `${o.progreso}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </LudaCardContent>
          </LudaCard>
        )}

        {/* Avances */}
        <LudaCard>
          <LudaCardHeader>
            <LudaCardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-luda-lila-dark" /> Avances de las
              sesiones
            </LudaCardTitle>
          </LudaCardHeader>
          <LudaCardContent className="space-y-3">
            {avances.length === 0 ? (
              <p className="text-sm text-luda-gris-light">
                Aún no hay avances publicados.
              </p>
            ) : (
              avances.map((a, i) => (
                <div key={i} className="rounded-xl border border-luda-lila/15 p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-bold text-luda-lila-dark">
                      {a.area ? (AREA_LABEL[a.area] ?? a.area) : "Sesión"}
                    </span>
                    <span className="text-xs text-luda-gris-light">
                      {fechaCorta(a.fecha)}
                    </span>
                  </div>
                  {a.logros && (
                    <p className="text-sm text-luda-gris">
                      <span className="font-semibold">Logros: </span>
                      {a.logros}
                    </p>
                  )}
                  {a.recomendaciones && (
                    <p className="mt-1 text-sm text-luda-gris">
                      <span className="font-semibold">Para casa: </span>
                      {a.recomendaciones}
                    </p>
                  )}
                </div>
              ))
            )}
          </LudaCardContent>
        </LudaCard>

        {/* Reportes de progreso: gráfica de avance entre reportes + PDF */}
        <PortalReportes
          reportes={reportes}
          pacienteNombre={sesion.pac}
          expediente={expediente}
          config={configRecibos}
        />

        {/* Consentimientos */}
        <PortalConsentimientos
          consentimientos={consentimientos}
          pacienteNombre={sesion.pac}
          config={configRecibos}
        />

        {/* Documentos */}
        <LudaCard>
          <LudaCardHeader>
            <LudaCardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-luda-lila-dark" /> Documentos
            </LudaCardTitle>
          </LudaCardHeader>
          <LudaCardContent className="space-y-2">
            {documentos.length === 0 ? (
              <p className="text-sm text-luda-gris-light">
                No hay documentos compartidos contigo todavía.
              </p>
            ) : (
              documentos.map((d, i) => (
                <a
                  key={i}
                  href={d.url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl bg-luda-fondo px-4 py-3 text-sm font-semibold text-luda-gris transition-colors hover:bg-luda-lila-light"
                >
                  <FileText className="h-4 w-4 text-luda-lila-dark" />
                  {d.nombre}
                </a>
              ))
            )}
          </LudaCardContent>
        </LudaCard>

        {/* Pagos: pendientes con fecha límite y recibos descargables */}
        <PortalPagos
          pagos={pagos}
          pacienteNombre={sesion.pac}
          config={configRecibos}
        />

        <p className="pb-4 text-center text-xs text-luda-gris-light">
          Ludimente · Donde aprender es jugar 🐙
        </p>
      </div>
    </main>
  );
}
