"use client";

import { useEffect, useRef, useState } from "react";

import { AlertTriangle, Check, ClipboardCheck, FileText, Plus, Printer, RefreshCw, Trash2 } from "lucide-react";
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
  GUIA_ANALISIS,
  SECCIONES_ANALISIS,
  TABLAS_EDITABLES,
  entrevistaTieneDatos,
  fechaLargaES,
  generarBorrador,
  type SeccionInforme,
} from "@/lib/informe/plantilla";
import {
  compararConExpediente,
  datosConExpediente,
  estadoOrigen,
  origenRequiereConfirmar,
  type Diferencia,
} from "@/lib/informe/verificacion";
import { imprimirInforme } from "@/lib/print-informe";
import { useBaremosPlonR, usePruebasPaciente } from "@/hooks/use-pruebas";
import {
  agregarSinRepetir,
  filaInstrumento,
  filasResultados,
  resultadosPlonR,
} from "@/lib/pruebas/plon-r";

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

/** "2026-10-20T15:00:00+00:00" → "20 de octubre de 2026". */
const fechaDeSello = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })
    : "";

/** Cómo se muestra un valor distinto entre entrevista y expediente. */
const valorDiferencia = (campo: Diferencia["campo"], valor: string) =>
  campo === "fecha_nacimiento" ? fechaLargaES(valor) : valor;

