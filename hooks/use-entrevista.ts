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

// ── Entrevistas sin paciente (migración 051) ────────────────────

export const entrevistasLibresKeys = {
  lista: ["entrevistas", "sin-paciente"] as const,
  una: (id: string) => ["entrevistas", "libre", id] as const,
};

function aEntrevista(data: Tables<"entrevistas_iniciales">): EntrevistaInicial {
  return { ...data, datos: (data.datos ?? {}) as DatosEntrevista };
}

/** Entrevistas que todavía no se han asignado a ningún expediente. */
export function useEntrevistasSinPaciente() {
  return useQuery({
    queryKey: entrevistasLibresKeys.lista,
    queryFn: async (): Promise<EntrevistaInicial[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .select("*")
        .is("paciente_id", null)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(aEntrevista);
    },
  });
}

/** Una entrevista por su id (la use o no un paciente). */
export function useEntrevistaPorId(id: string) {
  return useQuery({
    queryKey: entrevistasLibresKeys.una(id),
    enabled: Boolean(id),
    queryFn: async (): Promise<EntrevistaInicial | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? aEntrevista(data) : null;
    },
  });
}

/** Abre una entrevista en blanco, sin paciente. Devuelve su id. */
export function useCrearEntrevistaLibre() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (datos: DatosEntrevista): Promise<string> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .insert({ datos: datos as unknown as Json })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: entrevistasLibresKeys.lista }),
  });
}

export interface GuardarEntrevistaLibreInput {
  id: string;
  datos: DatosEntrevista;
  estatus?: "borrador" | "completa";
  firma?: string | null;
}

/** Guarda los cambios de una entrevista que aún no tiene paciente. */
export function useGuardarEntrevistaLibre() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, datos, estatus, firma }: GuardarEntrevistaLibreInput) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("entrevistas_iniciales")
        .update({
          datos: datos as unknown as Json,
          ...(estatus ? { estatus } : {}),
          ...(firma !== undefined ? { firma_informante: firma } : {}),
        })
        .eq("id", id)
        .is("paciente_id", null);
      if (error) throw error;
    },
    onSuccess: (_d, { id }) => {
      void qc.invalidateQueries({ queryKey: entrevistasLibresKeys.una(id) });
      void qc.invalidateQueries({ queryKey: entrevistasLibresKeys.lista });
    },
  });
}

export class PacienteYaTieneEntrevista extends Error {
  constructor() {
    super("Este paciente ya tiene una entrevista inicial.");
  }
}

/** Liga una entrevista suelta al expediente de un paciente. */
export function useAsignarEntrevista() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, pacienteId }: { id: string; pacienteId: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("entrevistas_iniciales")
        .update({ paciente_id: pacienteId, asignada_at: new Date().toISOString() })
        .eq("id", id)
        .is("paciente_id", null)
        .select("id");
      // 23505: el paciente ya tiene su entrevista (índice único por paciente).
      if (error) {
        if (error.code === "23505") throw new PacienteYaTieneEntrevista();
        throw error;
      }
      if (!data || data.length === 0) {
        throw new Error("La entrevista ya fue asignada o no existe.");
      }
    },
    onSuccess: (_d, { id, pacienteId }) => {
      void qc.invalidateQueries({ queryKey: entrevistasLibresKeys.lista });
      void qc.invalidateQueries({ queryKey: entrevistasLibresKeys.una(id) });
      void qc.invalidateQueries({ queryKey: entrevistaKeys.paciente(pacienteId) });
    },
  });
}

/** Borra una entrevista suelta (solo si no está asignada). */
export function useEliminarEntrevistaLibre() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("entrevistas_iniciales")
        .delete()
        .eq("id", id)
        .is("paciente_id", null);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: entrevistasLibresKeys.lista }),
  });
}
