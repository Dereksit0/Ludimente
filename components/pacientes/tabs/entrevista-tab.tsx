"use client";

import {
  EntrevistaEditor,
  type CambiosEntrevista,
} from "@/components/entrevista/entrevista-editor";
import { useEntrevista, useGuardarEntrevista } from "@/hooks/use-entrevista";
import type { PacienteDetalle } from "@/hooks/use-pacientes";
import { datosIniciales } from "@/lib/entrevista/esquema";
import { hoyISO } from "@/lib/fechas";

export function EntrevistaTab({ paciente }: { paciente: PacienteDetalle }) {
  const { data: entrevista, isLoading } = useEntrevista(paciente.id);
  const guardar = useGuardarEntrevista();

  if (isLoading) return <p className="text-sm text-luda-gris-light">Cargando…</p>;

  return (
    <EntrevistaEditor
      entrevista={entrevista ?? null}
      // Sin entrevista aún: se precarga con lo que ya sabemos del expediente.
      datosIniciales={datosIniciales({ paciente, tutores: paciente.tutores }, hoyISO())}
      nombreMenor={`${paciente.nombre} ${paciente.apellido_paterno}`}
      sexoExpediente={paciente.sexo}
      guardando={guardar.isPending}
      guardar={(c: CambiosEntrevista) =>
        guardar.mutateAsync({ pacienteId: paciente.id, ...c })
      }
    />
  );
}
