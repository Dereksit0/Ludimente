"use server";

import { terapeutasDe } from "@/lib/terapeutas";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { DOMINIO_ACCESO, normalizarUsuario } from "@/lib/auth/usuario";
import type { Rol } from "@/types/database.types";

const ROLES_VALIDOS: Rol[] = ["admin", "psicologo", "recepcionista"];

async function requiereAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    throw new Error("No autorizado");
  }
  return user;
}

/**
 * Las mutaciones de usuarios corren con `service_role`, así que dentro de
 * `fn_audit()` `auth.uid()` es null y el registro quedaría atribuido a
 * "Sistema". Aquí lo dejamos explícito con el admin que ejecutó la acción.
 */
async function registrarAuditoria(
  actorId: string,
  registroId: string,
  antes: unknown,
  despues: unknown,
  accion: "INSERT" | "UPDATE" | "DELETE" = "UPDATE",
) {
  const db = createAdminClient();
  await db.from("audit_log").insert({
    tabla: "profiles",
    registro_id: registroId,
    accion,
    usuario_id: actorId,
    datos_antes: antes as never,
    datos_despues: despues as never,
  });
}

export interface UsuarioEquipo {
  id: string;
  usuario: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Rol;
  especialidad: string | null;
  cedula_prof: string | null;
  color_agenda: string;
  cupo_maximo: number;
  activo: boolean;
  created_at: string | null;
  ultimo_acceso: string | null;
  pacientes_asignados: number;
}

/** Datos editables de un miembro del equipo desde el panel de administración. */
export interface CambiosUsuario {
  full_name: string;
  usuario: string;
  role: Rol;
  email: string | null;
  phone: string | null;
  especialidad: string | null;
  cedula_prof: string | null;
  color_agenda: string;
  cupo_maximo: number;
}

type Resultado = { ok?: boolean; error?: string };

const USUARIO_RE = /^[a-z0-9._-]{3,32}$/;

/** Reglas mínimas de contraseña compartidas por alta y reinicio. */
function validarPassword(password: string): string | null {
  if (password.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return "La contraseña debe combinar letras y números.";
  }
  return null;
}

function limpiar(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  return s === "" ? null : s;
}

export async function listarUsuarios(): Promise<UsuarioEquipo[]> {
  await requiereAdmin();
  const db = createAdminClient();

  const [{ data: perfiles }, { data: pacientes }, { data: auth }] =
    await Promise.all([
      db
        .from("profiles")
        .select(
          "id, usuario, full_name, email, phone, role, especialidad, cedula_prof, color_agenda, cupo_maximo, activo, created_at",
        )
        .order("full_name"),
      db.from("pacientes").select("psicologo_asignado_id, terapeutas_compartidos, estatus"),
      db.auth.admin.listUsers({ page: 1, perPage: 200 }),
    ]);

  const accesos = new Map(
    (auth?.users ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]),
  );

  const inactivos = new Set(["alta", "inactivo"]);
  const asignados = new Map<string, number>();
  for (const p of pacientes ?? []) {
    if (inactivos.has(p.estatus)) continue;
    for (const id of terapeutasDe(p)) {
      asignados.set(id, (asignados.get(id) ?? 0) + 1);
    }
  }

  return (perfiles ?? []).map((p) => ({
    id: p.id,
    usuario: p.usuario,
    full_name: p.full_name,
    email: p.email,
    phone: p.phone,
    role: p.role as Rol,
    especialidad: p.especialidad,
    cedula_prof: p.cedula_prof,
    color_agenda: p.color_agenda ?? "#C9A8E0",
    cupo_maximo: p.cupo_maximo ?? 20,
    activo: p.activo ?? true,
    created_at: p.created_at,
    ultimo_acceso: accesos.get(p.id) ?? null,
    pacientes_asignados: asignados.get(p.id) ?? 0,
  }));
}

