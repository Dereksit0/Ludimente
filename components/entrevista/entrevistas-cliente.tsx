"use client";

import { useRouter } from "next/navigation";

import { ClipboardList, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { LudaCard } from "@/components/ui/luda-card";
import {
  useCrearEntrevistaLibre,
  useEliminarEntrevistaLibre,
  useEntrevistasSinPaciente,
} from "@/hooks/use-entrevista";
import { calcularNombreMenor } from "@/lib/entrevista/asignacion";
import { hoyISO, fechaHora } from "@/lib/fechas";

const ESTATUS: Record<string, { texto: string; clase: string }> = {
  borrador: { texto: "En captura", clase: "bg-gray-100 text-luda-gris" },
  por_revisar: { texto: "Por revisar", clase: "bg-yellow-50 text-yellow-700" },
  completa: { texto: "Completa", clase: "bg-green-50 text-green-700" },
};

export function EntrevistasCliente() {
  const router = useRouter();
  const confirmar = useConfirm();
  const { data: entrevistas, isLoading, isError } = useEntrevistasSinPaciente();
  const crear = useCrearEntrevistaLibre();
  const eliminar = useEliminarEntrevistaLibre();

  async function nueva() {
    try {
      const id = await crear.mutateAsync({ fecha_entrevista: hoyISO() });
      router.push(`/entrevistas/${id}`);
    } catch {
      toast.error("No se pudo abrir la entrevista. Intenta de nuevo.");
    }
  }

  async function borrar(id: string, nombre: string) {
    const ok = await confirmar({
      titulo: "Eliminar entrevista",
      mensaje: `Se borrará la entrevista de ${nombre} y no se puede recuperar. ¿Continuar?`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(id);
      toast.success("Entrevista eliminada");
    } catch {
      toast.error("No se pudo eliminar la entrevista");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-fredoka text-2xl text-luda-gris">Entrevistas iniciales</h1>
          <p className="text-sm text-luda-gris-light">
            Entrevistas a papás de niños que aún no están registrados. Cuando el niño ya tenga
            expediente, asigna la entrevista y se vuelve parte de él.
          </p>
        </div>
        <Button onClick={() => void nueva()} disabled={crear.isPending}>
          <Plus className="h-4 w-4" /> Nueva entrevista
        </Button>
      </div>

      {isLoading && <div className="skeleton-luda h-24" />}

      {isError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          No se pudieron cargar las entrevistas. Si acabas de actualizar el sistema, revisa que la
          migración 051 esté aplicada.
        </p>
      )}

      {!isLoading && !isError && entrevistas?.length === 0 && (
        <LudaCard className="flex flex-col items-center gap-2 p-8 text-center">
          <ClipboardList className="h-8 w-8 text-luda-lila" />
          <p className="font-bold text-luda-gris">No hay entrevistas pendientes de asignar</p>
          <p className="text-sm text-luda-gris-light">
            Pulsa «Nueva entrevista» para entrevistar a unos papás antes de registrar al niño.
          </p>
        </LudaCard>
      )}

      <ul className="space-y-2">
        {entrevistas?.map((e) => {
          const nombre = calcularNombreMenor(e.datos) ?? "Menor sin nombre";
          const est = ESTATUS[e.estatus] ?? ESTATUS.borrador;
          return (
            <li key={e.id}>
              <LudaCard className="flex flex-wrap items-center gap-3 p-4">
                <button
                  type="button"
                  onClick={() => router.push(`/entrevistas/${e.id}`)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-bold text-luda-gris">{nombre}</p>
                  <p className="text-xs text-luda-gris-light">
                    Actualizada {fechaHora(e.updated_at ?? e.created_at ?? new Date())}
                  </p>
                </button>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${est.clase}`}>
                  {est.texto}
                </span>
                <Button size="sm" variant="outline" onClick={() => router.push(`/entrevistas/${e.id}`)}>
                  Abrir
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Eliminar la entrevista de ${nombre}`}
                  onClick={() => void borrar(e.id, nombre)}
                  disabled={eliminar.isPending}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </LudaCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
