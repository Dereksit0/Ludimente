"use client";

import { useMemo, useState } from "react";

import { BookMarked, Copy, PencilLine, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { LudaCard } from "@/components/ui/luda-card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { TagsInput } from "@/components/ui/tags-input";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "@/components/pacientes/form-nuevo-paciente/campo";
import { useConfiguracion } from "@/hooks/use-configuracion";
import { useDraftState } from "@/hooks/use-form-draft";
import { usePacientes } from "@/hooks/use-pacientes";
import { usePsicologos } from "@/hooks/use-perfiles";
import {
  portadaADatos,
  usePortadas,
  useEliminarPortada,
  useGuardarPortada,
  type PortadaItem,
} from "@/hooks/use-portadas";
import { edadLegible, fechaCorta } from "@/lib/fechas";
import { imprimirPortada, type CampoPortada } from "@/lib/print-portada";

/** Títulos de informe que el consultorio usa con más frecuencia. */
const TITULOS_SUGERIDOS = [
  "INFORME PSICOPEDAGÓGICO",
  "INFORME PSICOLÓGICO",
  "INFORME DE EVALUACIÓN",
  "INFORME DE INTERVENCIÓN",
  "INFORME DE SEGUIMIENTO",
  "INFORME NEUROPSICOLÓGICO",
  "PLAN DE INTERVENCIÓN",
  "REPORTE DE PROGRESO",
];

interface FormPortada {
  paciente_id: string;
  titulo: string;
  subtitulo: string;
  nombre_paciente: string;
  edad: string;
  grado: string;
  escuela: string;
  evaluadores: string[];
  fecha_informe: string;
  numero_expediente: string;
  campos_extra: CampoPortada[];
  notas: string;
}

const FORM_VACIO: FormPortada = {
  paciente_id: "",
  titulo: "INFORME PSICOPEDAGÓGICO",
  subtitulo: "",
  nombre_paciente: "",
  edad: "",
  grado: "",
  escuela: "",
  evaluadores: [],
  fecha_informe: new Date().toISOString().slice(0, 10),
  numero_expediente: "",
  campos_extra: [],
  notas: "",
};

function itemAForm(p: PortadaItem): FormPortada {
  return {
    paciente_id: p.paciente_id ?? "",
    titulo: p.titulo,
    subtitulo: p.subtitulo ?? "",
    nombre_paciente: p.nombre_paciente,
    edad: p.edad ?? "",
    grado: p.grado ?? "",
    escuela: p.escuela ?? "",
    evaluadores: p.evaluadores ?? [],
    fecha_informe: p.fecha_informe ?? "",
    numero_expediente: p.numero_expediente ?? "",
    campos_extra: p.camposExtra,
    notas: p.notas ?? "",
  };
}

export function PortadasCliente() {
  const { data: portadas = [], isLoading } = usePortadas();
  const { data: config } = useConfiguracion();
  const eliminar = useEliminarPortada();
  const confirmar = useConfirm();
  const [busqueda, setBusqueda] = useState("");
  /** `null` = cerrado. Con `id` = edición; sin `id` = alta nueva. */
  const [editando, setEditando] = useState<
    { id?: string; valores: FormPortada } | null
  >(null);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return portadas;
    return portadas.filter(
      (p) =>
        p.nombre_paciente.toLowerCase().includes(q) ||
        p.titulo.toLowerCase().includes(q) ||
        (p.numero_expediente ?? "").toLowerCase().includes(q),
    );
  }, [portadas, busqueda]);

  async function borrar(p: PortadaItem) {
    const ok = await confirmar({
      titulo: "Eliminar portada",
      mensaje: `¿Eliminar la portada “${p.titulo}” de ${p.nombre_paciente}?`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(p.id);
      toast.success("Portada eliminada");
    } catch {
      toast.error("No se pudo eliminar (revisa permisos: admin o terapeuta)");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-fredoka text-3xl text-luda-gris">
            Portadas de informe
          </h1>
          <p className="mt-1 text-sm text-luda-gris-light">
            Captura los datos de la carátula (paciente, edad, grado,
            evaluadores, fecha y expediente). La portada se imprime sola o como
            primera página de cualquier formato.
          </p>
        </div>
        <Button onClick={() => setEditando({ valores: { ...FORM_VACIO } })}>
          <Plus /> Nueva portada
        </Button>
      </div>

      <div className="relative sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-luda-gris-light" />
        <Input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar paciente, informe o expediente…"
          className="h-9 pl-9 text-xs"
        />
      </div>

      {isLoading && <p className="text-sm text-luda-gris-light">Cargando…</p>}

      {!isLoading && visibles.length === 0 && (
        <LudaCard className="p-8 text-center">
          <BookMarked className="mx-auto h-10 w-10 text-luda-lila" />
          <p className="mt-3 font-semibold text-luda-gris">
            Aún no hay portadas capturadas
          </p>
          <p className="mt-1 text-sm text-luda-gris-light">
            Crea una y quedará guardada para reimprimirla o editarla cuando
            haga falta.
          </p>
        </LudaCard>
      )}

      <div className="space-y-2">
        {visibles.map((p) => (
          <LudaCard key={p.id} className="flex flex-wrap items-center gap-3 p-4">
            <BookMarked className="h-5 w-5 shrink-0 text-luda-lila-dark" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-luda-gris">
                {p.titulo}
              </p>
              <p className="text-xs text-luda-gris-light">
                {p.nombre_paciente}
                {p.edad ? ` · ${p.edad}` : ""}
                {p.grado ? ` · ${p.grado}` : ""}
                {p.numero_expediente ? ` · ${p.numero_expediente}` : ""}
                {p.fecha_informe ? ` · ${fechaCorta(p.fecha_informe)}` : ""}
              </p>
            </div>
            {!p.paciente_id && (
              <span className="rounded-full bg-luda-amarillo-light px-2.5 py-0.5 text-xs font-semibold text-luda-gris">
                Sin expediente ligado
              </span>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => imprimirPortada(portadaADatos(p), config)}
            >
              <Printer className="h-4 w-4" /> Imprimir
            </Button>
            <button
              onClick={() => setEditando({ id: p.id, valores: itemAForm(p) })}
              aria-label="Editar"
              className="rounded-lg p-2 text-luda-gris-light hover:bg-luda-lila-light hover:text-luda-lila-dark"
            >
              <PencilLine className="h-4 w-4" />
            </button>
            <button
              onClick={() =>
                setEditando({
                  valores: {
                    ...itemAForm(p),
                    fecha_informe: new Date().toISOString().slice(0, 10),
                  },
                })
              }
              aria-label="Duplicar"
              className="rounded-lg p-2 text-luda-gris-light hover:bg-luda-lila-light hover:text-luda-lila-dark"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              onClick={() => borrar(p)}
              aria-label="Eliminar"
              className="rounded-lg p-2 text-luda-gris-light hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </LudaCard>
        ))}
      </div>

      {editando && (
        <ModalPortada
          id={editando.id}
          inicial={editando.valores}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function ModalPortada({
  id,
  inicial,
  onCerrar,
}: {
  id?: string;
  inicial: FormPortada;
  onCerrar: () => void;
}) {
  const { data: pacientes = [] } = usePacientes();
  const { data: psicologos = [] } = usePsicologos();
  const { data: config } = useConfiguracion();
  const guardar = useGuardarPortada();

  const [v, setV] = useState<FormPortada>(inicial);

  const { limpiar } = useDraftState({
    clave: `draft:portada:${id ?? "nueva"}`,
    activo: true,
    valores: v as unknown as Record<string, unknown>,
    onRestaurar: (b) => setV(b as unknown as FormPortada),
  });

  function set<K extends keyof FormPortada>(key: K, valor: FormPortada[K]) {
    setV((prev) => ({ ...prev, [key]: valor }));
  }

  /** Al elegir un paciente del sistema se copian sus datos (siguen siendo editables). */
  function elegirPaciente(pacienteId: string) {
    const p = pacientes.find((x) => x.id === pacienteId);
    if (!p) {
      set("paciente_id", "");
      return;
    }
    setV((prev) => ({
      ...prev,
      paciente_id: p.id,
      nombre_paciente: `${p.nombre} ${p.apellido_paterno} ${p.apellido_materno ?? ""}`.trim(),
      edad: p.fecha_nacimiento ? edadLegible(p.fecha_nacimiento) : prev.edad,
      grado: p.grado_escolar ?? prev.grado,
      escuela: p.escuela ?? prev.escuela,
      numero_expediente: p.numero_expediente ?? prev.numero_expediente,
      evaluadores:
        prev.evaluadores.length > 0
          ? prev.evaluadores
          : p.psicologo?.full_name
            ? [p.psicologo.full_name]
            : [],
    }));
  }

  const datos = {
    titulo: v.titulo,
    subtitulo: v.subtitulo || null,
    nombre_paciente: v.nombre_paciente || "Nombre del paciente",
    edad: v.edad || null,
    grado: v.grado || null,
    escuela: v.escuela || null,
    evaluadores: v.evaluadores,
    fecha_informe: v.fecha_informe || null,
    numero_expediente: v.numero_expediente || null,
    campos_extra: v.campos_extra,
  };

  async function onGuardar(imprimir: boolean) {
    if (!v.nombre_paciente.trim()) {
      toast.error("Escribe el nombre del paciente");
      return;
    }
    if (!v.titulo.trim()) {
      toast.error("Escribe el título del informe");
      return;
    }
    try {
      await guardar.mutateAsync({
        id,
        paciente_id: v.paciente_id || null,
        titulo: v.titulo.trim(),
        subtitulo: v.subtitulo.trim() || null,
        nombre_paciente: v.nombre_paciente.trim(),
        edad: v.edad.trim() || null,
        grado: v.grado.trim() || null,
        escuela: v.escuela.trim() || null,
        evaluadores: v.evaluadores,
        fecha_informe: v.fecha_informe || null,
        numero_expediente: v.numero_expediente.trim() || null,
        campos_extra: v.campos_extra.filter(
          (c) => c.etiqueta.trim() || c.valor.trim(),
        ) as never,
        notas: v.notas.trim() || null,
      });
      limpiar();
      toast.success(id ? "Portada actualizada" : "Portada guardada");
      if (imprimir) imprimirPortada(datos, config);
      onCerrar();
    } catch {
      toast.error("No se pudo guardar (revisa permisos: admin o terapeuta)");
    }
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={id ? "Editar portada" : "Nueva portada de informe"}
      className="max-w-3xl"
    >
      <div className="space-y-4">
        <Campo
          label="Traer datos de un paciente del sistema (opcional)"
          htmlFor="pt-paciente"
        >
          <Select
            id="pt-paciente"
            value={v.paciente_id}
            onChange={(e) => elegirPaciente(e.target.value)}
          >
            <option value="">Capturar a mano…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} {p.apellido_paterno} · {p.numero_expediente}
              </option>
            ))}
          </Select>
        </Campo>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo label="Título del informe" htmlFor="pt-titulo" requerido>
            <Input
              id="pt-titulo"
              list="pt-titulos"
              value={v.titulo}
              onChange={(e) => set("titulo", e.target.value.toUpperCase())}
            />
            <datalist id="pt-titulos">
              {TITULOS_SUGERIDOS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Campo>
          <Campo label="Subtítulo (opcional)" htmlFor="pt-sub">
            <Input
              id="pt-sub"
              value={v.subtitulo}
              onChange={(e) => set("subtitulo", e.target.value)}
              placeholder="Ej. Evaluación inicial · Ciclo 2026-2027"
            />
          </Campo>
          <Campo
            label="Nombre del paciente"
            htmlFor="pt-nombre"
            requerido
            className="sm:col-span-2"
          >
            <Input
              id="pt-nombre"
              value={v.nombre_paciente}
              onChange={(e) => set("nombre_paciente", e.target.value)}
            />
          </Campo>
          <Campo label="Edad" htmlFor="pt-edad">
            <Input
              id="pt-edad"
              value={v.edad}
              onChange={(e) => set("edad", e.target.value)}
              placeholder="7 años"
            />
          </Campo>
          <Campo label="Grado" htmlFor="pt-grado">
            <Input
              id="pt-grado"
              value={v.grado}
              onChange={(e) => set("grado", e.target.value)}
              placeholder="2° primaria"
            />
          </Campo>
          <Campo label="Escuela (opcional)" htmlFor="pt-escuela">
            <Input
              id="pt-escuela"
              value={v.escuela}
              onChange={(e) => set("escuela", e.target.value)}
            />
          </Campo>
          <Campo label="Número de expediente" htmlFor="pt-exp">
            <Input
              id="pt-exp"
              value={v.numero_expediente}
              onChange={(e) => set("numero_expediente", e.target.value)}
            />
          </Campo>
          <Campo label="Fecha del informe" htmlFor="pt-fecha">
            <Input
              id="pt-fecha"
              type="date"
              value={v.fecha_informe}
              onChange={(e) => set("fecha_informe", e.target.value)}
            />
          </Campo>
        </div>

        <Campo label="Evaluadores (uno por línea, Enter para agregar)">
          <TagsInput
            value={v.evaluadores}
            onChange={(tags) => set("evaluadores", tags)}
            sugerencias={psicologos.map((p) => p.full_name ?? "").filter(Boolean)}
            placeholder="Lic. Nombre Apellido…"
          />
        </Campo>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-luda-gris">
              Campos adicionales
            </p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                set("campos_extra", [
                  ...v.campos_extra,
                  { etiqueta: "", valor: "" },
                ])
              }
            >
              <Plus className="h-4 w-4" /> Agregar campo
            </Button>
          </div>
          {v.campos_extra.length === 0 && (
            <p className="text-xs text-luda-gris-light">
              Úsalos para lo que la portada necesite: turno, motivo de
              evaluación, fecha de aplicación, terapeuta que deriva…
            </p>
          )}
          {v.campos_extra.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={c.etiqueta}
                placeholder="Etiqueta"
                onChange={(e) =>
                  set(
                    "campos_extra",
                    v.campos_extra.map((x, j) =>
                      j === i ? { ...x, etiqueta: e.target.value } : x,
                    ),
                  )
                }
                className="h-9 text-xs sm:max-w-[38%]"
              />
              <Input
                value={c.valor}
                placeholder="Valor"
                onChange={(e) =>
                  set(
                    "campos_extra",
                    v.campos_extra.map((x, j) =>
                      j === i ? { ...x, valor: e.target.value } : x,
                    ),
                  )
                }
                className="h-9 flex-1 text-xs"
              />
              <button
                type="button"
                aria-label="Quitar campo"
                onClick={() =>
                  set(
                    "campos_extra",
                    v.campos_extra.filter((_, j) => j !== i),
                  )
                }
                className="rounded-lg p-2 text-luda-gris-light hover:bg-red-50 hover:text-red-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <Campo label="Notas internas (no se imprimen)" htmlFor="pt-notas">
          <Textarea
            id="pt-notas"
            value={v.notas}
            onChange={(e) => set("notas", e.target.value)}
            className="min-h-[70px]"
          />
        </Campo>

        <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-luda-lila/15 bg-white pt-3">
          <Button type="button" variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => imprimirPortada(datos, config)}
          >
            <Printer className="h-4 w-4" /> Vista previa
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onGuardar(false)}
            disabled={guardar.isPending}
          >
            Guardar
          </Button>
          <Button
            type="button"
            onClick={() => onGuardar(true)}
            disabled={guardar.isPending}
          >
            <Printer className="h-4 w-4" /> Guardar e imprimir
          </Button>
        </div>
      </div>
    </Modal>
  );
}