export async function crearUsuario(input: {
  usuario: string;
  full_name: string;
  role: Rol;
  password: string;
  email?: string;
  phone?: string;
  especialidad?: string;
  cedula_prof?: string;
  cupo_maximo?: number;
  color_agenda?: string;
}): Promise<Resultado> {
  const actor = await requiereAdmin();
  const usuario = normalizarUsuario(input.usuario);
  const fullName = input.full_name.trim();

  if (!USUARIO_RE.test(usuario)) {
    return { error: "Usuario inválido (3–32 caracteres: letras, números, . _ -)." };
  }
  if (fullName.length < 3) {
    return { error: "Escribe el nombre completo." };
  }
  if (!ROLES_VALIDOS.includes(input.role)) {
    return { error: "Rol inválido." };
  }
  const errorPass = validarPassword(input.password);
  if (errorPass) return { error: errorPass };

  const db = createAdminClient();
  const { data: existente } = await db
    .from("profiles")
    .select("id")
    .eq("usuario", usuario)
    .maybeSingle();
  if (existente) {
    return { error: `El ID de acceso "${usuario}" ya está en uso.` };
  }

  const { data, error } = await db.auth.admin.createUser({
    email: `${usuario}@${DOMINIO_ACCESO}`,
    password: input.password,
    email_confirm: true,
    app_metadata: { role: input.role, activo: true },
    user_metadata: {
      usuario,
      full_name: fullName,
      role: input.role,
    },
  });
  if (error || !data.user) {
    return { error: error?.message ?? "No se pudo crear el usuario." };
  }

  // El trigger handle_new_user creó el profile básico; aquí afinamos el resto.
  const perfil = {
    usuario,
    full_name: fullName,
    role: input.role,
    email: limpiar(input.email),
    phone: limpiar(input.phone),
    especialidad: limpiar(input.especialidad),
    cedula_prof: limpiar(input.cedula_prof),
    color_agenda: input.color_agenda?.trim() || "#C9A8E0",
    cupo_maximo: Number.isFinite(input.cupo_maximo) ? input.cupo_maximo! : 20,
    activo: true,
  };
  const { error: errorPerfil } = await db
    .from("profiles")
    .update(perfil)
    .eq("id", data.user.id);
  if (errorPerfil) {
    return { error: `Usuario creado, pero no se guardó su ficha: ${errorPerfil.message}` };
  }

  await registrarAuditoria(actor.id, data.user.id, null, perfil, "INSERT");
  return { ok: true };
}

export async function actualizarUsuario(
  id: string,
  cambios: CambiosUsuario,
): Promise<Resultado> {
  const actor = await requiereAdmin();
  const usuario = normalizarUsuario(cambios.usuario);
  const fullName = cambios.full_name.trim();

  if (!USUARIO_RE.test(usuario)) {
    return { error: "Usuario inválido (3–32 caracteres: letras, números, . _ -)." };
  }
  if (fullName.length < 3) {
    return { error: "Escribe el nombre completo." };
  }
  if (!ROLES_VALIDOS.includes(cambios.role)) {
    return { error: "Rol inválido." };
  }
  const cupo = Number(cambios.cupo_maximo);
  if (!Number.isInteger(cupo) || cupo < 0 || cupo > 200) {
    return { error: "El cupo máximo debe ser un número entre 0 y 200." };
  }

  const db = createAdminClient();
  const { data: antes, error: errorLectura } = await db
    .from("profiles")
    .select(
      "usuario, full_name, email, phone, role, especialidad, cedula_prof, color_agenda, cupo_maximo",
    )
    .eq("id", id)
    .single();
  if (errorLectura || !antes) {
    return { error: "No se encontró el usuario." };
  }

  // Cambiar el rol propio dejaría al admin fuera de su propio panel.
  if (actor.id === id && cambios.role !== antes.role) {
    return { error: "No puedes cambiar tu propio rol." };
  }

  if (usuario !== antes.usuario) {
    const { data: ocupado } = await db
      .from("profiles")
      .select("id")
      .eq("usuario", usuario)
      .neq("id", id)
      .maybeSingle();
    if (ocupado) {
      return { error: `El ID de acceso "${usuario}" ya está en uso.` };
    }
  }

  const despues = {
    usuario,
    full_name: fullName,
    role: cambios.role,
    email: limpiar(cambios.email),
    phone: limpiar(cambios.phone),
    especialidad: limpiar(cambios.especialidad),
    cedula_prof: limpiar(cambios.cedula_prof),
    color_agenda: cambios.color_agenda?.trim() || "#C9A8E0",
    cupo_maximo: cupo,
  };

  const { error: errorPerfil } = await db
    .from("profiles")
    .update(despues)
    .eq("id", id);
  if (errorPerfil) {
    return { error: `No se pudo guardar: ${errorPerfil.message}` };
  }

  // El login va contra el email sintético <usuario>@acceso.ludimente.mx y el
  // middleware lee el rol de app_metadata: ambos deben seguir al profile.
  const { data: cuenta } = await db.auth.admin.getUserById(id);
  const appMeta = cuenta.user?.app_metadata ?? {};
  const { error: errorAuth } = await db.auth.admin.updateUserById(id, {
    ...(usuario !== antes.usuario
      ? { email: `${usuario}@${DOMINIO_ACCESO}`, email_confirm: true }
      : {}),
    app_metadata: { ...appMeta, role: cambios.role },
    user_metadata: { usuario, full_name: fullName, role: cambios.role },
  });
  if (errorAuth) {
    // Revertimos el profile para no dejar el ID de acceso desincronizado
    // del email con el que realmente se inicia sesión.
    await db.from("profiles").update(antes).eq("id", id);
    return { error: `No se pudo actualizar la cuenta de acceso: ${errorAuth.message}` };
  }

  await registrarAuditoria(actor.id, id, antes, despues);
  return { ok: true };
}

