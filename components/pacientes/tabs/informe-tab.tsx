"use client";

import { useEffect, useRef, useState } from "react";

import { Check, FileText, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { useConfirm } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LudaCard } from "@/components/ui/luda-card";
import { Textarea } from "@/components/ui/textarea";
import { useConfiguracion } from "@/hooks/use-configuracion";
import { useEntrevista } from "@/hooks/use-entrevista";
import { useGuardarInforme, useInforme } from "@/hooks/use-informe";
import type { PacienteDetalle } from "@/hooks/use-pacientes";
import { texto as textoDe } from "@/lib/entrevista/esquema";
import { edadLegible, hoyISO } from "@/lib/fechas";
import {
  SECCIONES_ANALISIS,
  entrevistaTieneDatos,
  generarBorrador,
  type SeccionInforme,
} from "@/lib/informe/plantilla";
import { imprimirInforme } from "@/lib/print-informe";

const ESPERA_AUTOGUARDADO_MS = 1500;

type EstadoGuardado = "limpio" | "pendiente" | "guardando" | "guardado" | "error";

const TEXTO_GUARDADO: Record<EstadoGuardado, string> = {
  limpio: "",
  pendiente: "Cambios sin guardar…",
  guardando: "Guardando…",
  guardado: "Guardado",
  error: "No se pudo guardar. Reintentando al seguir escribiendo.",
};

const esAnalisis = (id: string) => (SECCIONES_ANALISIS as readonly string[]).includes(id);

