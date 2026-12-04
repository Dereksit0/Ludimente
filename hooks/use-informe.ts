"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { SeccionInforme } from "@/lib/informe/plantilla";
import { createClient } from "@/lib/supabase/client";
import type { Json, Tables } from "@/types/database.types";

export type InformePsicopedagogico = Omit<
  Tables<"informes_psicopedagogicos">,
  "secciones"
> & { secciones: SeccionInforme[] };

export const informeKeys = {
  paciente: (id: string) => ["informe", id] as const,
};

/** Informe psicopedagógico del paciente, o null si aún no se genera. */
export function useInforme(pacienteId: string) {
  return useQuery({
    queryKey: informeKeys.paciente(pacienteId),
    enabled: Boolean(pacienteId),
    queryFn: async (): Promise<InformePsicopedagogico | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("informes_psicopedagogicos")
        .select("*")
        .eq("paciente_id", pacienteId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return { ...data, secciones: (data.secciones ?? []) as unknown as SeccionInforme[] };
    },
  });
}

export interface GuardarInformeInput {
  pacienteId: string;
  secciones: SeccionInforme[];
  evaluadoras: string[];
  estatus?: "borrador" | "final";
  /** Compartir con la familia en el portal (solo con el informe final). */
  compartido?: boolean;
}

/** Crea o actualiza el informe del paciente (uno por paciente). */
export function useGuardarInforme() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pacienteId,
      secciones,
      evaluadoras,
      estatus,
      compartido,
    }: GuardarInformeInput): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("informes_psicopedagogicos").upsert(
        {
          paciente_id: pacienteId,
          secciones: secciones as unknown as Json,
          evaluadoras,
          ...(estatus ? { estatus } : {}),
          ...(compartido !== undefined ? { compartido_portal: compartido } : {}),
        },
        { onConflict: "paciente_id" },
      );
      if (error) throw error;
    },
    onSuccess: (_d, { pacienteId }) =>
      qc.invalidateQueries({ queryKey: informeKeys.paciente(pacienteId) }),
  });
}
