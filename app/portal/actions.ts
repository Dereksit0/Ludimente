"use server";

import { redirect } from "next/navigation";

import { idsDeFamilia, sanearDatos, type DatosEntrevista } from "@/lib/entrevista/esquema";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";
import {
  cerrarSesionPortal,
  crearSesionPortal,
  leerSesionPortal,
} from "@/lib/portal/session";

export type PortalLoginState = { error: string | null };

export async function portalLoginAction(
  _prev: PortalLoginState,
  formData: FormData,
): Promise<PortalLoginState> {
  const codigo = String(formData.get("codigo") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();
  const recordar = formData.get("recordar") === "on";

  if (!codigo || !pin) {
    return { error: "Escribe tu código y tu PIN." };
  }

  const db = createAdminClient();
  const { data, error } = await db.rpc("portal_login", {
    p_codigo: codigo,
    p_pin: pin,
  });

  if (error) {
    if (error.message?.includes("portal_bloqueado")) {
      return {
        error:
          "Demasiados intentos incorrectos. Por seguridad, este acceso quedó bloqueado unos minutos. Vuelve a intentarlo más tarde.",
      };
    }
    return { error: "No pudimos validar el acceso. Inténtalo de nuevo." };
  }

  const sesion = Array.isArray(data) ? data[0] : null;
  if (!sesion) {
    return { error: "Código o PIN incorrectos." };
  }

  crearSesionPortal(
    {
      aid: sesion.acceso_id,
      pid: sesion.pac_id,
      pac: sesion.pac_nombre,
      tut: sesion.tut_nombre,
    },
    recordar,
  );

  redirect("/portal/inicio");
}

export async function portalLogoutAction() {
  cerrarSesionPortal();
  redirect("/portal");
}

const FIRMA_PNG = "data:image/png;base64,";
const FIRMA_MAX_CARACTERES = 300_000;
/** Respuestas mínimas para poder enviar la entrevista a Ludimente. */
const MIN_RESPUESTAS_PARA_ENVIAR = 5;

/**
 * La familia guarda o envía la entrevista inicial desde el portal.
 *
 * Todo lo que llega se valida contra el esquema (ids y opciones conocidos,
 * textos acotados) y solo se toca la entrevista del paciente de la sesión.
 * "Enviar" la deja `por_revisar` para que la terapeuta la revise; una
 * entrevista ya `completa` no se puede modificar desde aquí.
 */
export async function guardarEntrevistaPortal(input: {
  datos: unknown;
  enviar: boolean;
  firma?: string | null;
}): Promise<{ ok?: boolean; error?: string }> {
  const sesion = leerSesionPortal();
  if (!sesion) return { error: "Sesión expirada." };

  const firma = input.firma ?? null;
  if (firma && (!firma.startsWith(FIRMA_PNG) || firma.length > FIRMA_MAX_CARACTERES)) {
    return { error: "La firma no es válida. Vuelve a firmar." };
  }

  const db = createAdminClient();
  const { data: actual } = await db
    .from("entrevistas_iniciales")
    .select("datos, estatus, firma_informante")
    .eq("paciente_id", sesion.pid)
    .maybeSingle();

  if (actual?.estatus === "completa") {
    return { error: "Esta entrevista ya fue revisada por Ludimente y no se puede modificar." };
  }

  const nuevos = sanearDatos(input.datos);
  // Lo que ya había del equipo (por ejemplo, "Aplicada por") se conserva; las
  // respuestas de la familia se reemplazan completas, incluso si borró alguna.
  const base: DatosEntrevista = { ...((actual?.datos ?? {}) as DatosEntrevista) };
  for (const id of idsDeFamilia()) delete base[id];
  const datos = { ...base, ...nuevos };
  const firmaFinal = firma ?? actual?.firma_informante ?? null;

  if (input.enviar) {
    if (Object.keys(nuevos).length < MIN_RESPUESTAS_PARA_ENVIAR) {
      return { error: "Responde un poco más de la entrevista antes de enviarla." };
    }
    if (!firmaFinal) return { error: "Falta la firma de quien responde." };
  }

  const { error } = await db.from("entrevistas_iniciales").upsert(
    {
      paciente_id: sesion.pid,
      datos: datos as unknown as Json,
      estatus: input.enviar ? "por_revisar" : (actual?.estatus ?? "borrador"),
      firma_informante: firmaFinal,
    },
    { onConflict: "paciente_id" },
  );
  if (error) return { error: "No se pudo guardar la entrevista. Inténtalo de nuevo." };

  if (input.enviar) {
    const titulo = "Entrevista enviada por la familia";
    const mensaje = `${sesion.tut} envió la entrevista inicial de ${sesion.pac}. Está lista para revisar.`;
    await db.from("notificaciones").insert(
      ["admin", "recepcionista"].map((rol) => ({
        rol,
        titulo,
        mensaje,
        tipo: "solicitud",
        enlace: `/pacientes/${sesion.pid}`,
      })),
    );
  }
  return { ok: true };
}

async function avisarStaff(titulo: string, mensaje: string) {
  const db = createAdminClient();
  await db.from("notificaciones").insert([
    { rol: "admin", titulo, mensaje, tipo: "solicitud", enlace: "/agenda" },
    { rol: "recepcionista", titulo, mensaje, tipo: "solicitud", enlace: "/agenda" },
  ]);
}

/** El padre confirma una cita programada de su hijo/a. */
export async function confirmarCitaPortal(
  citaId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const sesion = leerSesionPortal();
  if (!sesion) return { error: "Sesión expirada." };

  const db = createAdminClient();
  const { data: cita } = await db
    .from("citas")
    .select("id, paciente_id, estatus")
    .eq("id", citaId)
    .maybeSingle();
  if (!cita || cita.paciente_id !== sesion.pid) {
    return { error: "Cita no encontrada." };
  }
  await db.from("citas").update({ estatus: "confirmada" }).eq("id", citaId);
  await avisarStaff(
    "Cita confirmada por el tutor",
    `${sesion.tut} confirmó la cita de ${sesion.pac}.`,
  );
  return { ok: true };
}

/** El padre solicita una nueva cita (se atiende en el sistema, sin WhatsApp). */
export async function solicitarCitaPortal(input: {
  fechaPreferida?: string;
  nota?: string;
}): Promise<{ ok?: boolean; error?: string }> {
  const sesion = leerSesionPortal();
  if (!sesion) return { error: "Sesión expirada." };

  const db = createAdminClient();
  const { data: acceso } = await db
    .from("portal_accesos")
    .select("tutor_id")
    .eq("id", sesion.aid)
    .maybeSingle();

  const { error } = await db.from("solicitudes_cita").insert({
    paciente_id: sesion.pid,
    tutor_id: acceso?.tutor_id ?? null,
    fecha_preferida: input.fechaPreferida || null,
    nota: input.nota || null,
  });
  if (error) return { error: "No se pudo enviar la solicitud." };

  await avisarStaff(
    "Nueva solicitud de cita",
    `${sesion.tut} solicitó una cita para ${sesion.pac}${
      input.fechaPreferida ? ` (preferencia: ${input.fechaPreferida})` : ""
    }.`,
  );
  return { ok: true };
}