export function InformeTab({ paciente }: { paciente: PacienteDetalle }) {
  const { data: informe, isLoading: cargandoInforme } = useInforme(paciente.id);
  const { data: entrevista, isLoading: cargandoEntrevista } = useEntrevista(paciente.id);
  const { data: config } = useConfiguracion();
  const guardar = useGuardarInforme();
  const confirmar = useConfirm();

  const [secciones, setSecciones] = useState<SeccionInforme[]>([]);
  const [evaluadoras, setEvaluadoras] = useState<string[]>(["", ""]);
  const [estado, setEstado] = useState<EstadoGuardado>("limpio");
  const iniciado = useRef(false);
  const ultimoGuardado = useRef("");

  const nombreCompleto = [paciente.nombre, paciente.apellido_paterno, paciente.apellido_materno]
    .filter(Boolean)
    .join(" ");

  // Se carga una sola vez: lo guardado.
  useEffect(() => {
    if (cargandoInforme || iniciado.current) return;
    iniciado.current = true;
    if (!informe) return;
    setSecciones(informe.secciones);
    // Siempre al menos dos renglones de firma.
    setEvaluadoras([...informe.evaluadoras, "", ""].slice(0, Math.max(2, informe.evaluadoras.length)));
    ultimoGuardado.current = JSON.stringify([informe.secciones, informe.evaluadoras]);
  }, [cargandoInforme, informe]);

  async function guardarAhora(sec: SeccionInforme[], ev: string[]) {
    const limpias = ev.map((e) => e.trim()).filter(Boolean);
    const serializado = JSON.stringify([sec, limpias]);
    if (serializado === ultimoGuardado.current) return;
    setEstado("guardando");
    try {
      await guardar.mutateAsync({ pacienteId: paciente.id, secciones: sec, evaluadoras: limpias });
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
    if (!iniciado.current || estado !== "pendiente") return;
    const t = setTimeout(
      () => void guardarAhoraRef.current(secciones, evaluadoras),
      ESPERA_AUTOGUARDADO_MS,
    );
    return () => clearTimeout(t);
  }, [secciones, evaluadoras, estado]);

  function cambiarSeccion(id: string, texto: string) {
    setSecciones((prev) => prev.map((s) => (s.id === id ? { ...s, texto } : s)));
    setEstado("pendiente");
  }

  function cambiarEvaluadora(i: number, nombre: string) {
    setEvaluadoras((prev) => prev.map((e, k) => (k === i ? nombre : e)));
    setEstado("pendiente");
  }

  async function generarDesdeEntrevista() {
    if (!entrevista) return;
    const nuevas = generarBorrador(entrevista.datos, {
      nombre: nombreCompleto,
      sexo: paciente.sexo,
      motivoConsulta: paciente.motivo_consulta,
      hoyISO: hoyISO(),
    });

    if (secciones.length > 0) {
      const ok = await confirmar({
        titulo: "Regenerar borrador",
        mensaje:
          "Se vuelven a redactar las secciones a partir de la entrevista y se pierden los cambios que hayas hecho en ellas. Los hallazgos y las áreas de atención se conservan. ¿Continuar?",
        confirmar: "Regenerar",
        peligro: true,
      });
      if (!ok) return;
    }

    // Lo que la terapeuta ya redactó en hallazgos / áreas no se pisa.
    const conservar = new Map(secciones.filter((s) => esAnalisis(s.id)).map((s) => [s.id, s.texto]));
    const finales = nuevas.map((s) => (conservar.get(s.id) ? { ...s, texto: conservar.get(s.id)! } : s));
    const aplico = textoDe(entrevista.datos, "aplico").trim();
    const ev = evaluadoras.some((e) => e.trim()) ? evaluadoras : [aplico, ""];

    setSecciones(finales);
    setEvaluadoras(ev);
    iniciado.current = true;
    await guardarAhora(finales, ev);
    toast.success("Borrador generado a partir de la entrevista");
  }

  async function cambiarCompartido(compartir: boolean) {
    try {
      await guardar.mutateAsync({
        pacienteId: paciente.id,
        secciones,
        evaluadoras: evaluadoras.map((e) => e.trim()).filter(Boolean),
        compartido: compartir,
      });
      toast.success(
        compartir
          ? "La familia ya puede ver y descargar este informe en su portal"
          : "El informe dejó de mostrarse en el portal",
      );
    } catch {
      toast.error("No se pudo cambiar si se comparte con la familia");
    }
  }

  async function cambiarEstatus(final: boolean) {
    try {
      await guardar.mutateAsync({
        pacienteId: paciente.id,
        secciones,
        evaluadoras: evaluadoras.map((e) => e.trim()).filter(Boolean),
        estatus: final ? "final" : "borrador",
        // Reabrir un informe lo retira del portal.
        ...(final ? {} : { compartido: false }),
      });
      ultimoGuardado.current = JSON.stringify([secciones, evaluadoras.map((e) => e.trim()).filter(Boolean)]);
      setEstado("guardado");
      toast.success(final ? "Informe marcado como final" : "Informe reabierto");
    } catch {
      toast.error("No se pudo actualizar el informe");
    }
  }

  function imprimir() {
    imprimirInforme(
      {
        portada: {
          titulo: "INFORME PSICOPEDAGÓGICO",
          nombre_paciente: nombreCompleto,
          edad: edadLegible(paciente.fecha_nacimiento),
          grado: paciente.grado_escolar,
          escuela: paciente.escuela,
          evaluadores: evaluadoras.map((e) => e.trim()).filter(Boolean),
          fecha_informe: hoyISO(),
          numero_expediente: paciente.numero_expediente,
        },
        secciones,
        evaluadoras,
      },
      config,
    );
  }

  if (cargandoInforme || cargandoEntrevista) {
    return <p className="text-sm text-luda-gris-light">Cargando…</p>;
  }

  const puedeGenerar = Boolean(entrevista && entrevistaTieneDatos(entrevista.datos));
  const esFinal = informe?.estatus === "final";

  // ── Aún no hay informe ──
  if (secciones.length === 0) {
    return (
      <LudaCard className="space-y-3 p-6">
        <h3 className="flex items-center gap-2 font-bold text-luda-gris">
          <FileText className="h-4 w-4 text-luda-lila-dark" /> Informe psicopedagógico
        </h3>
        <p className="text-sm text-luda-gris-light">
          El informe se redacta a partir de la entrevista inicial: ordena los datos
          en secciones y lo dejas listo para editar. Lleva la portada como primera hoja.
        </p>
        {puedeGenerar ? (
          <Button onClick={() => void generarDesdeEntrevista()}>
            <FileText className="h-4 w-4" /> Generar borrador desde la entrevista
          </Button>
        ) : (
          <p className="rounded-xl bg-yellow-50 px-4 py-3 text-sm font-semibold text-yellow-700">
            Primero llena la entrevista de este paciente (pestaña Entrevista): hace
            falta al menos una respuesta más allá de los datos del expediente.
          </p>
        )}
      </LudaCard>
    );
  }

  return (
    <div className="space-y-4">
      <LudaCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-luda-gris">Informe psicopedagógico</h3>
            <p className="text-xs text-luda-gris-light">
              Borrador redactado con la entrevista. Revísalo y corrígelo; se guarda solo.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              esFinal ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"
            }`}
          >
            {esFinal ? "Final" : "Borrador"}
          </span>
          <span className="min-w-[90px] text-right text-xs font-semibold text-luda-gris-light" aria-live="polite">
            {TEXTO_GUARDADO[estado]}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void generarDesdeEntrevista()} disabled={!puedeGenerar}>
            <RefreshCw className="h-4 w-4" /> Regenerar desde la entrevista
          </Button>
          <Button size="sm" variant="outline" onClick={imprimir}>
            <Printer className="h-4 w-4" /> Imprimir con portada
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {evaluadoras.map((nombre, i) => (
            <div key={i} className="space-y-1">
              <label htmlFor={`inf-eval-${i}`} className="text-xs font-semibold text-luda-gris-light">
                Evaluadora(o) {i + 1} (firma y portada)
              </label>
              <Input id={`inf-eval-${i}`} value={nombre} onChange={(e) => cambiarEvaluadora(i, e.target.value)} />
            </div>
          ))}
        </div>
      </LudaCard>

      {esFinal && (
        <LudaCard className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-luda-gris">Compartir con la familia</p>
            <p className="text-xs text-luda-gris-light">
              {informe?.compartido_portal
                ? "La familia lo ve y puede descargarlo desde su portal."
                : "Está oculto. Compártelo cuando ya lo hayas revisado con la familia."}
            </p>
          </div>
          <Button
            size="sm"
            variant={informe?.compartido_portal ? "outline" : "default"}
            disabled={guardar.isPending}
            onClick={() => void cambiarCompartido(!informe?.compartido_portal)}
          >
            {informe?.compartido_portal ? "Dejar de compartir" : "Compartir en el portal"}
          </Button>
        </LudaCard>
      )}

      {secciones.map((s) => (
        <LudaCard key={s.id} className="space-y-1.5 p-4">
          <label htmlFor={`inf-${s.id}`} className="text-sm font-bold text-luda-lila-dark">
            {s.titulo}
          </label>
          {esAnalisis(s.id) && !s.texto.trim() && (
            <p className="text-xs text-luda-gris-light">
              Escríbelo tú a partir de lo que dice la entrevista: aquí va tu criterio profesional, no se
              genera solo.
            </p>
          )}
          <Textarea
            id={`inf-${s.id}`}
            value={s.texto}
            onChange={(e) => cambiarSeccion(s.id, e.target.value)}
            className="min-h-[110px]"
          />
        </LudaCard>
      ))}

      <div className="flex justify-end">
        <Button onClick={() => void cambiarEstatus(!esFinal)} variant={esFinal ? "outline" : "default"} disabled={guardar.isPending}>
          <Check className="h-4 w-4" />
          {esFinal ? "Reabrir informe" : "Marcar como final"}
        </Button>
      </div>
    </div>
  );
}