export async function cambiarActivoUsuario(
  id: string,
  activo: boolean,
): Promise<Resultado> {
  const actor = await requiereAdmin();
  if (actor.id === id) {
    return { error: "No puedes activar o desactivar tu propia cuenta." };
  }

  const db = createAdminClient();
  if (!activo) {
    const { count } = await db
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("activo", true);
    const { data: perfil } = await db
      .from("profiles")
      .select("role")
      .eq("id", id)
      .single();
    if (perfil?.role === "admin" && (count ?? 0) <= 1) {
      return { error: "Debe quedar al menos un administrador activo." };
    }
  }

  const { data } = await db.auth.admin.getUserById(id);
  const meta = data.user?.app_metadata ?? {};
  const { error: errorAuth } = await db.auth.admin.updateUserById(id, {
    app_metadata: { ...meta, activo },
    // Banear revoca los refresh tokens: al validar contra GoTrue (getUser en el
    // middleware) el acceso se corta sin esperar a que el rol cambie en caché.
    ban_duration: activo ? "none" : "876000h",
  });
  if (errorAuth) {
    return { error: `No se pudo actualizar el acceso: ${errorAuth.message}` };
  }

  const { error: errorPerfil } = await db
    .from("profiles")
    .update({ activo })
    .eq("id", id);
  if (errorPerfil) {
    return { error: `No se pudo actualizar la ficha: ${errorPerfil.message}` };
  }

  await registrarAuditoria(actor.id, id, { activo: !activo }, { activo });
  return { ok: true };
}

export async function cambiarRolUsuario(id: string, role: Rol): Promise<Resultado> {
  const actor = await requiereAdmin();
  if (actor.id === id) {
    return { error: "No puedes cambiar tu propio rol." };
  }
  if (!ROLES_VALIDOS.includes(role)) {
    return { error: "Rol inválido." };
  }

  const db = createAdminClient();
  const { data } = await db.auth.admin.getUserById(id);
  const meta = data.user?.app_metadata ?? {};
  const rolAnterior = (meta.role as Rol | undefined) ?? null;

  const { error: errorAuth } = await db.auth.admin.updateUserById(id, {
    app_metadata: { ...meta, role },
  });
  if (errorAuth) {
    return { error: `No se pudo actualizar el acceso: ${errorAuth.message}` };
  }

  const { error: errorPerfil } = await db
    .from("profiles")
    .update({ role })
    .eq("id", id);
  if (errorPerfil) {
    return { error: `No se pudo actualizar la ficha: ${errorPerfil.message}` };
  }

  await registrarAuditoria(actor.id, id, { role: rolAnterior }, { role });
  return { ok: true };
}

/**
 * Reinicia la contraseña de un miembro del equipo. Como el login es por ID
 * (sin correo real al que mandar un enlace de recuperación), el admin fija
 * una contraseña temporal y se la entrega a la persona.
 */
export async function cambiarPasswordUsuario(
  id: string,
  password: string,
): Promise<Resultado> {
  const actor = await requiereAdmin();
  const errorPass = validarPassword(password);
  if (errorPass) return { error: errorPass };

  const db = createAdminClient();
  const { data: perfil } = await db
    .from("profiles")
    .select("usuario")
    .eq("id", id)
    .maybeSingle();
  if (!perfil) return { error: "No se encontró el usuario." };

  const { error } = await db.auth.admin.updateUserById(id, { password });
  if (error) {
    return { error: `No se pudo cambiar la contraseña: ${error.message}` };
  }

  // Nunca se guarda la contraseña en la auditoría, solo el hecho del cambio.
  await registrarAuditoria(
    actor.id,
    id,
    { password: "········" },
    { password: "contraseña restablecida por un administrador" },
  );
  return { ok: true };
}
