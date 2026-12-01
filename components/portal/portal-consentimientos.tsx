"use client";

import { useState } from "react";
import { ChevronDown, Download, FileSignature } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import { TIPO_CONSENTIMIENTO_LABEL } from "@/lib/catalogos";
import type { PortalConsentimiento } from "@/lib/portal/data";
import { imprimirConsentimiento } from "@/lib/print-consentimiento";
import type { ConfigMembrete } from "@/lib/print-membrete";

function fechaLarga(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Consentimientos del paciente: la familia puede abrir y descargar los firmados. */
export function PortalConsentimientos({
  consentimientos,
  pacienteNombre,
  config,
}: {
  consentimientos: PortalConsentimiento[];
  pacienteNombre: string;
  config: ConfigMembrete | null;
}) {
  const [abierto, setAbierto] = useState<string | null>(null);

  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <FileSignature className="h-5 w-5 text-luda-lila-dark" />{" "}
          Consentimientos
        </LudaCardTitle>
      </LudaCardHeader>
      <LudaCardContent className="space-y-2">
        {consentimientos.length === 0 ? (
          <p className="text-sm text-luda-gris-light">
            No hay consentimientos registrados.
          </p>
        ) : (
          consentimientos.map((c) => {
            const expandido = abierto === c.id;
            return (
              <div key={c.id} className="rounded-xl bg-luda-fondo">
                <button
                  type="button"
                  aria-expanded={expandido}
                  onClick={() => setAbierto(expandido ? null : c.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-luda-gris">
                      {c.titulo}
                    </span>
                    {c.firmado && c.fecha && (
                      <span className="block text-xs text-luda-gris-light">
                        Firmado el {fechaLarga(c.fecha)}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.firmado
                          ? "bg-green-50 text-green-700"
                          : "bg-yellow-50 text-yellow-700"
                      }`}
                    >
                      {c.firmado ? "Firmado" : "Pendiente de firma"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-luda-gris-light transition-transform ${
                        expandido ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </button>

                {expandido && (
                  <div className="space-y-3 border-t border-luda-lila/15 px-4 py-3">
                    <p className="text-xs font-semibold text-luda-lila-dark">
                      {TIPO_CONSENTIMIENTO_LABEL[c.tipo] ?? c.tipo}
                    </p>
                    {c.contenido ? (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-luda-gris">
                        {c.contenido}
                      </p>
                    ) : (
                      <p className="text-sm text-luda-gris-light">
                        Este documento no tiene texto registrado.
                      </p>
                    )}

                    {c.requiereDecision && (
                      <p className="text-sm font-semibold text-luda-gris">
                        Decisión marcada:{" "}
                        {c.decision === "acepta"
                          ? "SÍ acepto"
                          : c.decision === "no_acepta"
                            ? "NO acepto"
                            : "sin marcar"}
                      </p>
                    )}

                    {c.firmado ? (
                      <div className="space-y-1">
                        {c.firmaData && (
                          // La firma es una imagen en base64 (data URL).
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.firmaData}
                            alt={`Firma de ${c.firmanteNombre ?? "quien firmó"}`}
                            className="max-h-24 rounded-lg border border-luda-lila/15 bg-white p-2"
                          />
                        )}
                        <p className="text-xs text-luda-gris-light">
                          {c.firmanteNombre ?? "Firmante no registrado"}
                          {c.firmanteParentesco
                            ? ` · ${c.firmanteParentesco}`
                            : ""}
                        </p>
                        <Button
                          variant="outline"
                          onClick={() =>
                            imprimirConsentimiento(
                              {
                                titulo: c.titulo,
                                tipo: c.tipo,
                                contenido: c.contenido,
                                firmado: c.firmado,
                                firma_data: c.firmaData,
                                firmante_nombre: c.firmanteNombre,
                                firmante_parentesco: c.firmanteParentesco,
                                firmado_at: c.fecha,
                                requiere_decision: c.requiereDecision,
                                decision: c.decision,
                                paciente_nombre: pacienteNombre,
                                expediente: "",
                              },
                              config ?? undefined,
                            )
                          }
                        >
                          <Download className="h-4 w-4" /> Descargar copia
                        </Button>
                      </div>
                    ) : (
                      <p className="text-xs text-luda-gris-light">
                        Este documento aún no está firmado. Pídelo en recepción
                        para firmarlo.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </LudaCardContent>
    </LudaCard>
  );
}
