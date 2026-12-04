"use client";

import { usePsicologos } from "@/hooks/use-perfiles";

/** Casillas para compartir un paciente con otros terapeutas. */
export function SelectorCompartidos({
  valor,
  principalId,
  disabled,
  onChange,
}: {
  valor: string[];
  /** El terapeuta asignado no se ofrece: ya atiende al paciente. */
  principalId?: string | null;
  disabled?: boolean;
  onChange: (ids: string[]) => void;
}) {
  const { data: psicologos = [] } = usePsicologos();
  const opciones = psicologos.filter((p) => p.id !== principalId);

  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((p) => (
        <label
          key={p.id}
          className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-luda-lila/30 px-3 text-sm text-luda-gris"
        >
          <input
            type="checkbox"
            className="h-4 w-4 accent-luda-lila"
            checked={valor.includes(p.id)}
            disabled={disabled}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...valor, p.id]
                  : valor.filter((id) => id !== p.id),
              )
            }
          />
          {p.full_name}
        </label>
      ))}
    </div>
  );
}
