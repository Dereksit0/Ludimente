"use client";

import { useMemo, useState } from "react";

import { ClipboardCheck, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { BaremosPlonModal } from "@/components/pruebas/baremos-plon-modal";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { LudaCard } from "@/components/ui/luda-card";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { PacienteDetalle } from "@/hooks/use-pacientes";
import {
  useBaremosPlonR,
  useEliminarPrueba,
  useGuardarPrueba,
  usePruebasPaciente,
  type PruebaAplicada,
} from "@/hooks/use-pruebas";
import { fechaCorta, hoyISO } from "@/lib/fechas";
import {
  AREAS_PLON_R,
  EDADES_PLON_R,
  NIVELES_PLON,
  PLON_R_NOMBRE,
  aPuntuacion,
  datosPlonRVacios,
  edadEnAnios,
  etiquetaNivel,
  grupoSugerido,
  interpretacionArea,
  resultadosPlonR,
  resumenGeneral,
  textoResultado,
  type AreaBaremoId,
  type Baremo,
  type DatosPlonR,
  type NivelPlon,
} from "@/lib/pruebas/plon-r";

const CLASE_NIVEL: Record<NivelPlon, string> = {
  normal: "bg-green-50 text-green-700",
  necesita_mejorar: "bg-yellow-50 text-yellow-700",
  retraso: "bg-red-50 text-red-600",
};

interface Borrador {
  id?: string;
  fechaAplicacion: string;
  aplicador: string;
  observaciones: string;
  datos: DatosPlonR;
}

function borradorNuevo(paciente: PacienteDetalle): Borrador {
  const hoy = hoyISO();
  const edad = edadEnAnios(paciente.fecha_nacimiento, hoy);
  return {
    fechaAplicacion: hoy,
    aplicador: "",
    observaciones: "",
    datos: datosPlonRVacios(grupoSugerido(edad) ?? EDADES_PLON_R[0]),
  };
}

export function PruebasTab({ paciente }: { paciente: PacienteDetalle }) {
  const { data: pruebas, isLoading } = usePruebasPaciente(paciente.id);
  const { data: baremos = [] } = useBaremosPlonR();
  const confirmar = useConfirm();
  const guardar = useGuardarPrueba();
  const eliminar = useEliminarPrueba(paciente.id);

  const [editando, setEditando] = useState<Borrador | null>(null);
  const [verBaremos, setVerBaremos] = useState(false);
  const [seleccion, setSeleccion] = useState<string | null>(null);

  const actual: PruebaAplicada | undefined = useMemo(
    () => pruebas?.find((p) => p.id === seleccion) ?? pruebas?.[0],
    [pruebas, seleccion],
  );

  const edadHoy = edadEnAnios(paciente.fecha_nacimiento, hoyISO());
  const edadAplicacion = editando
    ? edadEnAnios(paciente.fecha_nacimiento, editando.fechaAplicacion)
    : null;

  function cambiar(parcial: Partial<Borrador>) {
    setEditando((b) => (b ? { ...b, ...parcial } : b));
  }
  function cambiarDatos(fn: (d: DatosPlonR) => DatosPlonR) {
    setEditando((b) => (b ? { ...b, datos: fn(b.datos) } : b));
  }

  async function guardarBorrador() {
    if (!editando) return;
    if (!editando.fechaAplicacion) {
      toast.error("Indica la fecha de aplicación");
      return;
    }
    const invalidos = AREAS_PLON_R.filter((a) => {
      const t = editando.datos.puntos[a.id];
      return t !== undefined && t.trim() !== "" && aPuntuacion(t) === null;
    });
    if (invalidos.length > 0) {
      toast.error(`Revisa la puntuación de ${invalidos.map((a) => a.nombre).join(", ")}: debe ser un número.`);
      return;
    }
    try {
      const id = await guardar.mutateAsync({ ...editando, pacienteId: paciente.id });
      toast.success("Prueba guardada");
      setSeleccion(id);
      setEditando(null);
    } catch {
      toast.error("No se pudo guardar la prueba. Revisa que la migración 052 esté aplicada.");
    }
  }

  async function borrar(p: PruebaAplicada) {
    const ok = await confirmar({
      titulo: "Eliminar prueba",
      mensaje: `Se borrará la aplicación del ${fechaCorta(p.fechaAplicacion)} y sus resultados. ¿Continuar?`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(p.id);
      toast.success("Prueba eliminada");
    } catch {
      toast.error("No se pudo eliminar la prueba");
    }
  }

  function editar(p: PruebaAplicada) {
    setEditando({
      id: p.id,
      fechaAplicacion: p.fechaAplicacion,
      aplicador: p.aplicador,
      observaciones: p.observaciones,
      datos: p.datos,
    });
  }

  if (isLoading) return <p className="text-sm text-luda-gris-light">Cargando…</p>;

  return (
    <div className="space-y-4">
      <LudaCard className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-luda-gris">Pruebas</h3>
          <p className="text-xs text-luda-gris-light">
            {PLON_R_NOMBRE} · de 3 a 5 años. Primero se captura la aplicación y de ahí salen los
            resultados.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setVerBaremos(true)}>
          <Settings2 className="h-4 w-4" /> Baremos
        </Button>
      </LudaCard>

      <Tabs defaultValue="pruebas">
        <TabsList>
          <TabsTrigger value="pruebas">1. Pruebas</TabsTrigger>
          <TabsTrigger value="resultados">2. Resultados</TabsTrigger>
        </TabsList>

        <TabsContent value="pruebas" className="space-y-4">
          {editando ? (
            <LudaCard className="space-y-4 p-5">
              <h4 className="font-fredoka text-xl text-luda-lila-dark">
                {editando.id ? "Editar aplicación" : "Nueva aplicación"} del PLON-R
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="pl-fecha" className="text-xs font-semibold text-luda-gris">
                    Fecha de aplicación
                  </label>
                  <Input
                    id="pl-fecha"
                    type="date"
                    value={editando.fechaAplicacion}
                    onChange={(e) => cambiar({ fechaAplicacion: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pl-aplicador" className="text-xs font-semibold text-luda-gris">
                    Quién la aplicó
                  </label>
                  <Input
                    id="pl-aplicador"
                    value={editando.aplicador}
                    onChange={(e) => cambiar({ aplicador: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pl-edad" className="text-xs font-semibold text-luda-gris">
                    Baremo de edad
                  </label>
                  <Select
                    id="pl-edad"
                    value={editando.datos.edadGrupo}
                    onChange={(e) =>
                      cambiarDatos((d) => ({ ...d, edadGrupo: Number(e.target.value) }))
                    }
                  >
                    {EDADES_PLON_R.map((e) => (
                      <option key={e} value={e}>
                        {e} años
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {edadAplicacion !== null && grupoSugerido(edadAplicacion) === null && (
                <p className="rounded-xl bg-yellow-50 px-3 py-2 text-xs font-semibold text-yellow-700">
                  A la fecha de aplicación tiene {edadAplicacion} años. Esta versión del PLON-R
                  cubre de 3 a 5 años; revisa que el baremo elegido sea el correcto.
                </p>
              )}
              {edadAplicacion !== null &&
                grupoSugerido(edadAplicacion) !== null &&
                grupoSugerido(edadAplicacion) !== editando.datos.edadGrupo && (
                  <p className="rounded-xl bg-yellow-50 px-3 py-2 text-xs font-semibold text-yellow-700">
                    A la fecha de aplicación tiene {edadAplicacion} años, pero elegiste el baremo
                    de {editando.datos.edadGrupo}.
                  </p>
                )}

              <div className="space-y-3">
                {AREAS_PLON_R.map((a) => (
                  <div key={a.id} className="rounded-xl border border-luda-lila/15 p-3">
                    <div className="mb-2">
                      <p className="text-sm font-bold text-luda-gris">
                        {a.nombre} <span className="font-normal text-luda-gris-light">· {a.dimension}</span>
                      </p>
                      <p className="text-xs text-luda-gris-light">{a.descripcion}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
                      <div className="space-y-1">
                        <label htmlFor={`pl-p-${a.id}`} className="text-xs font-semibold text-luda-gris">
                          Puntuación directa
                        </label>
                        <Input
                          id={`pl-p-${a.id}`}
                          inputMode="decimal"
                          value={editando.datos.puntos[a.id] ?? ""}
                          onChange={(e) =>
                            cambiarDatos((d) => ({ ...d, puntos: { ...d.puntos, [a.id]: e.target.value } }))
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor={`pl-n-${a.id}`} className="text-xs font-semibold text-luda-gris">
                          Observaciones del área
                        </label>
                        <Textarea
                          id={`pl-n-${a.id}`}
                          className="min-h-[44px] text-sm"
                          value={editando.datos.notas[a.id] ?? ""}
                          onChange={(e) =>
                            cambiarDatos((d) => ({ ...d, notas: { ...d.notas, [a.id]: e.target.value } }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label htmlFor="pl-obs" className="text-xs font-semibold text-luda-gris">
                  Observaciones generales de la aplicación
                </label>
                <Textarea
                  id="pl-obs"
                  value={editando.observaciones}
                  onChange={(e) => cambiar({ observaciones: e.target.value })}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-luda-lila/15 pt-3">
                <Button variant="ghost" onClick={() => setEditando(null)}>
                  Cancelar
                </Button>
                <Button onClick={() => void guardarBorrador()} disabled={guardar.isPending}>
                  Guardar prueba
                </Button>
              </div>
            </LudaCard>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-luda-gris-light">
                  {edadHoy !== null ? `Edad actual: ${edadHoy} años.` : ""}
                </p>
                <Button onClick={() => setEditando(borradorNuevo(paciente))}>
                  <Plus className="h-4 w-4" /> Nueva aplicación
                </Button>
              </div>

              {pruebas?.length === 0 && (
                <LudaCard className="flex flex-col items-center gap-2 p-8 text-center">
                  <ClipboardCheck className="h-8 w-8 text-luda-lila" />
                  <p className="font-bold text-luda-gris">Aún no hay pruebas aplicadas</p>
                  <p className="text-sm text-luda-gris-light">
                    Aplica el PLON-R con tu manual y captura aquí la puntuación de cada área.
                  </p>
                </LudaCard>
              )}

              <ul className="space-y-2">
                {pruebas?.map((p) => (
                  <li key={p.id}>
                    <LudaCard className="flex flex-wrap items-center gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-luda-gris">PLON-R · {fechaCorta(p.fechaAplicacion)}</p>
                        <p className="text-xs text-luda-gris-light">
                          Baremo de {p.datos.edadGrupo} años
                          {p.aplicador ? ` · Aplicó ${p.aplicador}` : ""}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => editar(p)}>
                        <Pencil className="h-4 w-4" /> Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Eliminar la prueba del ${fechaCorta(p.fechaAplicacion)}`}
                        onClick={() => void borrar(p)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </LudaCard>
                  </li>
                ))}
              </ul>
            </>
          )}
        </TabsContent>

        <TabsContent value="resultados" className="space-y-4">
          {!actual ? (
            <LudaCard className="p-6 text-center text-sm text-luda-gris-light">
              Los resultados salen de las pruebas aplicadas. Captura primero una aplicación en
              «1. Pruebas».
            </LudaCard>
          ) : (
            <ResultadosPrueba
              pruebas={pruebas ?? []}
              actual={actual}
              onElegir={setSeleccion}
              baremos={baremos}
              onBaremos={() => setVerBaremos(true)}
            />
          )}
        </TabsContent>
      </Tabs>

      <BaremosPlonModal abierto={verBaremos} onCerrar={() => setVerBaremos(false)} />
    </div>
  );
}

function ResultadosPrueba({
  pruebas,
  actual,
  onElegir,
  baremos,
  onBaremos,
}: {
  pruebas: PruebaAplicada[];
  actual: PruebaAplicada;
  onElegir: (id: string) => void;
  baremos: Baremo[];
  onBaremos: () => void;
}) {
  const resultado = useMemo(() => resultadosPlonR(actual.datos, baremos), [actual, baremos]);
  const resumen = resumenGeneral(resultado);
  const [nivelesEnEdicion, setNivelesEnEdicion] = useState(false);
  const guardar = useGuardarPrueba();

  async function elegirNivel(area: AreaBaremoId, nivel: NivelPlon | "") {
    const nivelManual = { ...actual.datos.nivelManual };
    if (nivel === "") delete nivelManual[area];
    else nivelManual[area] = nivel;
    try {
      await guardar.mutateAsync({
        id: actual.id,
        pacienteId: actual.pacienteId,
        fechaAplicacion: actual.fechaAplicacion,
        aplicador: actual.aplicador,
        observaciones: actual.observaciones,
        datos: { ...actual.datos, nivelManual },
      });
    } catch {
      toast.error("No se pudo guardar el nivel");
    }
  }

  const filas = [...resultado.areas, resultado.total];

  return (
    <div className="space-y-4">
      <LudaCard className="flex flex-wrap items-end gap-3 p-4">
        {pruebas.length > 1 && (
          <div className="space-y-1">
            <label htmlFor="res-prueba" className="text-xs font-semibold text-luda-gris">
              Aplicación
            </label>
            <Select id="res-prueba" value={actual.id} onChange={(e) => onElegir(e.target.value)}>
              {pruebas.map((p) => (
                <option key={p.id} value={p.id}>
                  PLON-R · {fechaCorta(p.fechaAplicacion)}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-bold text-luda-gris">
            PLON-R · {fechaCorta(actual.fechaAplicacion)}
          </p>
          <p className="text-xs text-luda-gris-light">Baremo de {actual.datos.edadGrupo} años</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setNivelesEnEdicion((v) => !v)}>
          {nivelesEnEdicion ? "Listo" : "Ajustar niveles a mano"}
        </Button>
      </LudaCard>

      {resultado.faltanBaremos && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          <p className="min-w-0 flex-1">
            Faltan los baremos de {actual.datos.edadGrupo} años, por eso el nivel no se calcula
            solo. Captúralos desde el manual o elige el nivel a mano.
          </p>
          <Button size="sm" variant="outline" onClick={onBaremos}>
            Cargar baremos
          </Button>
        </div>
      )}

      {!resultado.hayCaptura && (
        <p className="rounded-xl bg-luda-lila-light/40 px-4 py-3 text-sm text-luda-gris">
          Esta aplicación todavía no tiene puntuaciones. Edítala en «1. Pruebas».
        </p>
      )}

      <LudaCard className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-luda-lila-light text-left text-xs text-luda-lila-dark">
              <th className="px-3 py-2 font-semibold">Área</th>
              <th className="px-3 py-2 font-semibold">Puntuación</th>
              <th className="px-3 py-2 font-semibold">Nivel</th>
              <th className="px-3 py-2 font-semibold">Interpretación</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((a) => (
              <tr key={a.id} className="border-t border-luda-lila/10 align-top">
                <td className="px-3 py-2 font-semibold text-luda-gris">
                  {a.nombre}
                  {a.dimension !== "Total" && (
                    <span className="block text-xs font-normal text-luda-gris-light">{a.dimension}</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-luda-gris">
                  {textoResultado({ ...a, nivel: null })}
                </td>
                <td className="px-3 py-2">
                  {nivelesEnEdicion ? (
                    <Select
                      aria-label={`Nivel de ${a.nombre}`}
                      value={actual.datos.nivelManual[a.id] ?? ""}
                      onChange={(e) => void elegirNivel(a.id, e.target.value as NivelPlon | "")}
                      className="h-9 text-xs"
                    >
                      <option value="">Según baremo</option>
                      {NIVELES_PLON.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.etiqueta}
                        </option>
                      ))}
                    </Select>
                  ) : a.nivel ? (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CLASE_NIVEL[a.nivel]}`}>
                      {etiquetaNivel(a.nivel)}
                      {a.origen === "manual" ? " · a mano" : ""}
                    </span>
                  ) : (
                    <span className="text-xs text-luda-gris-light">Sin nivel</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs text-luda-gris">{interpretacionArea(a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </LudaCard>

      {resumen && (
        <LudaCard className="space-y-1 p-4">
          <p className="text-xs font-semibold text-luda-gris-light">Panorama general</p>
          <p className="text-sm text-luda-gris">{resumen}</p>
          <p className="text-xs text-luda-gris-light">
            Resultado de una prueba de tamizaje: se interpreta junto con la entrevista, la
            observación y el resto de la evaluación. Para llevarlo al informe, usa «Traer
            resultados de las pruebas» en la pestaña Informe.
          </p>
        </LudaCard>
      )}
    </div>
  );
}
