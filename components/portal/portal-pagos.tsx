"use client";

import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { AlertCircle, CheckCircle2, CreditCard, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import type { PortalPago } from "@/lib/portal/data";
import { infoLimitePago, mensajeRecordatorioPago } from "@/lib/pagos-limite";
import { METODO_PAGO_OPCIONES } from "@/lib/catalogos";
import { imprimirRecibo } from "@/lib/print-recibo";
import type { ConfigMembrete } from "@/lib/print-membrete";

/**
 * Pagos del portal de padres: primero lo que falta pagar (con su fecha
 * límite) y después el historial, donde cada pago ya hecho se puede
 * descargar como recibo membretado en PDF.
 */

const mx = (n: number) =>
  `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

const metodoLabel = (v: string) =>
  METODO_PAGO_OPCIONES.find((m) => m.value === v)?.label ?? v;

const fechaCorta = (iso: string) =>
  format(parseISO(iso), "d 'de' MMMM yyyy", { locale: es });

export function PortalPagos({
  pagos,
  pacienteNombre,
  config,
}: {
  pagos: PortalPago[];
  pacienteNombre: string;
  config: ConfigMembrete;
}) {
  const pendientes = pagos.filter((p) => p.estatus === "pendiente");
  const pagados = pagos.filter((p) => p.estatus === "pagado");
  const totalPendiente = pendientes.reduce((s, p) => s + p.monto, 0);

  function descargar(p: PortalPago) {
    imprimirRecibo(
      {
        id: p.id,
        concepto: p.concepto,
        monto: p.montoBase,
        descuento: p.descuento,
        monto_final: p.monto,
        metodo_pago: p.metodoPago,
        referencia: p.referencia,
        fecha_pago: p.fecha,
        created_at: p.creado,
      },
      pacienteNombre,
      config,
    );
  }

  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-luda-lila-dark" /> Pagos
        </LudaCardTitle>
        <p className="text-xs text-luda-gris-light">
          Aquí ves lo que falta pagar y puedes descargar los recibos de lo que
          ya pagaste.
        </p>
      </LudaCardHeader>

      <LudaCardContent className="space-y-5">
        {pagos.length === 0 && (
          <p className="text-sm text-luda-gris-light">
            No hay pagos registrados todavía.
          </p>
        )}

        {/* ── Lo que falta pagar ── */}
        {pendientes.length > 0 ? (
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-yellow-50 px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-yellow-700">
                  Falta por pagar
                </p>
                <p className="text-xl font-bold text-yellow-700">
                  {mx(totalPendiente)}
                </p>
              </div>
              <p className="text-xs font-semibold text-yellow-700">
                {pendientes.length}{" "}
                {pendientes.length === 1 ? "cobro" : "cobros"} pendiente
                {pendientes.length === 1 ? "" : "s"}
              </p>
            </div>

            {pendientes.map((p) => {
              const info = infoLimitePago(p.creado);
              return (
                <div
                  key={p.id}
                  className={`rounded-xl bg-luda-fondo px-4 py-3 ${
                    info.vencido
                      ? "border-l-4 border-l-red-400"
                      : info.porVencer
                        ? "border-l-4 border-l-yellow-400"
                        : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-luda-gris">
                        {p.concepto}
                      </p>
                      <p className="text-xs text-luda-gris-light">
                        Registrado el {fechaCorta(p.creado)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-luda-gris">
                      {mx(p.monto)}
                    </p>
                  </div>
                  <p
                    className={`mt-2 flex items-start gap-1.5 text-xs font-semibold ${
                      info.vencido
                        ? "text-red-600"
                        : info.porVencer
                          ? "text-yellow-700"
                          : "text-luda-gris-light"
                    }`}
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {mensajeRecordatorioPago(info)}
                  </p>
                </div>
              );
            })}
          </section>
        ) : (
          pagos.length > 0 && (
            <p className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Estás al día: no tienes pagos pendientes.
            </p>
          )
        )}

        {/* ── Historial con recibos ── */}
        {pagados.length > 0 && (
          <section className="space-y-2">
            <h4 className="text-sm font-bold text-luda-gris">
              Pagos realizados ({pagados.length})
            </h4>
            <p className="text-xs text-luda-gris-light">
              Toca <span className="font-semibold">Recibo</span> para abrirlo y
              guardarlo como PDF o imprimirlo.
            </p>
            {pagados.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center gap-3 rounded-xl bg-luda-fondo px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-luda-gris">
                    {p.concepto}
                  </p>
                  <p className="text-xs text-luda-gris-light">
                    {p.fecha ? fechaCorta(p.fecha) : "Sin fecha"} ·{" "}
                    {metodoLabel(p.metodoPago)}
                    {p.descuento > 0 ? ` · Descuento ${mx(p.descuento)}` : ""}
                  </p>
                </div>
                <p className="text-sm font-bold text-luda-gris">
                  {mx(p.monto)}
                </p>
                <Button size="sm" variant="outline" onClick={() => descargar(p)}>
                  <Download className="h-4 w-4" /> Recibo
                </Button>
              </div>
            ))}
          </section>
        )}

        {/* Cancelados o reembolsados: se muestran sin ruido, solo para que cuadre. */}
        {pagos.some(
          (p) => p.estatus !== "pendiente" && p.estatus !== "pagado",
        ) && (
          <section className="space-y-1">
            <h4 className="text-sm font-bold text-luda-gris">
              Otros movimientos
            </h4>
            {pagos
              .filter(
                (p) => p.estatus !== "pendiente" && p.estatus !== "pagado",
              )
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-luda-fondo px-4 py-2.5 text-xs"
                >
                  <span className="min-w-0 truncate font-semibold text-luda-gris">
                    {p.concepto}
                  </span>
                  <span className="text-luda-gris-light">
                    {p.estatus === "cancelado" ? "Cancelado" : "Reembolsado"} ·{" "}
                    {mx(p.monto)}
                  </span>
                </div>
              ))}
          </section>
        )}
      </LudaCardContent>
    </LudaCard>
  );
}