export function InformeTab({ paciente }: { paciente: PacienteDetalle }) {
  const { data: informe, isLoading: cargandoInforme } = useInforme(paciente.id);
  const { data: entrevista, isLoading: cargandoEntrevista } = useEntrevista(paciente.id);
  const { data: config } = useConfiguracion();
  const guardar = useGuardarInforme();
  const confirmar = useConfirm();
  const { data: pruebas } = usePruebasPaciente(paciente.id);
  const { data: baremos } = useBaremosPlonR();

  const [secciones, setSecciones] = useState<SeccionInforme[]>([]);
  const [evaluadoras, setEvaluadoras] = useState<string[]>(["", ""]);
  const [estado, setEstado] = useState<EstadoGuardado>("limpio");
  const [conflicto, setConflicto] = useState<Diferencia[] | null>(null);
  const iniciado = useRef(false);
  const ultimoGuardado = useRef("");
  // Paciente al que pertenece lo que hay en pantalla. Si la pestaña llegara a
  // reutilizarse con otro paciente, nada de lo que se ve se guarda en el nuevo.
  const idCargado = useRef(paciente.id);
  const pacienteVigente = () => idCargado.current === paciente.id;

  // ¿De qué entrevista salió el informe y sigue al día?
  const origen = informe ? estadoOrigen(informe, entrevista) : null;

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

  async function guardarAhora(
    sec: SeccionInforme[],
    ev: string[],
    sello?: { entrevistaId: string; entrevistaActualizadaAt: string | null },
  ) {
    if (!pacienteVigente()) return;
    const limpias = ev.map((e) => e.trim()).filter(Boolean);
    const serializado = JSON.stringify([sec, limpias]);
    // Al generar siempre se guarda, aunque el texto no cambie: hay que sellar el origen.
    if (!sello && serializado === ultimoGuardado.current) return;
    setEstado("guardando");
    try {
      await guardar.mutateAsync({
        pacienteId: paciente.id,
        secciones: sec,
        evaluadoras: limpias,
        ...(sello ? { origen: sello } : {}),
      });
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

  /** Cambia una celda de una tabla editable (instrumentos, resultados por área). */
  function cambiarCelda(id: string, fila: number, col: number, valor: string) {
    setSecciones((prev) =>
      prev.map((s) =>
        s.id === id && s.tabla
          ? {
              ...s,
              tabla: {
                ...s.tabla,
                filas: s.tabla.filas.map((f, i) => (i === fila ? f.map((c, j) => (j === col ? valor : c)) : f)),
              },
            }
          : s,
      ),
    );
    setEstado("pendiente");
  }

  function agregarFila(id: string) {
    setSecciones((prev) =>
      prev.map((s) =>
        s.id === id && s.tabla
          ? { ...s, tabla: { ...s.tabla, filas: [...s.tabla.filas, (TABLAS_EDITABLES[id] ?? []).map(() => "")] } }
          : s,
      ),
    );
    setEstado("pendiente");
  }

  function quitarFila(id: string, fila: number) {
    setSecciones((prev) =>
      prev.map((s) =>
        s.id === id && s.tabla ? { ...s, tabla: { ...s.tabla, filas: s.tabla.filas.filter((_, i) => i !== fila) } } : s,
      ),
    );
    setEstado("pendiente");
  }

  /**
   * Lleva al informe lo que salió de las pruebas aplicadas: un renglón en
   * «Instrumentos» y uno por área en «Resumen de resultados». No repite lo que
   * ya está y no toca lo que la terapeuta haya escrito.
   */
  function traerResultadosDePruebas() {
    const aplicaciones = (pruebas ?? [])
      .map((p) => ({
        fechaAplicacion: p.fechaAplicacion,
        resultado: resultadosPlonR(p.datos, baremos ?? []),
      }))
      .filter((a) => a.resultado.hayCaptura);
    if (aplicaciones.length === 0) {
      toast.info("No hay pruebas con puntuaciones. Captúralas en la pestaña Pruebas.");
      return;
    }
    setSecciones((prev) =>
      prev.map((s) => {
        if (!s.tabla) return s;
        if (s.id === "instrumentos") {
          const nuevas = aplicaciones.map((a) => filaInstrumento(a, fechaLargaES));
          return { ...s, tabla: { ...s.tabla, filas: agregarSinRepetir(s.tabla.filas, nuevas) } };
        }
        if (s.id === "resultados_areas") {
          const nuevas = aplicaciones.flatMap((a) => filasResultados(a));
          return { ...s, tabla: { ...s.tabla, filas: agregarSinRepetir(s.tabla.filas, nuevas) } };
        }
        return s;
      }),
    );
    setEstado("pendiente");
    toast.success("Resultados de las pruebas agregados al informe");
  }

  function cambiarEvaluadora(i: number, nombre: string) {
    setEvaluadoras((prev) => prev.map((e, k) => (k === i ? nombre : e)));
    setEstado("pendiente");
  }

  async function generarDesdeEntrevista(forzar = false) {
    if (!entrevista || !pacienteVigente()) return;

    // La entrevista debe ser de este paciente: nombre y fecha de nacimiento
    // tienen que coincidir con el expediente. Si no, se detiene y se avisa.
    const diferencias = compararConExpediente(entrevista.datos, paciente);
    if (diferencias.length > 0 && !forzar) {
      setConflicto(diferencias);
      return;
    }
    setConflicto(null);

    // La ficha de identificación sale del expediente, no de la copia de la entrevista.
    const datos = datosConExpediente(entrevista.datos, paciente);
    const nuevas = generarBorrador(datos, {
      nombre: nombreCompleto,
      sexo: paciente.sexo,
      motivoConsulta: paciente.motivo_consulta,
      hoyISO: hoyISO(),
      expediente: paciente.numero_expediente,
    });

    if (secciones.length > 0) {
      const ok = await confirmar({
        titulo: "Regenerar borrador",
        mensaje:
          "Se vuelven a redactar los antecedentes a partir de la entrevista y se pierden los cambios que hayas hecho en ellos. Lo que escribiste en la evaluación por áreas, los hallazgos, las áreas de atención y las recomendaciones se conserva. ¿Continuar?",
        confirmar: "Regenerar",
        peligro: true,
      });
      if (!ok) return;
    }

    // Lo que la terapeuta ya redactó (texto y tablas del análisis) no se pisa.
    const conservar = new Map(secciones.filter((s) => esAnalisis(s.id)).map((s) => [s.id, s]));
    const finales = nuevas.map((s) => {
      const previa = conservar.get(s.id);
      if (!previa) return s;
      return {
        ...s,
        texto: previa.texto,
        ...(TABLAS_EDITABLES[s.id] && previa.tabla ? { tabla: previa.tabla } : {}),
      };
    });
    const aplico = textoDe(entrevista.datos, "aplico").trim();
    const ev = evaluadoras.some((e) => e.trim()) ? evaluadoras : [aplico, ""];

    setSecciones(finales);
    setEvaluadoras(ev);
    iniciado.current = true;
    await guardarAhora(finales, ev, {
      entrevistaId: entrevista.id,
      entrevistaActualizadaAt: entrevista.updated_at ?? null,
    });
    toast.success("Borrador generado a partir de la entrevista");
  }

  /** Si la entrevista cambió después de generar el informe, pide confirmar. */
  async function confirmarOrigen(accion: string): Promise<boolean> {
    if (!origen || !origenRequiereConfirmar(origen)) return true;
    return confirmar({
      titulo: "El informe puede estar desactualizado",
      mensaje:
        origen === "desactualizado"
          ? "La entrevista se modificó después de generar este informe, así que puede no reflejar los cambios. Lo recomendable es regenerar desde la entrevista. ¿Quieres continuar de todos modos?"
          : "Este informe no corresponde a la entrevista actual del paciente. Lo recomendable es regenerar desde la entrevista. ¿Quieres continuar de todos modos?",
      confirmar: `${accion} de todos modos`,
      peligro: true,
    });
  }

  async function cambiarCompartido(compartir: boolean) {
    if (!pacienteVigente()) return;
    if (compartir && !(await confirmarOrigen("Compartir"))) return;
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
    if (!pacienteVigente()) return;
    if (final && !(await confirmarOrigen("Marcar como final"))) return;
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

  // La entrevista no coincide con el expediente: no se genera hasta decidir.
  const avisoConflicto = conflicto && (
    <LudaCard role="alert" className="space-y-3 border-l-4 border-l-red-400 p-4">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-bold text-red-600">
            Los datos de la entrevista no coinciden con el expediente
          </p>
          <ul className="space-y-0.5 text-sm text-luda-gris">
            {conflicto.map((d) => (
              <li key={d.campo}>
                <span className="font-semibold">{d.etiqueta}:</span> entrevista «
                {valorDiferencia(d.campo, d.entrevista)}» · expediente «
                {valorDiferencia(d.campo, d.expediente)}»
              </li>
            ))}
          </ul>
          <p className="text-xs text-luda-gris-light">
            Revisa que la entrevista sea de este paciente. Si el expediente es el correcto, puedes
            generar el informe con sus datos; la entrevista no se modifica.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void generarDesdeEntrevista(true)}>
          Generar con los datos del expediente
        </Button>
        <Button size="sm" variant="outline" onClick={() => setConflicto(null)}>
          Cancelar
        </Button>
      </div>
    </LudaCard>
  );

  // De qué entrevista salió el informe y si sigue al día.
  const avisoOrigen = (() => {
    if (!origen || !informe) return null;
    if (origen === "vigente") {
      return (
        <p className="text-xs text-luda-gris-light">
          Generado con la entrevista de {nombreCompleto}
          {informe.entrevista_actualizada_at
            ? `, actualizada el ${fechaDeSello(informe.entrevista_actualizada_at)}`
            : ""}
          .
        </p>
      );
    }
    if (origen === "sin_sello") {
      return (
        <p className="text-xs text-luda-gris-light">
          Este informe se generó antes de que el sistema registrara de qué entrevista salió. Si lo
          regeneras, quedará registrado.
        </p>
      );
    }
    const mensaje =
      origen === "desactualizado"
        ? `La entrevista de ${nombreCompleto} se modificó el ${fechaDeSello(entrevista?.updated_at)}, después de generar este informe. Regenera desde la entrevista para incluir los cambios.`
        : origen === "otra_entrevista"
          ? "Este informe se generó con una entrevista distinta a la actual de este paciente. Regenera desde la entrevista."
          : "La entrevista con la que se generó este informe ya no existe. Revisa el informe o regenéralo cuando haya una entrevista.";
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-xl border-l-4 border-l-yellow-400 bg-yellow-50 px-3 py-2 text-xs font-semibold text-yellow-700"
      >
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {mensaje}
      </p>
    );
  })();

  // ── Aún no hay informe ──
  if (secciones.length === 0) {
    return (
      <div className="space-y-4">
      {avisoConflicto}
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
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {avisoConflicto}
      <LudaCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-luda-gris">Informe psicopedagógico</h3>
            <p className="text-xs text-luda-gris-light">
              Los antecedentes se redactan con la entrevista; la evaluación, los hallazgos y las recomendaciones los escribes tú. Se guarda solo.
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

        {avisoOrigen}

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
                Evaluadora(o) {i + 1} (aparece en la portada)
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

      {secciones.map((s, i) => (
        <div key={s.id} className="space-y-4">
          {s.grupo && secciones[i - 1]?.grupo !== s.grupo && (
            <div className="px-1 pt-2">
              <h3 className="font-bold text-luda-gris">{s.grupo}</h3>
              <p className="text-xs text-luda-gris-light">
                Lo redactas tú con lo que observaste en la evaluación. Si un área no se evaluó, déjala
                vacía y no se imprime.
              </p>
            </div>
          )}
          <LudaCard className="space-y-1.5 p-4">
            <label htmlFor={`inf-${s.id}`} className="text-sm font-bold text-luda-lila-dark">
              {s.titulo}
            </label>
            {esAnalisis(s.id) && !s.texto.trim() && (
              <p className="text-xs text-luda-gris-light">
                {GUIA_ANALISIS[s.id] ?? "Escríbelo tú: aquí va tu criterio profesional, no se genera solo."}
              </p>
            )}
            <Textarea
              id={`inf-${s.id}`}
              value={s.texto}
              onChange={(e) => cambiarSeccion(s.id, e.target.value)}
              className={s.tabla && !TABLAS_EDITABLES[s.id] ? "min-h-[70px]" : "min-h-[110px]"}
            />
            {s.tabla && TABLAS_EDITABLES[s.id] && (
              <div className="space-y-2 pt-1">
                {s.tabla.filas.length === 0 && (
                  <p className="text-xs text-luda-gris-light">Aún no hay renglones. Agrega el primero.</p>
                )}
                {s.tabla.filas.map((fila, i) => (
                  <div key={i} className="rounded-xl border border-luda-lila/15 p-2.5">
                    <div
                      className="grid gap-2"
                      style={{ gridTemplateColumns: `repeat(${fila.length}, minmax(0, 1fr))` }}
                    >
                      {fila.map((celda, j) => (
                        <div key={j} className="min-w-0 space-y-0.5">
                          <label
                            htmlFor={`inf-${s.id}-${i}-${j}`}
                            className="text-[11px] font-semibold text-luda-gris-light"
                          >
                            {TABLAS_EDITABLES[s.id][j]}
                          </label>
                          <Textarea
                            id={`inf-${s.id}-${i}-${j}`}
                            value={celda}
                            onChange={(e) => cambiarCelda(s.id, i, j, e.target.value)}
                            className="min-h-[44px] text-sm"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="mt-1.5 flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => quitarFila(s.id, i)}
                        aria-label={`Quitar renglón ${i + 1} de ${s.titulo}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Quitar
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => agregarFila(s.id)}>
                    <Plus className="h-4 w-4" /> Agregar renglón
                  </Button>
                  {(s.id === "instrumentos" || s.id === "resultados_areas") && (
                    <Button type="button" size="sm" variant="outline" onClick={traerResultadosDePruebas}>
                      <ClipboardCheck className="h-4 w-4" /> Traer resultados de las pruebas
                    </Button>
                  )}
                </div>
              </div>
            )}
            {s.tabla && !TABLAS_EDITABLES[s.id] && s.tabla.filas.length > 0 && (
              <div className="overflow-x-auto pt-1">
                <p className="mb-1 text-xs text-luda-gris-light">
                  {s.tabla.encabezados
                    ? "Tabla que se imprime con este apartado (sale de la entrevista; para cambiarla, corrige la entrevista y regenera):"
                    : "Ficha que se imprime con este apartado (sale del expediente y la entrevista):"}
                </p>
                <table className="w-full text-xs">
                  {s.tabla.encabezados && (
                    <thead>
                      <tr>
                        {s.tabla.encabezados.map((h) => (
                          <th key={h} className="bg-luda-lila-light px-2 py-1 text-left font-semibold text-luda-lila-dark">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {s.tabla.filas.map((fila, k) => (
                      <tr key={k} className="border-t border-luda-lila/15">
                        {fila.map((celda, j) => (
                          <td
                            key={j}
                            className={`px-2 py-1 text-luda-gris ${!s.tabla?.encabezados && j === 0 ? "w-1/3 font-semibold" : ""}`}
                          >
                            {celda}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </LudaCard>
        </div>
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
