"use client";

import { useEffect, useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { useBaremosPlonR, useGuardarBaremos } from "@/hooks/use-pruebas";
import {
  AREAS_PLON_R,
  EDADES_PLON_R,
  aPuntuacion,
  type AreaBaremoId,
  type Baremo,
} from "@/lib/pruebas/plon-r";

const FILAS: { id: AreaBaremoId; nombre: string }[] = [
  ...AREAS_PLON_R.map((a) => ({ id: a.id, nombre: a.nombre })),
  { id: "total", nombre: "Puntuación total" },
];

type Celdas = { max: string; retraso: string; mejorar: string };
type Estado = Record<string, Celdas>;

const clave = (edad: number, area: AreaBaremoId) => `${edad}|${area}`;
const numTexto = (n: number | null) => (n === null ? "" : String(n));

export function BaremosPlonModal({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const { data: baremos } = useBaremosPlonR();
  const guardar = useGuardarBaremos();
  const [edad, setEdad] = useState<number>(EDADES_PLON_R[0]);
  const [celdas, setCeldas] = useState<Estado>({});

  // Al abrir se carga lo guardado.
  useEffect(() => {
    if (!abierto) return;
    const e: Estado = {};
    for (const b of baremos ?? []) {
      e[clave(b.edad, b.area)] = {
        max: numTexto(b.maxPuntos),
        retraso: numTexto(b.corteRetraso),
        mejorar: numTexto(b.corteMejorar),
      };
    }
    setCeldas(e);
  }, [abierto, baremos]);

  function cambiar(area: AreaBaremoId, campo: keyof Celdas, valor: string) {
    setCeldas((prev) => {
      const k = clave(edad, area);
      const base = prev[k] ?? { max: "", retraso: "", mejorar: "" };
      return { ...prev, [k]: { ...base, [campo]: valor } };
    });
  }

  async function guardarTodo() {
    const filas: Baremo[] = [];
    for (const e of EDADES_PLON_R) {
      for (const f of FILAS) {
        const c = celdas[clave(e, f.id)];
        if (!c) continue;
        const max = aPuntuacion(c.max);
        const retraso = aPuntuacion(c.retraso);
        const mejorar = aPuntuacion(c.mejorar);
        if (retraso !== null && mejorar !== null && retraso > mejorar) {
          toast.error(
            `A los ${e} años, en ${f.nombre}: «Retraso hasta» no puede ser mayor que «Necesita mejorar hasta».`,
          );
          return;
        }
        filas.push({
          edad: e,
          area: f.id,
          maxPuntos: max === null ? null : Math.round(max),
          corteRetraso: retraso === null ? null : Math.round(retraso),
          corteMejorar: mejorar === null ? null : Math.round(mejorar),
        });
      }
    }
    try {
      await guardar.mutateAsync(filas);
      toast.success("Baremos guardados");
      onCerrar();
    } catch {
      toast.error("No se pudieron guardar los baremos");
    }
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Baremos del PLON-R" className="max-w-2xl">
      <p className="mb-3 text-sm text-luda-gris-light">
        Captura los puntos de corte tal como vienen en el manual de la prueba. Con ellos el sistema
        saca el nivel de cada área. «Retraso hasta» y «Necesita mejorar hasta» son la puntuación
        más alta (incluida) que todavía cae en ese nivel; por encima es «Normal».
      </p>

      <div className="mb-3 max-w-[160px]">
        <label htmlFor="baremo-edad" className="mb-1 block text-xs font-semibold text-luda-gris">
          Edad
        </label>
        <Select id="baremo-edad" value={edad} onChange={(e) => setEdad(Number(e.target.value))}>
          {EDADES_PLON_R.map((e) => (
            <option key={e} value={e}>
              {e} años
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr] gap-2 text-xs font-semibold text-luda-gris-light sm:grid">
          <span>Área</span>
          <span>Puntos máximos</span>
          <span>Retraso hasta</span>
          <span>Necesita mejorar hasta</span>
        </div>
        {FILAS.map((f) => {
          const c = celdas[clave(edad, f.id)] ?? { max: "", retraso: "", mejorar: "" };
          return (
            <div
              key={f.id}
              className="grid grid-cols-1 items-center gap-2 rounded-xl border border-luda-lila/15 p-2 sm:grid-cols-[1.4fr_1fr_1fr_1fr] sm:border-0 sm:p-0"
            >
              <span className="text-sm font-semibold text-luda-gris">{f.nombre}</span>
              {(
                [
                  ["max", "Puntos máximos"],
                  ["retraso", "Retraso hasta"],
                  ["mejorar", "Necesita mejorar hasta"],
                ] as const
              ).map(([campo, etiqueta]) => (
                <Input
                  key={campo}
                  inputMode="numeric"
                  aria-label={`${f.nombre}, ${etiqueta}, ${edad} años`}
                  placeholder={etiqueta}
                  value={c[campo]}
                  onChange={(e) => cambiar(f.id, campo, e.target.value)}
                />
              ))}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button onClick={() => void guardarTodo()} disabled={guardar.isPending}>
          Guardar baremos
        </Button>
      </div>
    </Modal>
  );
}
