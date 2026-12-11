"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Check, ChevronLeft, ChevronRight, Printer, Save } from "lucide-react";
import { toast } from "sonner";

import { FirmaCanvas, type FirmaCanvasHandle } from "@/components/consentimientos/firma-canvas";
import { CampoEntrevista } from "@/components/entrevista/campo-entrevista";
import { Button } from "@/components/ui/button";
import { LudaCard } from "@/components/ui/luda-card";
import { useConfiguracion } from "@/hooks/use-configuracion";
import type { EntrevistaInicial } from "@/hooks/use-entrevista";
import {
  PASOS,
  avancePaso,
  type DatosEntrevista,
  type Sexo,
  type Valor,
} from "@/lib/entrevista/esquema";
import { imprimirEntrevista } from "@/lib/print-entrevista";

const ESPERA_AUTOGUARDADO_MS = 1200;

type EstadoGuardado = "limpio" | "pendiente" | "guardando" | "guardado" | "error";

const TEXTO_GUARDADO: Record<EstadoGuardado, string> = {
  limpio: "",
  pendiente: "Cambios sin guardar…",
  guardando: "Guardando…",
  guardado: "Guardado",
  error: "No se pudo guardar. Reintentando al seguir escribiendo.",
};

export interface CambiosEntrevista {
  datos: DatosEntrevista;
  estatus?: "borrador" | "completa";
  /** null borra la firma; undefined la deja como está. */
  firma?: string | null;
}

interface Props {
  /** Entrevista ya guardada, o null si todavía no existe. */
  entrevista: EntrevistaInicial | null;
  /** Respuestas con las que arranca cuando aún no hay entrevista guardada. */
  datosIniciales: DatosEntrevista;
  /** Nombre del menor cuando ya hay expediente; si no, se toma de las respuestas. */
  nombreMenor?: string;
  /** Sexo del expediente; si no hay, se toma de las respuestas. */
  sexoExpediente?: Sexo;
  guardar: (cambios: CambiosEntrevista) => Promise<void>;
  guardando: boolean;
  /** Botones extra junto a «Imprimir» (por ejemplo, «Asignar a paciente»). */
  acciones?: ReactNode;
  descripcion?: string;
}

/**
 * Formulario de la entrevista inicial: pasos, autoguardado, firma e impresión.
 * No sabe de dónde viene la entrevista: la pestaña del expediente y la
 * entrevista sin paciente lo usan igual y solo cambian cómo se guarda.
 */
