"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import type { CampoPortada, DatosPortada } from "@/lib/print-portada";
import type { Tables, TablesInsert } from "@/types/database.types";

export type Portada = Tables<"portadas_informe">;

export type PortadaItem = Portada & {
  /** Nombre del paciente ligado, si la portada se creó desde un expediente. */
  paciente_nombre: string | null;
  camposExtra: CampoPortada[];
};

const KEY = ["portadas_informe"] as const;

/** Convierte la fila guardada en los datos que consume la impresión. */
export function portadaADatos(p: PortadaItem): DatosPortada {
  return {
    titulo: p.titulo,
    subtitulo: p.subtitulo,
    nombre_paciente: p.nombre_paciente,
    edad: p.edad,
    grado: p.grado,
    escuela: p.escuela,
    evaluadores: p.evaluadores,
    fecha_informe: p.fecha_informe,
    numero_expediente: p.numero_expediente,
    campos_extra: p.camposExtra,
  };
}

export function usePortadas() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<PortadaItem[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("portadas_informe")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const items = data ?? [];

      const ids = [
        ...new Set(items.map((i) => i.paciente_id).filter(Boolean)),
      ] as string[];
      const { data: pacientes } = ids.length
        ? await supabase
            .from("pacientes")
            .select("id, nombre, apellido_paterno")
            .in("id", ids)
        : { data: [] };
      const mapa = new Map((pacientes ?? []).map((p) => [p.id, p]));

      return items.map((i) => {
        const pac = i.paciente_id ? mapa.get(i.paciente_id) : undefined;
        return {
          ...i,
          paciente_nombre: pac
            ? `${pac.nombre} ${pac.apellido_paterno}`
            : null,
          camposExtra: Array.isArray(i.campos_extra)
            ? (i.campos_extra as unknown as CampoPortada[])
            : [],
        };
      });
    },
  });
}

/** Portadas de un paciente (para ofrecerlas al imprimir sus formatos). */
export function usePortadasDePaciente(pacienteId?: string) {
  const { data = [], ...resto } = usePortadas();
  return {
    ...resto,
    data: pacienteId ? data.filter((p) => p.paciente_id === pacienteId) : [],
  };
}

export type GuardarPortadaInput = TablesInsert<"portadas_informe"> & {
  id?: string;
};

export function useGuardarPortada() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fila }: GuardarPortadaInput): Promise<void> => {
      const supabase = createClient();
      if (id) {
        const { error } = await supabase
          .from("portadas_informe")
          .update(fila)
          .eq("id", id);
        if (error) throw error;
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("portadas_informe")
        .insert({ ...fila, created_by: user?.id ?? null });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useEliminarPortada() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("portadas_informe")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
