"use client";

import { useMemo, useState } from "react";

import { Search } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  PacienteYaTieneEntrevista,
  useAsignarEntrevista,
  type EntrevistaInicial,
} from "@/hooks/use-entrevista";
import { usePacientes } from "@/hooks/use-pacientes";
import { createClient } from "@/lib/supabase/client";
import { useQuery } from "@tanstack/react-query";

import { calcularNombreMenor, normalizarBusqueda } from "@/lib/entrevista/asignacion";

interface Props {
  entrevista: EntrevistaInicial;
  abierto: boolean;
  onCerrar: () => void;
  /** Se llama con el id del paciente cuando la entrevista ya quedó asignada. */
  onAsignada: (pacienteId: string) => void;
}

/** Ids de pacientes que ya tienen entrevista (no se les puede asignar otra). */
function usePacientesConEntrevista(habilitado: boolean) {
  return useQuery({
    queryKey: ["entrevistas", "pacientes-con-entrevista"],
    enabled: habilitado,
    queryFn: async (): Promise<Set<string>> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .select("paciente_id")
        .not("paciente_id", "is", null);
      if (error) throw error;
      return new Set((data ?? []).flatMap((r) => (r.paciente_id ? [r.paciente_id] : [])));
    },
  });
}

export function AsignarEntrevistaModal({ entrevista, abierto, onCerrar, onAsignada }: Props) {
  const { data: pacientes, isLoading } = usePacientes();
  const { data: conEntrevista } = usePacientesConEntrevista(abierto);
  const asignar = useAsignarEntrevista();
  const [busqueda, setBusqueda] = useState("");

  const nombreEntrevista = calcularNombreMenor(entrevista.datos);

  // Se sugiere primero a quien se llame igual que el menor de la entrevista.
  const lista = useMemo(() => {
    const q = normalizarBusqueda(busqueda || "");
    const base = (pacientes ?? []).filter((p) => {
      const nombre = normalizarBusqueda(
        [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(" "),
      );
      return q === "" || nombre.includes(q);
    });
    const objetivo = normalizarBusqueda(nombreEntrevista ?? "");
    return base
      .map((p) => {
        const nombre = [p.nombre, p.apellido_paterno, p.apellido_materno].filter(Boolean).join(" ");
        return {
          p,
          nombre,
          ocupado: conEntrevista?.has(p.id) ?? false,
          coincide: objetivo !== "" && normalizarBusqueda(nombre) === objetivo,
        };
      })
      .sort((a, b) => Number(b.coincide) - Number(a.coincide) || a.nombre.localeCompare(b.nombre));
  }, [pacientes, busqueda, conEntrevista, nombreEntrevista]);

  async function elegir(pacienteId: string, nombre: string) {
    try {
      await asignar.mutateAsync({ id: entrevista.id, pacienteId });
      toast.success(`Entrevista asignada a ${nombre}`);
      onAsignada(pacienteId);
    } catch (e) {
      toast.error(
        e instanceof PacienteYaTieneEntrevista
          ? e.message
          : "No se pudo asignar la entrevista. Intenta de nuevo.",
      );
    }
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Asignar a un paciente">
      <p className="mb-3 text-sm text-luda-gris-light">
        {nombreEntrevista
          ? `Elige el expediente de ${nombreEntrevista}. `
          : "Elige el expediente al que pertenece esta entrevista. "}
        Cada paciente tiene una sola entrevista inicial.
      </p>

      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-luda-gris-light" />
        <Input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar paciente por nombre"
          aria-label="Buscar paciente por nombre"
          className="pl-9"
        />
      </div>

      <div className="max-h-72 space-y-1 overflow-y-auto">
        {isLoading && <p className="text-sm text-luda-gris-light">Cargando pacientes…</p>}
        {!isLoading && lista.length === 0 && (
          <p className="rounded-xl bg-luda-lila-light/40 px-3 py-4 text-center text-sm text-luda-gris">
            No hay pacientes con ese nombre. Registra primero al niño en «Pacientes» y vuelve aquí.
          </p>
        )}
        {lista.map(({ p, nombre, ocupado, coincide }) => (
          <button
            key={p.id}
            type="button"
            disabled={ocupado || asignar.isPending}
            onClick={() => void elegir(p.id, nombre)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-luda-lila/15 px-3 py-2 text-left text-sm transition-colors hover:bg-luda-lila-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="min-w-0 truncate font-semibold text-luda-gris">{nombre}</span>
            {coincide && !ocupado && (
              <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                Mismo nombre
              </span>
            )}
            {ocupado && (
              <span className="shrink-0 text-xs font-semibold text-luda-gris-light">
                Ya tiene entrevista
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
      </div>
    </Modal>
  );
}
