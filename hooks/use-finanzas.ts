"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { hoyISO } from "@/lib/fechas";
import { totalesPaquetes, type PaqueteConAbonado } from "@/lib/paquetes-dinero";
import { createClient } from "@/lib/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/types/database.types";

export type Gasto = Tables<"gastos">;

export const gastosKeys = {
  all: ["gastos"] as const,
  lista: () => [...gastosKeys.all, "lista"] as const,
};

export function useGastos() {
  return useQuery({
    queryKey: gastosKeys.lista(),
    queryFn: async (): Promise<Gasto[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gastos")
        .select("*")
        .order("fecha", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Dinero de los paquetes: cada abono es un ingreso y lo que falta de cada
 * paquete es dinero por cobrar. La llave empieza con "cobranza" para que se
 * refresque sola cuando se registra o borra un abono.
 */
export interface DineroPaquetes {
  paquetes: PaqueteConAbonado[];
  abonos: { fecha: string; monto: number }[];
}

export function usePaquetesDinero() {
  return useQuery({
    queryKey: ["cobranza", "paquetes-dinero"],
    queryFn: async (): Promise<DineroPaquetes> => {
      const supabase = createClient();
      await supabase.rpc("renovar_paquetes");
      const [{ data: paquetes, error: e1 }, { data: abonos, error: e2 }] =
        await Promise.all([
          supabase
            .from("paquetes_paciente")
            .select("id, precio_total, modalidad, fecha, fecha_inicio, fecha_corte, created_at"),
          supabase.from("abonos").select("paquete_paciente_id, monto, fecha, pago_id"),
        ]);
      if (e1) throw e1;
      if (e2) throw e2;

      const abonadoPor = new Map<string, number>();
      for (const a of abonos ?? []) {
        abonadoPor.set(
          a.paquete_paciente_id,
          (abonadoPor.get(a.paquete_paciente_id) ?? 0) + Number(a.monto),
        );
      }
      return {
        paquetes: (paquetes ?? []).map((p) => ({
          precio_total: Number(p.precio_total),
          modalidad: p.modalidad,
          fecha: p.fecha,
          fecha_inicio: p.fecha_inicio,
          fecha_corte: p.fecha_corte,
          created_at: p.created_at,
          abonado: abonadoPor.get(p.id) ?? 0,
        })),
        // Los abonos que vienen de un cobro ya cuentan como ingreso en `pagos`.
        abonos: (abonos ?? [])
          .filter((a) => !a.pago_id)
          .map((a) => ({ fecha: a.fecha, monto: Number(a.monto) })),
      };
    },
  });
}

/** Ingresos cobrados (pagos pagados + abonos de paquetes) para cruzar contra egresos. */
export type IngresoMes = { mes: string; total: number };

export function useIngresosCobrados() {
  return useQuery({
    queryKey: ["cobranza", "ingresos"],
    queryFn: async (): Promise<{ fecha: string; monto: number }[]> => {
      const supabase = createClient();
      const [{ data: pagos, error: e1 }, { data: abonos, error: e2 }] =
        await Promise.all([
          supabase
            .from("pagos")
            .select("monto_final, monto, fecha_pago, estatus")
            .eq("estatus", "pagado"),
          supabase.from("abonos").select("monto, fecha").is("pago_id", null),
        ]);
      if (e1) throw e1;
      if (e2) throw e2;
      return [
        ...(pagos ?? [])
          .filter((p) => p.fecha_pago)
          .map((p) => ({
            fecha: p.fecha_pago as string,
            monto: Number(p.monto_final ?? p.monto ?? 0),
          })),
        ...(abonos ?? []).map((a) => ({ fecha: a.fecha, monto: Number(a.monto) })),
      ];
    },
  });
}

/** Total por cobrar: pagos pendientes + saldo de los paquetes. */
export function usePorCobrar() {
  const { data: dinero } = usePaquetesDinero();
  return useQuery({
    queryKey: ["cobranza", "por-cobrar", dinero?.paquetes.length ?? 0, dinero?.abonos.length ?? 0],
    enabled: Boolean(dinero),
    queryFn: async (): Promise<number> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pagos")
        .select("monto_final, monto")
        .eq("estatus", "pendiente")
        // Los ligados a un paquete ya están en el saldo del paquete.
        .is("paquete_paciente_id", null);
      if (error) throw error;
      const pendientes = (data ?? []).reduce(
        (s, p) => s + Number(p.monto_final ?? p.monto ?? 0),
        0,
      );
      return pendientes + totalesPaquetes(dinero!.paquetes, hoyISO()).porCobrar;
    },
  });
}

export function useCrearGasto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TablesInsert<"gastos">): Promise<void> => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("gastos")
        .insert({ ...input, created_by: user?.id ?? null });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: gastosKeys.lista() }),
  });
}

export function useActualizarGasto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      cambios,
    }: {
      id: string;
      cambios: TablesUpdate<"gastos">;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("gastos").update(cambios).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: gastosKeys.lista() }),
  });
}

export function useEliminarGasto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("gastos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: gastosKeys.lista() }),
  });
}
