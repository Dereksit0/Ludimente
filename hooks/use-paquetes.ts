"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import type { ModalidadPago } from "@/lib/paquetes";
import type { Tables } from "@/types/database.types";

export type Paquete = Tables<"paquetes">;
export type Abono = Tables<"abonos">;
export type PaquetePaciente = Tables<"paquetes_paciente"> & {
  abonado: number;
  saldo: number;
};

export const paquetesKeys = {
  catalogo: ["paquetes", "catalogo"] as const,
  paciente: (id: string) => ["paquetes", "paciente", id] as const,
  abonos: (paquetePacienteId: string) =>
    ["paquetes", "abonos", paquetePacienteId] as const,
};

// ── Catálogo ──
export function useCatalogoPaquetes(soloActivos = true) {
  return useQuery({
    queryKey: [...paquetesKeys.catalogo, soloActivos],
    queryFn: async (): Promise<Paquete[]> => {
      const supabase = createClient();
      let q = supabase.from("paquetes").select("*").order("nombre");
      if (soloActivos) q = q.eq("activo", true);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCrearPaquete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      nombre: string;
      num_sesiones: number;
      precio: number;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("paquetes").insert(input);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["paquetes"] }),
  });
}

export function useActualizarPaquete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      nombre,
      num_sesiones,
      precio,
    }: {
      id: string;
      nombre: string;
      num_sesiones: number;
      precio: number;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes")
        .update({ nombre, num_sesiones, precio })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["paquetes"] }),
  });
}

export function useEliminarPaquete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const supabase = createClient();
      // Baja lógica para no afectar asignaciones históricas.
      const { error } = await supabase
        .from("paquetes")
        .update({ activo: false })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["paquetes"] }),
  });
}

// ── Paquetes asignados a un paciente ──
export function usePaquetesPaciente(pacienteId: string) {
  return useQuery({
    queryKey: paquetesKeys.paciente(pacienteId),
    enabled: Boolean(pacienteId),
    queryFn: async (): Promise<PaquetePaciente[]> => {
      const supabase = createClient();
      // Genera los periodos mensuales que falten (renovación automática).
      await supabase.rpc("renovar_paquetes");
      const { data: asignados, error } = await supabase
        .from("paquetes_paciente")
        .select("*")
        .eq("paciente_id", pacienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const ids = (asignados ?? []).map((a) => a.id);
      const { data: abonos } = ids.length
        ? await supabase
            .from("abonos")
            .select("paquete_paciente_id, monto")
            .in("paquete_paciente_id", ids)
        : { data: [] as { paquete_paciente_id: string; monto: number }[] };

      const abonadoPor = new Map<string, number>();
      for (const ab of abonos ?? []) {
        abonadoPor.set(
          ab.paquete_paciente_id,
          (abonadoPor.get(ab.paquete_paciente_id) ?? 0) + Number(ab.monto),
        );
      }

      return (asignados ?? []).map((a) => {
        const abonado = abonadoPor.get(a.id) ?? 0;
        return {
          ...a,
          abonado,
          saldo: Number(a.precio_total) - abonado,
        };
      });
    },
  });
}

export function useAsignarPaquete(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      paquete,
      modalidad,
      fechaInicio,
      fechaFin,
      renovar,
    }: {
      paquete: Paquete;
      modalidad: ModalidadPago;
      /** Inicio del periodo ("yyyy-mm-dd"). */
      fechaInicio: string;
      /** Fin del periodo ("yyyy-mm-dd"). */
      fechaFin: string;
      /** Se renueva solo cada mes, con sus pagos y sesiones nuevas. */
      renovar: boolean;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("paquetes_paciente").insert({
        paciente_id: pacienteId,
        paquete_id: paquete.id,
        nombre: paquete.nombre,
        sesiones_totales: paquete.num_sesiones,
        precio_total: paquete.precio,
        modalidad,
        fecha: fechaInicio,
        fecha_inicio: fechaInicio,
        fecha_corte: fechaFin,
        renovacion_automatica: renovar,
      });
      if (error) throw error;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) }),
  });
}

/** Enciende o apaga la renovación mensual de un paquete. */
export function useAlternarRenovacion(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      renovar,
    }: {
      id: string;
      renovar: boolean;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes_paciente")
        .update({ renovacion_automatica: renovar })
        .eq("id", id);
      if (error) throw error;
      // Si se enciende y el periodo ya venció, se generan los que falten.
      if (renovar) await supabase.rpc("renovar_paquetes");
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
    },
  });
}

export function useUsarSesion(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pp: PaquetePaciente): Promise<void> => {
      if (pp.sesiones_usadas >= pp.sesiones_totales) {
        throw new Error("El paquete ya no tiene sesiones disponibles.");
      }
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes_paciente")
        .update({ sesiones_usadas: pp.sesiones_usadas + 1 })
        .eq("id", pp.id);
      if (error) throw error;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) }),
  });
}

export function useRegistrarAbono(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      paquete_paciente_id: string;
      monto: number;
      metodo_pago: string;
    }): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("abonos").insert(input);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
    },
  });
}

/**
 * Edita un paquete ya asignado: sirve para agregar sesiones, corregir el
 * precio, ajustar las sesiones usadas o cambiar la fecha y las notas.
 * Queda registrado en auditoría.
 */
export function useActualizarPaquetePaciente(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...cambios
    }: {
      id: string;
      nombre: string;
      sesiones_totales: number;
      sesiones_usadas: number;
      precio_total: number;
      modalidad: ModalidadPago;
      fecha_inicio: string;
      fecha_corte: string;
      notas: string | null;
    }): Promise<void> => {
      if (cambios.sesiones_usadas > cambios.sesiones_totales) {
        throw new Error(
          "Las sesiones usadas no pueden ser más que el total del paquete.",
        );
      }
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes_paciente")
        .update({ ...cambios, fecha: cambios.fecha_inicio })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
    },
  });
}

/** Elimina un paquete asignado. Los abonos ligados se borran en cascada. */
export function useEliminarPaquetePaciente(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes_paciente")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
    },
  });
}

/** Devuelve una sesión al paquete (para deshacer un descuento por error). */
export function useDevolverSesion(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pp: PaquetePaciente): Promise<void> => {
      if (pp.sesiones_usadas <= 0) {
        throw new Error("Este paquete no tiene sesiones usadas que devolver.");
      }
      const supabase = createClient();
      const { error } = await supabase
        .from("paquetes_paciente")
        .update({ sesiones_usadas: pp.sesiones_usadas - 1 })
        .eq("id", pp.id);
      if (error) throw error;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) }),
  });
}

/** Abonos registrados de un paquete asignado, del más reciente al más viejo. */
export function useAbonosPaquete(paquetePacienteId: string | null) {
  return useQuery({
    queryKey: paquetesKeys.abonos(paquetePacienteId ?? ""),
    enabled: Boolean(paquetePacienteId),
    queryFn: async (): Promise<Abono[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("abonos")
        .select("*")
        .eq("paquete_paciente_id", paquetePacienteId!)
        .order("fecha", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Borra un abono mal capturado; el saldo del paquete se recalcula solo. */
export function useEliminarAbono(pacienteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (abono: Abono): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase.from("abonos").delete().eq("id", abono.id);
      if (error) throw error;
    },
    onSuccess: (_data, abono) => {
      void qc.invalidateQueries({ queryKey: paquetesKeys.paciente(pacienteId) });
      void qc.invalidateQueries({
        queryKey: paquetesKeys.abonos(abono.paquete_paciente_id),
      });
      void qc.invalidateQueries({ queryKey: ["cobranza"] });
    },
  });
}
