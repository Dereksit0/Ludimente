"use client";

import { useEffect, useMemo, useState } from "react";

import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import {
  actualizarUsuario,
  cambiarActivoUsuario,
  cambiarPasswordUsuario,
  crearUsuario,
  listarUsuarios,
  type CambiosUsuario,
  type UsuarioEquipo,
} from "@/app/(sistema)/configuracion/usuarios-actions";
import { Campo } from "@/components/pacientes/form-nuevo-paciente/campo";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { LudaAvatar } from "@/components/ui/luda-avatar";
import { LudaCard } from "@/components/ui/luda-card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { ROL_LABEL } from "@/types/app.types";
import type { Rol } from "@/types/database.types";

const ROLES: Rol[] = ["admin", "psicologo", "recepcionista"];

const ROL_CLASE: Record<Rol, string> = {
  admin: "bg-luda-lila-light text-luda-lila-dark border-luda-lila/40",
  psicologo: "bg-blue-50 text-blue-700 border-blue-200",
  recepcionista: "bg-amber-50 text-amber-700 border-amber-200",
};

const ROL_DESCRIPCION: Record<Rol, string> = {
  admin: "Acceso total: finanzas, configuración, equipo y expedientes.",
  psicologo: "Expedientes, agenda, notas clínicas, evaluaciones y planes.",
  recepcionista: "Agenda, pacientes y consentimientos. Sin datos clínicos.",
};

const COLORES_AGENDA = [
  "#9B70C4",
  "#C9A8E0",
  "#A8C8E8",
  "#F2B5C8",
  "#8FD3C7",
  "#F6C177",
  "#E88E8E",
  "#8AA9D6",
];

/** Contraseña temporal legible (sin caracteres ambiguos) con letra y dígito. */
function generarPassword(): string {
  const letras = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digitos = "23456789";
  const alfabeto = letras + digitos;
  const largo = 14;
  const azar = new Uint32Array(largo);
  crypto.getRandomValues(azar);
  const chars = Array.from(azar, (v) => alfabeto[v % alfabeto.length]);
  // El servidor exige al menos una letra y un dígito: los fijamos.
  chars[0] = letras[azar[0] % letras.length];
  chars[largo - 1] = digitos[azar[largo - 1] % digitos.length];
  return chars.join("");
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success("Copiado al portapapeles");
  } catch {
    toast.error("No se pudo copiar; selecciónalo manualmente");
  }
}

function fechaRelativa(iso: string | null): string {
  if (!iso) return "Nunca";
  return formatDistanceToNow(new Date(iso), { locale: es, addSuffix: true });
}

// ════════════════════════════════════════════════════════════
// Panel
// ════════════════════════════════════════════════════════════

