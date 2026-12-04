"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DatosEntrevista } from "@/lib/entrevista/esquema";
import { createClient } from "@/lib/supabase/client";
import type { Json, Tables } from "@/types/database.types";

export type EntrevistaInicial = Omit<Tables<"entrevistas_iniciales">, "datos"> & {
  datos: DatosEntrevista;
};

export const entrevistaKeys = {
  paciente: (id: string) => ["entrevista", id] as const,
};

/** Entrevista inicial del paciente, o null si aún no se ha empezado. */
export function useEntrevista(pacienteId: string) {
  return useQuery({
    queryKey: entrevistaKeys.paciente(pacienteId),
    enabled: Boolean(pacienteId),
    queryFn: async (): Promise<EntrevistaInicial | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .select("*")
        .eq("paciente_id", pacienteId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return { ...data, datos: (data.datos ?? {}) as DatosEntrevista };
    },
  });
}

export interface GuardarEntrevistaInput {
  pacienteId: string;
  datos: DatosEntrevista;
  estatus?: "borrador" | "completa";
  /** null borra la firma; undefined la deja como está. */
  firma?: string | null;
}

/** Crea o actualiza la entrevista del paciente (una por paciente). */
export function useGuardarEntrevista() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pacienteId,
      datos,
      estatus,
      firma,
    }: GuardarEntrevistaInput): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("entrevistas_iniciales").upsert(
        {
          paciente_id: pacienteId,
          datos: datos as unknown as Json,
          ...(estatus ? { estatus } : {}),
          ...(firma !== undefined ? { firma_informante: firma } : {}),
        },
        { onConflict: "paciente_id" },
      );
      if (error) throw error;
    },
    onSuccess: (_d, { pacienteId }) =>
      qc.invalidateQueries({ queryKey: entrevistaKeys.paciente(pacienteId) }),
  });
}
