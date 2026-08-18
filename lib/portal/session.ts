import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sesión del Portal de Padres (independiente de Supabase Auth).
 * Se firma con HMAC-SHA256 y se guarda en una cookie httpOnly.
 */

const COOKIE = "portal_sesion";
const RUTA = "/portal";
/** Sesión normal: se cierra el mismo día. */
const HORAS_CORTA = 8;
/** "Mantener mi sesión abierta": un mes en ese dispositivo. */
const HORAS_RECORDADA = 24 * 30;

export interface PortalSesion {
  aid: string; // id del acceso (portal_accesos)
  pid: string; // id del paciente
  pac: string; // nombre del paciente
  tut: string; // nombre del tutor
  exp: number; // expiración (epoch ms)
}

function secret(): string {
  const s = process.env.PORTAL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Falta PORTAL_SECRET / SUPABASE_SERVICE_ROLE_KEY");
  return s;
}

function firmar(datos: string): string {
  return createHmac("sha256", secret()).update(datos).digest("base64url");
}

function codificar(sesion: PortalSesion): string {
  const payload = Buffer.from(JSON.stringify(sesion)).toString("base64url");
  return `${payload}.${firmar(payload)}`;
}

function decodificar(token: string): PortalSesion | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const esperado = firmar(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const sesion = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    ) as PortalSesion;
    if (!sesion.exp || sesion.exp < Date.now()) return null;
    return sesion;
  } catch {
    return null;
  }
}

export function crearSesionPortal(
  datos: Omit<PortalSesion, "exp">,
  recordar = false,
): void {
  const horas = recordar ? HORAS_RECORDADA : HORAS_CORTA;
  const sesion: PortalSesion = {
    ...datos,
    exp: Date.now() + horas * 60 * 60 * 1000,
  };
  cookies().set(COOKIE, codificar(sesion), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: RUTA,
    maxAge: horas * 60 * 60,
  });
}

export function leerSesionPortal(): PortalSesion | null {
  const token = cookies().get(COOKIE)?.value;
  return token ? decodificar(token) : null;
}

export function cerrarSesionPortal(): void {
  // La cookie se creó en la ruta /portal: hay que borrarla con esa misma
  // ruta, si no el navegador la conserva y la sesión no se cierra.
  const tarro = cookies();
  tarro.set(COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: RUTA,
    maxAge: 0,
    expires: new Date(0),
  });
  tarro.delete({ name: COOKIE, path: RUTA });
  // Por si quedó alguna cookie vieja guardada en la raíz.
  tarro.delete(COOKIE);
}