export function UsuariosPanel() {
  const [usuarios, setUsuarios] = useState<UsuarioEquipo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [propioId, setPropioId] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtroRol, setFiltroRol] = useState<"" | Rol>("");
  const [filtroEstado, setFiltroEstado] = useState<"" | "activos" | "inactivos">("");
  const [formulario, setFormulario] = useState<
    { modo: "nuevo" } | { modo: "editar"; usuario: UsuarioEquipo } | null
  >(null);
  const [passwordDe, setPasswordDe] = useState<UsuarioEquipo | null>(null);
  const [trabajando, setTrabajando] = useState<string | null>(null);
  const confirmar = useConfirm();

  async function refrescar() {
    try {
      setUsuarios(await listarUsuarios());
    } catch {
      toast.error("No se pudo cargar el equipo");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void refrescar();
    createClient()
      .auth.getUser()
      .then(({ data }) => setPropioId(data.user?.id ?? null));
  }, []);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) => {
      if (filtroRol && u.role !== filtroRol) return false;
      if (filtroEstado === "activos" && !u.activo) return false;
      if (filtroEstado === "inactivos" && u.activo) return false;
      if (!q) return true;
      return [u.full_name, u.usuario, u.especialidad, u.email, u.cedula_prof]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  const resumen = useMemo(
    () => ({
      total: usuarios.length,
      activos: usuarios.filter((u) => u.activo).length,
      terapeutas: usuarios.filter((u) => u.role === "psicologo" && u.activo).length,
      admins: usuarios.filter((u) => u.role === "admin" && u.activo).length,
    }),
    [usuarios],
  );

  async function alternarActivo(u: UsuarioEquipo) {
    const ok = await confirmar({
      titulo: u.activo ? "Desactivar usuario" : "Reactivar usuario",
      mensaje: u.activo
        ? `${u.full_name} cerrará sesión y perderá el acceso al sistema de inmediato. Su información y su historial se conservan.`
        : `${u.full_name} podrá volver a iniciar sesión con su ID y contraseña actuales.`,
      confirmar: u.activo ? "Desactivar" : "Reactivar",
      peligro: u.activo,
    });
    if (!ok) return;

    setTrabajando(u.id);
    const res = await cambiarActivoUsuario(u.id, !u.activo);
    setTrabajando(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    await refrescar();
    toast.success(u.activo ? "Usuario desactivado" : "Usuario reactivado");
  }

  return (
    <div className="space-y-5">
      {/* ── Resumen ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Resumen icono={Users} etiqueta="En el equipo" valor={resumen.total} />
        <Resumen icono={Power} etiqueta="Con acceso" valor={resumen.activos} />
        <Resumen icono={ShieldCheck} etiqueta="Administradores" valor={resumen.admins} />
        <Resumen icono={UserPlus} etiqueta="Terapeutas" valor={resumen.terapeutas} />
      </div>

      {/* ── Barra de herramientas ── */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-luda-gris-light" />
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, ID de acceso o especialidad…"
            className="h-10 pl-9 text-sm"
          />
        </div>
        <Select
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value as "" | Rol)}
          className="h-10 w-auto text-xs"
          aria-label="Filtrar por rol"
        >
          <option value="">Todos los roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROL_LABEL[r]}
            </option>
          ))}
        </Select>
        <Select
          value={filtroEstado}
          onChange={(e) =>
            setFiltroEstado(e.target.value as "" | "activos" | "inactivos")
          }
          className="h-10 w-auto text-xs"
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="activos">Con acceso</option>
          <option value="inactivos">Desactivados</option>
        </Select>
        <Button
          variant="outline"
          size="sm"
          className="h-10"
          onClick={() => {
            setCargando(true);
            void refrescar();
          }}
          aria-label="Recargar equipo"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
        <Button className="h-10" onClick={() => setFormulario({ modo: "nuevo" })}>
          <UserPlus className="h-4 w-4" /> Nuevo usuario
        </Button>
      </div>

      {/* ── Listado ── */}
      {cargando && (
        <p className="flex items-center gap-2 text-sm text-luda-gris-light">
          <Loader2 className="h-4 w-4 animate-spin" /> Cargando equipo…
        </p>
      )}

      {!cargando && visibles.length === 0 && (
        <LudaCard className="p-8 text-center">
          <p className="text-sm text-luda-gris-light">
            {usuarios.length === 0
              ? "Todavía no hay usuarios registrados."
              : "Ningún usuario coincide con los filtros."}
          </p>
        </LudaCard>
      )}

      <div className="space-y-2">
        {visibles.map((u) => (
          <FilaUsuario
            key={u.id}
            u={u}
            esPropio={u.id === propioId}
            ocupado={trabajando === u.id}
            onEditar={() => setFormulario({ modo: "editar", usuario: u })}
            onPassword={() => setPasswordDe(u)}
            onAlternarActivo={() => alternarActivo(u)}
          />
        ))}
      </div>

      {formulario && (
        <ModalUsuario
          usuario={formulario.modo === "editar" ? formulario.usuario : undefined}
          esPropio={
            formulario.modo === "editar" && formulario.usuario.id === propioId
          }
          onCerrar={() => setFormulario(null)}
          onGuardado={async () => {
            setFormulario(null);
            await refrescar();
          }}
        />
      )}

      {passwordDe && (
        <ModalPassword usuario={passwordDe} onCerrar={() => setPasswordDe(null)} />
      )}
    </div>
  );
}

