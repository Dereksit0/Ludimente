"use client";

import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { Campo } from "@/components/pacientes/form-nuevo-paciente/campo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RedactarBoton } from "@/components/ui/redactar-boton";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFormDraft } from "@/hooks/use-form-draft";
import { usePacientes } from "@/hooks/use-pacientes";
import { usePsicologos } from "@/hooks/use-perfiles";
import {
  DURACION_OPCIONES,
  MODALIDAD_OPCIONES,
  TIPO_CITA_OPCIONES,
} from "@/lib/catalogos";
import { citaSchema, type CitaInput } from "@/lib/validations/cita.schema";

interface CitaFormProps {
  inicial?: Partial<CitaInput>;
  citaId?: string;
  pacienteFijo?: string; // si se abre desde un expediente
  guardando: boolean;
  onGuardar: (valores: CitaInput) => void;
}

export function CitaForm({
  inicial,
  citaId,
  pacienteFijo,
  guardando,
  onGuardar,
}: CitaFormProps) {
  const { data: todosPacientes = [] } = usePacientes();
  const { data: psicologos = [] } = usePsicologos();
  // Oculta pacientes de alta/inactivos al agendar (siguen visibles si ya
  // estaban seleccionados, p. ej. al editar una cita antigua).
  const seleccionadoActual = pacienteFijo ?? inicial?.paciente_id;
  const pacientes = todosPacientes.filter(
    (p) =>
      p.id === seleccionadoActual ||
      (p.estatus !== "alta" && p.estatus !== "inactivo"),
  );

  // Modo "sin paciente registrado": para entrevistas u otras citas de
  // alguien que todavía no tiene expediente. Solo aplica cuando el
  // formulario no viene fijo a un paciente (abierto desde su expediente).
  const [sinPaciente, setSinPaciente] = useState(
    !pacienteFijo && !inicial?.paciente_id && Boolean(inicial?.contacto_nombre),
  );

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CitaInput>({
    resolver: zodResolver(citaSchema),
    defaultValues: {
      paciente_id: pacienteFijo ?? inicial?.paciente_id ?? "",
      contacto_nombre: inicial?.contacto_nombre ?? "",
      contacto_telefono: inicial?.contacto_telefono ?? "",
      psicologo_id: inicial?.psicologo_id ?? "",
      fecha: inicial?.fecha ?? "",
      hora: inicial?.hora ?? "09:00",
      duracion_min: inicial?.duracion_min ?? 50,
      tipo: inicial?.tipo ?? "sesion_intervencion",
      modalidad: inicial?.modalidad ?? "presencial",
      notas_previas: inicial?.notas_previas ?? "",
    },
  });

  function alternarSinPaciente(activo: boolean) {
    setSinPaciente(activo);
    if (activo) {
      setValue("paciente_id", "", { shouldValidate: true });
    } else {
      setValue("contacto_nombre", "", { shouldValidate: true });
      setValue("contacto_telefono", "", { shouldValidate: true });
    }
  }

  const { limpiar } = useFormDraft({
    clave: `draft:cita:${pacienteFijo ?? inicial?.paciente_id ?? "sin-paciente"}:${citaId ?? "nueva"}`,
    activo: true,
    watch,
    reset,
  });

  function submit(v: CitaInput) {
    limpiar();
    onGuardar(v);
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      {!pacienteFijo && (
        <div className="flex items-center gap-1 rounded-xl bg-luda-fondo p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => alternarSinPaciente(false)}
            className={`flex-1 rounded-lg px-2 py-1.5 transition-colors ${
              !sinPaciente ? "bg-white text-luda-lila-dark shadow-sm" : "text-luda-gris-light"
            }`}
          >
            Paciente registrado
          </button>
          <button
            type="button"
            onClick={() => alternarSinPaciente(true)}
            className={`flex-1 rounded-lg px-2 py-1.5 transition-colors ${
              sinPaciente ? "bg-white text-luda-lila-dark shadow-sm" : "text-luda-gris-light"
            }`}
          >
            Sin registrar (entrevista)
          </button>
        </div>
      )}

      {!pacienteFijo && !sinPaciente && (
        <Campo label="Paciente" requerido error={errors.paciente_id?.message}>
          <Select {...register("paciente_id")}>
            <option value="">Selecciona…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} {p.apellido_paterno} · {p.numero_expediente}
              </option>
            ))}
          </Select>
        </Campo>
      )}
      {!pacienteFijo && sinPaciente && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            label="Nombre de la persona"
            requerido
            error={errors.contacto_nombre?.message}
          >
            <Input
              {...register("contacto_nombre")}
              placeholder="Nombre completo (aún sin expediente)"
            />
          </Campo>
          <Campo
            label="Teléfono de contacto"
            error={errors.contacto_telefono?.message}
          >
            <Input
              type="tel"
              {...register("contacto_telefono")}
              placeholder="222 123 4567"
            />
          </Campo>
        </div>
      )}
      {pacienteFijo && (
        <input type="hidden" {...register("paciente_id")} value={pacienteFijo} />
      )}

      <Campo label="Terapeuta" requerido error={errors.psicologo_id?.message}>
        <Select {...register("psicologo_id")}>
          <option value="">Selecciona…</option>
          {psicologos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </Select>
      </Campo>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Campo label="Fecha" requerido error={errors.fecha?.message}>
          <Input type="date" {...register("fecha")} />
        </Campo>
        <Campo label="Hora" requerido error={errors.hora?.message}>
          <Input type="time" {...register("hora")} />
        </Campo>
        <Campo label="Duración" error={errors.duracion_min?.message}>
          <Select {...register("duracion_min")}>
            {DURACION_OPCIONES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Tipo de cita" requerido error={errors.tipo?.message}>
          <Select {...register("tipo")}>
            {TIPO_CITA_OPCIONES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Campo>
        <Campo label="Modalidad" error={errors.modalidad?.message}>
          <Select {...register("modalidad")}>
            {MODALIDAD_OPCIONES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </Campo>
      </div>

      <Campo label="Notas previas">
        <Textarea
          {...register("notas_previas")}
          placeholder="Indicaciones, material a preparar…"
        />
        <RedactarBoton
          valor={watch("notas_previas") ?? ""}
          contexto="Notas previas de una cita clínica"
          onRedactado={(t) => setValue("notas_previas", t, { shouldDirty: true })}
        />
      </Campo>

      <Button type="submit" className="w-full" disabled={guardando}>
        {guardando ? (
          <>
            <Loader2 className="animate-spin" /> Guardando…
          </>
        ) : (
          "Guardar cita"
        )}
      </Button>
    </form>
  );
}
