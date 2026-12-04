"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import type { PagoInput } from "@/lib/validations/pago.schema";
import type { MetodoPago, Tables } from "@/types/database.types";

export type Pago = Tables<"pagos">;

export const pagosKeys = {
  all: ["pagos"] as const,
  paciente: (id: string) => [...pagosKeys.all, "paciente", id] as const,
};

/** Normaliza el input del formulario a columnas de la tabla. */
function aFila(input: PagoInput) {
  return {
    concepto: input.concepto,
    paquete_paciente_id: input.paquete_paciente_id || null,
    monto: input.monto,
    descuento: input.descuento ?? 0,
    metodo_pago: input.metodo_pago,
    estatus: input.estatus,
    fecha_pago:
      input.estatus === "pagado"
        ? input.fecha_pago
          ? new Date(input.fecha_pago).toISOString()
          : new Date().toISOString()
        : null,
    referencia: input.referencia || null,
    notas: input.notas || null,
  };
}

export function usePagosPaciente(pacienteId: string) {
  return useQuery({
    queryKey: pagosKeys.paciente(pacienteId),
    enabled: Boolean(pacienteId),
    queryFn: async (): Promise<Pago[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pagos")
        .select("*")
        .eq("paciente_id", pacienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCrearPago(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: PagoInput): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("pagos")
        .insert({ ...aFila(input), paciente_id: pacienteId });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pagosKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
      void qc.invalidateQueries({ queryKey: ["reportes"] });
      void qc.invalidateQueries({ queryKey: ["paquetes"] });
    },
  });
}

export function useActualizarPago(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: PagoInput;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("pagos")
        .update(aFila(input))
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pagosKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
      void qc.invalidateQueries({ queryKey: ["reportes"] });
      void qc.invalidateQueries({ queryKey: ["paquetes"] });
    },
  });
}

export function useEliminarPago(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("pagos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pagosKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
      void qc.invalidateQueries({ queryKey: ["reportes"] });
      void qc.invalidateQueries({ queryKey: ["paquetes"] });
    },
  });
}

/**
 * Marca un cobro pendiente como pagado, guardando cómo y cuándo pagó la
 * familia. Es el camino corto para el caso más común, sin abrir el
 * formulario completo del pago.
 */
export function useMarcarPagoPagado(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      metodo_pago,
      fecha_pago,
    }: {
      id: string;
      metodo_pago: MetodoPago;
      fecha_pago: string;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("pagos")
        .update({
          estatus: "pagado",
          metodo_pago,
          fecha_pago: new Date(fecha_pago).toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: pagosKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
      void qc.invalidateQueries({ queryKey: ["reportes"] });
      void qc.invalidateQueries({ queryKey: ["paquetes"] });
    },
  });
}