function Resumen({
  icono: Icono,
  etiqueta,
  valor,
}: {
  icono: typeof Users;
  etiqueta: string;
  valor: number;
}) {
  return (
    <LudaCard className="flex items-center gap-3 p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-luda-lila-light text-luda-lila-dark">
        <Icono className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-lg font-bold leading-none text-luda-gris">{valor}</p>
        <p className="truncate text-xs text-luda-gris-light">{etiqueta}</p>
      </div>
    </LudaCard>
  );
}

function FilaUsuario({
  u,
  esPropio,
  ocupado,
  onEditar,
  onPassword,
  onAlternarActivo,
}: {
  u: UsuarioEquipo;
  esPropio: boolean;
  ocupado: boolean;
  onEditar: () => void;
  onPassword: () => void;
  onAlternarActivo: () => void;
}) {
  return (
    <LudaCard
      className={`p-4 transition-opacity ${u.activo ? "" : "bg-luda-fondo/60"}`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative">
          <LudaAvatar nombre={u.full_name} size={44} />
          <span
            className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white"
            style={{ backgroundColor: u.color_agenda }}
            title="Color en la agenda"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-luda-gris">{u.full_name}</p>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${ROL_CLASE[u.role]}`}
            >
              {ROL_LABEL[u.role]}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                u.activo ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
              }`}
            >
              {u.activo ? "Con acceso" : "Desactivado"}
            </span>
            {esPropio && (
              <span className="rounded-full bg-luda-fondo px-2 py-0.5 text-[11px] font-semibold text-luda-gris-light">
                Tu cuenta
              </span>
            )}
          </div>

          <p className="mt-0.5 text-xs text-luda-gris-light">
            ID de acceso: <span className="font-semibold">{u.usuario}</span>
            {u.especialidad ? ` · ${u.especialidad}` : ""}
            {u.cedula_prof ? ` · Céd. ${u.cedula_prof}` : ""}
          </p>

          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-luda-gris-light">
            {u.role !== "recepcionista" && (
              <span>
                <span className="font-semibold text-luda-gris">
                  {u.pacientes_asignados}
                </span>
                /{u.cupo_maximo} pacientes
              </span>
            )}
            {u.email && <span>{u.email}</span>}
            {u.phone && <span>{u.phone}</span>}
            <span title={u.ultimo_acceso ? new Date(u.ultimo_acceso).toString() : ""}>
              Último acceso: {fechaRelativa(u.ultimo_acceso)}
            </span>
            {u.created_at && (
              <span>
                Alta: {format(new Date(u.created_at), "d MMM yyyy", { locale: es })}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={onEditar}>
            <Pencil className="h-4 w-4" /> Editar
          </Button>
          <Button size="sm" variant="outline" onClick={onPassword}>
            <KeyRound className="h-4 w-4" /> Contraseña
          </Button>
          <Button
            size="sm"
            variant={u.activo ? "destructive" : "default"}
            disabled={esPropio || ocupado}
            title={
              esPropio ? "No puedes desactivar tu propia cuenta" : undefined
            }
            onClick={onAlternarActivo}
          >
            {ocupado ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Power className="h-4 w-4" />
            )}
            {u.activo ? "Desactivar" : "Reactivar"}
          </Button>
        </div>
      </div>
    </LudaCard>
  );
}

// ════════════════════════════════════════════════════════════
// Alta / edición
// ════════════════════════════════════════════════════════════

function ModalUsuario({
  usuario,
  esPropio,
  onCerrar,
  onGuardado,
}: {
  usuario?: UsuarioEquipo;
  esPropio: boolean;
  onCerrar: () => void;
  onGuardado: () => void | Promise<void>;
}) {
  const editando = Boolean(usuario);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(usuario?.full_name ?? "");
  const [idAcceso, setIdAcceso] = useState(usuario?.usuario ?? "");
  const [rol, setRol] = useState<Rol>(usuario?.role ?? "psicologo");
  const [email, setEmail] = useState(usuario?.email ?? "");
  const [phone, setPhone] = useState(usuario?.phone ?? "");
  const [especialidad, setEspecialidad] = useState(usuario?.especialidad ?? "");
  const [cedula, setCedula] = useState(usuario?.cedula_prof ?? "");
  const [cupo, setCupo] = useState(String(usuario?.cupo_maximo ?? 20));
  const [color, setColor] = useState(usuario?.color_agenda ?? COLORES_AGENDA[1]);
  const [password, setPassword] = useState(() =>
    usuario ? "" : generarPassword(),
  );

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);

    const comunes: CambiosUsuario = {
      full_name: fullName,
      usuario: idAcceso,
      role: rol,
      email,
      phone,
      especialidad,
      cedula_prof: cedula,
      color_agenda: color,
      cupo_maximo: Number(cupo),
    };

    const res = usuario
      ? await actualizarUsuario(usuario.id, comunes)
      : await crearUsuario({
          usuario: idAcceso,
          full_name: fullName,
          role: rol,
          password,
          email,
          phone,
          especialidad,
          cedula_prof: cedula,
          cupo_maximo: Number(cupo),
          color_agenda: color,
        });

    setGuardando(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    toast.success(usuario ? "Usuario actualizado" : "Usuario creado");
    await onGuardado();
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={editando ? `Editar a ${usuario!.full_name}` : "Nuevo usuario"}
      className="max-w-2xl"
    >
      <form onSubmit={guardar} className="space-y-5">
        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-luda-gris-light">
            Identidad
          </h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Nombre completo" requerido htmlFor="u-nombre">
              <Input
                id="u-nombre"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={3}
                placeholder="Ej. Susana Ramírez López"
              />
            </Campo>
            <Campo label="ID de acceso" requerido htmlFor="u-id">
              <Input
                id="u-id"
                value={idAcceso}
                onChange={(e) => setIdAcceso(e.target.value.toLowerCase())}
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                pattern="[a-z0-9._\-]{3,32}"
                placeholder="susy"
              />
            </Campo>
          </div>
          <p className="text-xs text-luda-gris-light">
            El ID de acceso es lo que se escribe al iniciar sesión. Si lo cambias,
            la persona deberá entrar con el ID nuevo (su contraseña no cambia).
          </p>
        </section>

        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-luda-gris-light">
            Rol y perfil clínico
          </h4>
          <Campo label="Rol" requerido htmlFor="u-rol">
            <Select
              id="u-rol"
              value={rol}
              disabled={esPropio}
              onChange={(e) => setRol(e.target.value as Rol)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROL_LABEL[r]}
                </option>
              ))}
            </Select>
          </Campo>
          <p className="text-xs text-luda-gris-light">
            {esPropio
              ? "No puedes cambiar tu propio rol."
              : ROL_DESCRIPCION[rol]}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Especialidad" htmlFor="u-esp">
              <Input
                id="u-esp"
                value={especialidad}
                onChange={(e) => setEspecialidad(e.target.value)}
                placeholder="Psicopedagogía, Lenguaje…"
              />
            </Campo>
            <Campo label="Cédula profesional" htmlFor="u-ced">
              <Input
                id="u-ced"
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                placeholder="12345678"
              />
            </Campo>
            <Campo label="Cupo máximo de pacientes" htmlFor="u-cupo">
              <Input
                id="u-cupo"
                type="number"
                min={0}
                max={200}
                value={cupo}
                onChange={(e) => setCupo(e.target.value)}
              />
            </Campo>
            <Campo label="Color en la agenda">
              <div className="flex flex-wrap items-center gap-1.5">
                {COLORES_AGENDA.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Color ${c}`}
                    aria-pressed={color === c}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform ${
                      color === c
                        ? "scale-110 border-luda-gris"
                        : "border-transparent hover:scale-105"
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="h-3.5 w-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </Campo>
          </div>
        </section>

        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-luda-gris-light">
            Contacto (opcional)
          </h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Correo de contacto" htmlFor="u-mail">
              <Input
                id="u-mail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
              />
            </Campo>
            <Campo label="Teléfono" htmlFor="u-tel">
              <Input
                id="u-tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="222 123 4567"
              />
            </Campo>
          </div>
          <p className="text-xs text-luda-gris-light">
            El correo es solo de contacto interno: el inicio de sesión siempre es
            con el ID de acceso.
          </p>
        </section>

        {!editando && (
          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-luda-gris-light">
              Contraseña temporal
            </h4>
            <div className="flex flex-wrap items-end gap-2">
              <Campo label="Contraseña" requerido className="min-w-[200px] flex-1">
                <Input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="font-mono"
                />
              </Campo>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPassword(generarPassword())}
              >
                <RefreshCw className="h-4 w-4" /> Generar
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => copiar(password)}
              >
                <Copy className="h-4 w-4" /> Copiar
              </Button>
            </div>
            <p className="text-xs text-luda-gris-light">
              Mínimo 8 caracteres, combinando letras y números. Compártela con la
              persona; podrás restablecerla cuando quiera desde este panel.
            </p>
          </section>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-luda-lila/10 pt-4">
          <Button type="button" variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Guardando…
              </>
            ) : editando ? (
              "Guardar cambios"
            ) : (
              "Crear usuario"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ════════════════════════════════════════════════════════════
// Contraseña
// ════════════════════════════════════════════════════════════

function ModalPassword({
  usuario,
  onCerrar,
}: {
  usuario: UsuarioEquipo;
  onCerrar: () => void;
}) {
  const [password, setPassword] = useState(() => generarPassword());
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const res = await cambiarPasswordUsuario(usuario.id, password);
    setGuardando(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setListo(true);
    toast.success(`Contraseña de ${usuario.full_name} restablecida`);
  }

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Contraseña de ${usuario.full_name}`}
      className="max-w-md"
    >
      {listo ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">
            Contraseña actualizada. Compártesela a {usuario.full_name}; entra con
            el ID <span className="font-mono">{usuario.usuario}</span>.
          </p>
          <div className="flex items-center gap-2 rounded-xl border border-luda-lila/30 bg-luda-fondo px-3 py-2">
            <code className="flex-1 break-all font-mono text-sm text-luda-gris">
              {password}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => copiar(password)}
            >
              <Copy className="h-4 w-4" /> Copiar
            </Button>
          </div>
          <div className="flex justify-end">
            <Button type="button" onClick={onCerrar}>
              Listo
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={guardar} className="space-y-4">
          <p className="text-sm text-luda-gris-light">
            Como el acceso es por ID (sin correo real al cual enviar un enlace),
            aquí fijas una contraseña temporal y se la entregas a la persona.
            Sus sesiones abiertas seguirán activas hasta que cierre sesión.
          </p>
          <Campo label="Nueva contraseña" requerido htmlFor="p-nueva">
            <Input
              id="p-nueva"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="font-mono"
            />
          </Campo>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPassword(generarPassword())}
            >
              <RefreshCw className="h-4 w-4" /> Generar otra
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => copiar(password)}
            >
              <Copy className="h-4 w-4" /> Copiar
            </Button>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-luda-lila/10 pt-4">
            <Button type="button" variant="ghost" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Cambiando…
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" /> Cambiar contraseña
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
