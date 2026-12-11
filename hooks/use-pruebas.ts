"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import {
  PLON_R,
  leerDatosPlonR,
  type AreaBaremoId,
  type Baremo,
  type DatosPlonR,
} from "@/lib/pruebas/plon-r";
import type { Json } from "@/types/database.types";

export interface PruebaAplicada {
  id: string;
  pacienteId: string;
  fechaAplicacion: string;
  aplicador: string;
  observaciones: string;
  datos: DatosPlonR;
}

export const pruebasKeys = {
  paciente: (id: string) => ["pruebas", id] as const,
  baremos: ["pruebas", "baremos", PLON_R] as const,
};

/** Aplicaciones del PLON-R de un paciente, la más reciente primero. */
export function usePruebasPaciente(pacienteId: string) {
  return useQuery({
    queryKey: pruebasKeys.paciente(pacienteId),
    enabled: Boolean(pacienteId),
    queryFn: async (): Promise<PruebaAplicada[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pruebas_aplicadas")
        .select("*")
        .eq("paciente_id", pacienteId)
        .eq("prueba", PLON_R)
        .order("fecha_aplicacion", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        pacienteId: r.paciente_id,
        fechaAplicacion: r.fecha_aplicacion,
        aplicador: r.aplicador ?? "",
        observaciones: r.observaciones ?? "",
        datos: leerDatosPlonR(r.datos, 3),
      }));
    },
  });
}

/** Puntos de corte del PLON-R cargados por el consultorio. */
export function useBaremosPlonR() {
  return useQuery({
    queryKey: pruebasKeys.baremos,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Baremo[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pruebas_baremos")
        .select("*")
        .eq("prueba", PLON_R);
      if (error) throw error;
      return (data ?? []).map((b) => ({
        edad: b.edad,
        area: b.area as AreaBaremoId,
        maxPuntos: b.max_puntos,
        corteRetraso: b.corte_retraso,
        corteMejorar: b.corte_mejorar,
      }));
    },
  });
}

export interface GuardarPruebaInput {
  /** Sin id se crea una aplicación nueva. */
  id?: string;
  pacienteId: string;
  fechaAplicacion: string;
  aplicador: string;
  observaciones: string;
  datos: DatosPlonR;
}

/** Crea o actualiza una aplicación. Devuelve su id. */
export function useGuardarPrueba() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (i: GuardarPruebaInput): Promise<string> => {
      const supabase = createClient();
      const fila = {
        paciente_id: i.pacienteId,
        prueba: PLON_R as "plon_r",
        fecha_aplicacion: i.fechaAplicacion,
        aplicador: i.aplicador.trim() || null,
        observaciones: i.observaciones.trim() || null,
        datos: i.datos as unknown as Json,
      };
      if (i.id) {
        const { error } = await supabase.from("pruebas_aplicadas").update(fila).eq("id", i.id);
        if (error) throw error;
        return i.id;
      }
      const { data, error } = await supabase
        .from("pruebas_aplicadas")
        .insert(fila)
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (_d, { pacienteId }) =>
      qc.invalidateQueries({ queryKey: pruebasKeys.paciente(pacienteId) }),
  });
}

export function useEliminarPrueba(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("pruebas_aplicadas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: pruebasKeys.paciente(pacienteId) }),
  });
}

/** Guarda los baremos capturados (reemplaza los de las filas enviadas). */
export function useGuardarBaremos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (baremos: Baremo[]) => {
      const supabase = createClient();
      const { error } = await supabase.from("pruebas_baremos").upsert(
        baremos.map((b) => ({
          prueba: PLON_R as "plon_r",
          edad: b.edad,
          area: b.area,
          max_puntos: b.maxPuntos,
          corte_retraso: b.corteRetraso,
          corte_mejorar: b.corteMejorar,
        })),
        { onConflict: "prueba,edad,area" },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: pruebasKeys.baremos }),
  });
}
