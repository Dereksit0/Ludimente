"use client";

import { useEffect, useRef, useState } from "react";

import { CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Send } from "lucide-react";
import { toast } from "sonner";

import { guardarEntrevistaPortal } from "@/app/portal/actions";
import { FirmaCanvas, type FirmaCanvasHandle } from "@/components/consentimientos/firma-canvas";
import { CampoEntrevista } from "@/components/entrevista/campo-entrevista";
import { Button } from "@/components/ui/button";
import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import {
  CAMPOS_SOLO_EQUIPO,
  PASOS,
  avancePaso,
  type DatosEntrevista,
  type Valor,
} from "@/lib/entrevista/esquema";
import type { PortalEntrevista } from "@/lib/portal/data";

const ESPERA_AUTOGUARDADO_MS = 1500;

type EstadoGuardado = "limpio" | "pendiente" | "guardando" | "guardado" | "error";

const TEXTO_GUARDADO: Record<EstadoGuardado, string> = {
  limpio: "",
  pendiente: "Cambios sin guardar…",
  guardando: "Guardando…",
  guardado: "Guardado",
  error: "No se pudo guardar. Revisa tu conexión.",
};

// Lo que solo llena el equipo no se muestra a la familia.
const PASOS_FAMILIA = PASOS.map((p) => ({
  ...p,
  campos: p.campos.filter((c) => !CAMPOS_SOLO_EQUIPO.includes(c.id)),
}));

/**
 * Entrevista inicial para que la familia la llene antes de la primera cita.
 * Se guarda sola; al enviarla, el equipo recibe un aviso para revisarla.
 */
export function PortalEntrevistaCard({ inicial }: { inicial: PortalEntrevista }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<DatosEntrevista>(inicial.datos);
  const [estatus, setEstatus] = useState(inicial.estatus);
  const [conFirma, setConFirma] = useState(inicial.conFirma);
  const [paso, setPaso] = useState(0);
  const [estado, setEstado] = useState<EstadoGuardado>("limpio");
  const [enviando, setEnviando] = useState(false);
  const firmaRef = useRef<FirmaCanvasHandle>(null);
  const ultimoGuardado = useRef(JSON.stringify(inicial.datos));

  async function guardarAhora(d: DatosEntrevista) {
    const serializado = JSON.stringify(d);
    if (serializado === ultimoGuardado.current) return;
    setEstado("guardando");
    const r = await guardarEntrevistaPortal({ datos: d, enviar: false });
    if (r.error) {
      setEstado("error");
      toast.error(r.error);
      return;
    }
    ultimoGuardado.current = serializado;
    setEstado("guardado");
  }

  const guardarAhoraRef = useRef(guardarAhora);
  guardarAhoraRef.current = guardarAhora;
  useEffect(() => {
    if (estado !== "pendiente") return;
    const t = setTimeout(() => void guardarAhoraRef.current(datos), ESPERA_AUTOGUARDADO_MS);
    return () => clearTimeout(t);
  }, [datos, estado]);

  function cambiar(id: string, valor: Valor) {
    setDatos((prev) => ({ ...prev, [id]: valor }));
    setEstado("pendiente");
  }

  function irAPaso(i: number) {
    void guardarAhora(datos);
    setPaso(i);
  }

  async function enviar() {
    const firma = firmaRef.current?.obtener() ?? null;
    if (!firma && !conFirma) {
      toast.error("Falta la firma de quien responde");
      return;
    }
    setEnviando(true);
    const r = await guardarEntrevistaPortal({ datos, enviar: true, firma });
    setEnviando(false);
    if (r.error) {
      toast.error(r.error);
      return;
    }
    ultimoGuardado.current = JSON.stringify(datos);
    setEstatus("por_revisar");
    setConFirma(true);
    setEstado("guardado");
    toast.success("¡Gracias! Enviamos tu entrevista a Ludimente");
  }

  // ── Ya revisada por el equipo ──
  if (estatus === "completa") {
    return (
      <LudaCard>
        <LudaCardContent className="flex items-center gap-2 py-4 text-sm font-semibold text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          La entrevista inicial ya está completa. ¡Gracias por llenarla!
        </LudaCardContent>
      </LudaCard>
    );
  }

  const actual = PASOS_FAMILIA[paso];
  const esUltimo = paso === PASOS_FAMILIA.length - 1;

  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-luda-lila-dark" /> Entrevista inicial
        </LudaCardTitle>
        <p className="text-xs text-luda-gris-light">
          {estatus === "por_revisar"
            ? "Ya la enviaste. Si quieres corregir algo, puedes hacerlo hasta que la revisemos."
            : "Llénala antes de la primera cita: nos ayuda a conocer mejor a tu hijo/a. Se guarda sola y puedes continuar después."}
        </p>
      </LudaCardHeader>

      <LudaCardContent className="space-y-4">
        {!abierto ? (
          <Button onClick={() => setAbierto(true)}>
            {estatus === "por_revisar" ? "Revisar mis respuestas" : "Llenar la entrevista"}
          </Button>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {PASOS_FAMILIA.map((p, i) => {
                const { respondidas, total } = avancePaso(p, datos);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => irAPaso(i)}
                    aria-current={i === paso ? "step" : undefined}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      i === paso
                        ? "bg-luda-lila text-white"
                        : respondidas > 0
                          ? "bg-luda-lila-light text-luda-lila-dark"
                          : "bg-gray-100 text-luda-gris-light"
                    }`}
                  >
                    {i + 1}. {p.titulo}
                    {total > 0 && (
                      <span className="ml-1 opacity-70">
                        {respondidas}/{total}
                      </span>
                    )}
                  </button>
                );
              })}
              <span className="ml-auto text-xs font-semibold text-luda-gris-light" aria-live="polite">
                {TEXTO_GUARDADO[estado]}
              </span>
            </div>

            <h4 className="font-fredoka text-lg text-luda-lila-dark">
              {paso + 1}. {actual.titulo}
            </h4>
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              {actual.campos.map((c) => (
                <CampoEntrevista key={c.id} campo={c} datos={datos} sexo={inicial.sexo} onChange={cambiar} />
              ))}
            </div>

            {esUltimo && (
              <div className="space-y-2 border-t border-luda-lila/15 pt-4">
                <p className="text-sm font-bold text-luda-gris">Firma de quien responde</p>
                {conFirma && (
                  <p className="text-xs text-luda-gris-light">
                    Ya hay una firma guardada. Si firmas de nuevo, se reemplaza.
                  </p>
                )}
                <div className="h-32 max-w-md overflow-hidden rounded-xl border border-dashed border-luda-lila/40 bg-white">
                  <FirmaCanvas ref={firmaRef} />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-luda-lila/15 pt-4">
              <Button variant="outline" disabled={paso === 0} onClick={() => irAPaso(paso - 1)}>
                <ChevronLeft className="h-4 w-4" /> Anterior
              </Button>
              {esUltimo ? (
                <Button onClick={() => void enviar()} disabled={enviando}>
                  <Send className="h-4 w-4" />
                  {enviando ? "Enviando…" : estatus === "por_revisar" ? "Enviar de nuevo" : "Enviar a Ludimente"}
                </Button>
              ) : (
                <Button onClick={() => irAPaso(paso + 1)}>
                  Siguiente <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </>
        )}
      </LudaCardContent>
    </LudaCard>
  );
}
