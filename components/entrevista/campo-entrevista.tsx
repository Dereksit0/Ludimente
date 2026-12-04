"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  SI_NO,
  conEdad,
  edadDesde,
  etiqueta,
  lista,
  texto,
  type Campo,
  type DatosEntrevista,
  type Sexo,
  type Valor,
} from "@/lib/entrevista/esquema";

// ─────────────────────────────────────────
// Un campo del formulario
// ─────────────────────────────────────────

function Chip({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors ${
        activo
          ? "border-luda-lila bg-luda-lila text-white"
          : "border-luda-lila/30 bg-white text-luda-gris hover:bg-luda-lila-light"
      }`}
    >
      {children}
    </button>
  );
}

export function CampoEntrevista({
  campo: c,
  datos,
  sexo,
  onChange,
}: {
  campo: Campo;
  datos: DatosEntrevista;
  sexo: Sexo;
  onChange: (id: string, valor: Valor) => void;
}) {
  const label = etiqueta(c.label, sexo);
  const idInput = `ent-${c.id}`;
  const completo = "sm:col-span-2";

  const Etiqueta = ({ htmlFor }: { htmlFor?: string }) => (
    <label htmlFor={htmlFor} className="text-xs font-semibold text-luda-gris-light">
      {label}
    </label>
  );

  switch (c.tipo) {
    case "seccion":
      return (
        <h5 className={`${completo} mt-2 border-b border-luda-lila/15 pb-1 text-sm font-bold text-luda-lila-dark`}>
          {label}
        </h5>
      );

    case "texto":
      return (
        <div className={`space-y-1 ${c.ancho === "completo" ? completo : ""}`}>
          <Etiqueta htmlFor={idInput} />
          <Input id={idInput} value={texto(datos, c.id)} onChange={(e) => onChange(c.id, e.target.value)} />
        </div>
      );

    case "fecha":
      return (
        <div className="space-y-1">
          <Etiqueta htmlFor={idInput} />
          <Input id={idInput} type="date" value={texto(datos, c.id)} onChange={(e) => onChange(c.id, e.target.value)} />
        </div>
      );

    case "edad":
      return (
        <div className="space-y-1">
          <Etiqueta />
          <p className="flex h-11 items-center rounded-xl bg-luda-fondo px-4 text-sm text-luda-gris">
            {edadDesde(texto(datos, c.deCampo)) || "Se calcula con la fecha de nacimiento"}
          </p>
        </div>
      );

    case "area":
      return (
        <div className={`space-y-1 ${completo}`}>
          <Etiqueta htmlFor={idInput} />
          <Textarea
            id={idInput}
            value={texto(datos, c.id)}
            onChange={(e) => onChange(c.id, e.target.value)}
            className="min-h-[70px]"
          />
        </div>
      );

    case "opcion":
    case "si_no": {
      const opciones = c.tipo === "si_no" ? SI_NO : c.opciones;
      const actual = texto(datos, c.id);
      return (
        <div className={`space-y-1.5 ${opciones.length > 3 ? completo : ""}`}>
          <Etiqueta />
          <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
            {opciones.map((o) => (
              <Chip key={o} activo={actual === o} onClick={() => onChange(c.id, actual === o ? "" : o)}>
                {o}
              </Chip>
            ))}
          </div>
        </div>
      );
    }

    case "multi": {
      const marcadas = lista(datos, c.id);
      const alternar = (o: string) =>
        onChange(c.id, marcadas.includes(o) ? marcadas.filter((x) => x !== o) : [...marcadas, o]);
      return (
        <div className={`space-y-1.5 ${completo}`}>
          <Etiqueta />
          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {c.opciones.map((o) => (
              <label key={o} className="flex cursor-pointer items-center gap-2 text-sm text-luda-gris">
                <input
                  type="checkbox"
                  checked={marcadas.includes(o)}
                  onChange={() => alternar(o)}
                  className="h-4 w-4 accent-luda-lila"
                />
                {o}
              </label>
            ))}
          </div>
          {c.otro && (
            <Input
              aria-label={`${label}: otro`}
              placeholder="Otro (escribe cuál)"
              value={texto(datos, `${c.id}_otro`)}
              onChange={(e) => onChange(`${c.id}_otro`, e.target.value)}
            />
          )}
        </div>
      );
    }

    case "con_edad": {
      const marcadas = conEdad(datos, c.id);
      const alternar = (o: string) => {
        const { [o]: quitada, ...resto } = marcadas;
        onChange(c.id, quitada === undefined ? { ...marcadas, [o]: "" } : resto);
      };
      return (
        <div className={`space-y-1.5 ${completo}`}>
          <Etiqueta />
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
            {c.opciones.map((o) => {
              const activa = marcadas[o] !== undefined;
              return (
                <div key={o} className="flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm text-luda-gris">
                    <input
                      type="checkbox"
                      checked={activa}
                      onChange={() => alternar(o)}
                      className="h-4 w-4 shrink-0 accent-luda-lila"
                    />
                    <span className="truncate">{o}</span>
                  </label>
                  {activa && (
                    <Input
                      aria-label={`Edad: ${o}`}
                      placeholder="Edad"
                      className="h-9 w-28"
                      value={marcadas[o]}
                      onChange={(e) => onChange(c.id, { ...marcadas, [o]: e.target.value })}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
  }
}
