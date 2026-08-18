import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LogoLudimente } from "@/components/ui/logo-ludimente";
import { Estrella } from "@/components/ui/ludi-mascota";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { LoginForm, type UsuarioLogin } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión · Ludimente" };

// La lista del equipo no cambia entre requests; se cachea unos minutos.
export const revalidate = 300;

export default async function LoginPage() {
  // Si ya hay sesión activa, no mostrar el login.
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  // Equipo activo para el selector (solo datos no sensibles).
  const admin = createAdminClient();
  const { data: equipo } = await admin
    .from("profiles")
    .select("usuario, full_name, role")
    .eq("activo", true)
    .order("full_name");

  const usuarios: UsuarioLogin[] = equipo ?? [];

  return (
    <main className="grid min-h-screen grid-cols-1 bg-luda-fondo lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 sm:p-10">
        <LoginForm usuarios={usuarios} />
      </div>

      {/* Panel derecho mágico con Ludi */}
      <aside className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-luda-lila to-luda-lila-dark lg:flex">
        <Estrella className="absolute left-10 top-16 h-6 w-6 text-luda-amarillo" />
        <Estrella className="absolute right-16 top-24 h-4 w-4 text-luda-amarillo-light [animation-delay:0.6s]" />
        <Estrella className="absolute bottom-24 left-20 h-5 w-5 text-luda-rosa-light [animation-delay:1.2s]" />
        <Estrella className="absolute bottom-16 right-24 h-7 w-7 text-luda-amarillo [animation-delay:0.3s]" />

        <div className="relative z-10 max-w-sm text-center text-white">
          <LogoLudimente
            parte="logo"
            prioridad
            className="mx-auto w-72 drop-shadow-xl"
          />
          <h2 className="sr-only">Ludimente</h2>
          <p className="mt-4 text-lg font-semibold text-white">
            Donde aprender es jugar
          </p>
          <p className="mt-4 text-sm text-white/80">
            Psicopedagogía infantil · Puebla, México
          </p>
        </div>
      </aside>
    </main>
  );
}