export function EntrevistaEditor({
  entrevista,
  datosIniciales,
  nombreMenor,
  sexoExpediente,
  guardar,
  guardando,
  acciones,
  descripcion = "Se guarda sola mientras escribes. Lo que no se sepa se deja en blanco.",
}: Props) {
  const { data: config } = useConfiguracion();

  const [datos, setDatos] = useState<DatosEntrevista>(entrevista?.datos ?? datosIniciales);
  const [paso, setPaso] = useState(0);
  const [estado, setEstado] = useState<EstadoGuardado>("limpio");
  const ultimoGuardado = useRef(entrevista ? JSON.stringify(entrevista.datos) : "");
  const firmaRef = useRef<FirmaCanvasHandle>(null);
  const [cambiandoFirma, setCambiandoFirma] = useState(false);

  const sexo: Sexo =
    sexoExpediente ??
    (datos.alumno_sexo === "Femenino"
      ? "femenino"
      : datos.alumno_sexo === "Masculino"
        ? "masculino"
        : null);

  async function guardarAhora(d: DatosEntrevista) {
    const serializado = JSON.stringify(d);
    if (serializado === ultimoGuardado.current) return;
    setEstado("guardando");
    try {
      await guardar({ datos: d });
      ultimoGuardado.current = serializado;
      setEstado("guardado");
    } catch {
      setEstado("error");
    }
  }

  // Autoguardado: espera a que se deje de escribir.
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function guardarFirma() {
    const png = firmaRef.current?.obtener();
    if (!png) {
      toast.error("Pide que firmen en el recuadro primero");
      return;
    }
    try {
      await guardar({ datos, firma: png });
      ultimoGuardado.current = JSON.stringify(datos);
      setCambiandoFirma(false);
      toast.success("Firma guardada");
    } catch {
      toast.error("No se pudo guardar la firma");
    }
  }

  async function marcarCompleta(completa: boolean) {
    try {
      await guardar({ datos, estatus: completa ? "completa" : "borrador" });
      ultimoGuardado.current = JSON.stringify(datos);
      setEstado("guardado");
      toast.success(completa ? "Entrevista marcada como completa" : "Entrevista reabierta");
    } catch {
      toast.error("No se pudo actualizar la entrevista");
    }
  }

  function imprimir() {
    const nombreRespuestas = typeof datos.alumno_nombre === "string" ? datos.alumno_nombre.trim() : "";
    imprimirEntrevista(
      {
        nombrePaciente: nombreMenor || nombreRespuestas || "Menor sin registrar",
        sexo,
        datos,
        firma: entrevista?.firma_informante,
      },
      config,
    );
  }

  const avances = useMemo(() => PASOS.map((p) => avancePaso(p, datos)), [datos]);
  const actual = PASOS[paso];
  const esUltimo = paso === PASOS.length - 1;
  const completa = entrevista?.estatus === "completa";
  const porRevisar = entrevista?.estatus === "por_revisar";

  return (
    <div className="space-y-4">
      <LudaCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-luda-gris">Entrevista a padres de familia</h3>
            <p className="text-xs text-luda-gris-light">{descripcion}</p>
          </div>
          {completa && (
            <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
              Completa
            </span>
          )}
          {porRevisar && (
            <span className="rounded-full bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-700">
              Enviada por la familia · por revisar
            </span>
          )}
          <span
            className="min-w-[90px] text-right text-xs font-semibold text-luda-gris-light"
            aria-live="polite"
          >
            {TEXTO_GUARDADO[estado]}
          </span>
          <Button size="sm" variant="outline" onClick={imprimir}>
            <Printer className="h-4 w-4" /> Imprimir
          </Button>
          {acciones}
        </div>

        <nav aria-label="Pasos de la entrevista" className="flex flex-wrap gap-1.5">
          {PASOS.map((p, i) => {
            const { respondidas, total } = avances[i];
            const activo = i === paso;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => irAPaso(i)}
                aria-current={activo ? "step" : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  activo
                    ? "bg-luda-lila text-white"
                    : respondidas > 0
                      ? "bg-luda-lila-light text-luda-lila-dark hover:bg-luda-lila/20"
                      : "bg-gray-100 text-luda-gris-light hover:bg-gray-200"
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
        </nav>
      </LudaCard>

      <LudaCard className="p-5">
        <h4 className="mb-4 font-fredoka text-xl text-luda-lila-dark">
          {paso + 1}. {actual.titulo}
        </h4>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          {actual.campos.map((c) => (
            <CampoEntrevista key={c.id} campo={c} datos={datos} sexo={sexo} onChange={cambiar} />
          ))}
        </div>

        {esUltimo && (
          <div className="mt-6 space-y-3 border-t border-luda-lila/15 pt-4">
            <p className="text-sm font-bold text-luda-gris">Firma de quien responde</p>
            {entrevista?.firma_informante && !cambiandoFirma ? (
              <div className="flex flex-wrap items-end gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={entrevista.firma_informante}
                  alt="Firma de quien responde"
                  className="h-20 rounded-xl border border-luda-lila/20 bg-white p-2"
                />
                <Button size="sm" variant="outline" onClick={() => setCambiandoFirma(true)}>
                  Cambiar firma
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="h-32 max-w-md overflow-hidden rounded-xl border border-dashed border-luda-lila/40 bg-white">
                  <FirmaCanvas ref={firmaRef} />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={guardarFirma} disabled={guardando}>
                    <Save className="h-4 w-4" /> Guardar firma
                  </Button>
                  {cambiandoFirma && (
                    <Button size="sm" variant="ghost" onClick={() => setCambiandoFirma(false)}>
                      Cancelar
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-luda-lila/15 pt-4">
          <Button variant="outline" disabled={paso === 0} onClick={() => irAPaso(paso - 1)}>
            <ChevronLeft className="h-4 w-4" /> Anterior
          </Button>
          {esUltimo ? (
            <Button
              onClick={() => void marcarCompleta(!completa)}
              variant={completa ? "outline" : "default"}
              disabled={guardando}
            >
              <Check className="h-4 w-4" />
              {completa ? "Reabrir entrevista" : "Marcar como completa"}
            </Button>
          ) : (
            <Button onClick={() => irAPaso(paso + 1)}>
              Siguiente <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </LudaCard>
    </div>
  );
}
