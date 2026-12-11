"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ArrowLeft, UserCheck } from "lucide-react";

import { AsignarEntrevistaModal } from "@/components/entrevista/asignar-entrevista-modal";
import {
  EntrevistaEditor,
  type CambiosEntrevista,
} from "@/components/entrevista/entrevista-editor";
import { Button } from "@/components/ui/button";
import { useEntrevistaPorId, useGuardarEntrevistaLibre } from "@/hooks/use-entrevista";

export function EntrevistaLibreCliente({ id }: { id: string }) {
  const router = useRouter();
  const { data: entrevista, isLoading, isError } = useEntrevistaPorId(id);
  const guardar = useGuardarEntrevistaLibre();
  const [asignando, setAsignando] = useState(false);

  const volver = (
    <Link
      href="/entrevistas"
      className="inline-flex items-center gap-1 text-sm font-semibold text-luda-gris-light hover:text-luda-lila-dark"
    >
      <ArrowLeft className="h-4 w-4" /> Entrevistas iniciales
    </Link>
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="skeleton-luda h-24" />
        <div className="skeleton-luda h-64" />
      </div>
    );
  }

  if (isError || !entrevista) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        {volver}
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          No encontramos esta entrevista o no tienes acceso a ella.
        </p>
      </div>
    );
  }

  // Ya se asignó (por ejemplo desde otra pestaña): se manda al expediente.
  if (entrevista.paciente_id) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {volver}
        <p className="rounded-xl border border-luda-lila/20 bg-luda-lila-light/40 px-4 py-3 text-sm text-luda-gris">
          Esta entrevista ya está asignada a un expediente.{" "}
          <Link
            href={`/pacientes/${entrevista.paciente_id}`}
            className="font-semibold text-luda-lila-dark underline"
          >
            Ir al expediente
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-3">
      {volver}
      <EntrevistaEditor
        key={entrevista.id}
        entrevista={entrevista}
        datosIniciales={entrevista.datos}
        guardando={guardar.isPending}
        descripcion="Entrevista sin expediente. Se guarda sola; cuando el niño esté registrado, asígnala a su paciente."
        guardar={(c: CambiosEntrevista) => guardar.mutateAsync({ id: entrevista.id, ...c })}
        acciones={
          <Button size="sm" onClick={() => setAsignando(true)}>
            <UserCheck className="h-4 w-4" /> Asignar a paciente
          </Button>
        }
      />
      <AsignarEntrevistaModal
        entrevista={entrevista}
        abierto={asignando}
        onCerrar={() => setAsignando(false)}
        onAsignada={(pacienteId) => router.push(`/pacientes/${pacienteId}`)}
      />
    </div>
  );
}
