/** Terapeutas que atienden a un paciente: el asignado y con quienes se comparte. */
export function terapeutasDe(p: {
  psicologo_asignado_id: string | null;
  terapeutas_compartidos?: string[] | null;
}): string[] {
  return [
    ...new Set(
      [p.psicologo_asignado_id, ...(p.terapeutas_compartidos ?? [])].filter(
        (id): id is string => Boolean(id),
      ),
    ),
  ];
}

/** "Susy", "Susy y Are" o "Susy, Are y Ana". */
export function unirNombres(nombres: string[]): string {
  if (nombres.length < 2) return nombres[0] ?? "";
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}
