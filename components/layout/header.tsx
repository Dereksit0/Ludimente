"use client";

import { usePathname } from "next/navigation";

import { LogoLudimente } from "@/components/ui/logo-ludimente";
import type { Rol } from "@/types/database.types";

import { BuscadorGlobal } from "./buscador-global";
import { Campana } from "./campana";
import { NAV_ITEMS } from "./nav-config";
import { ThemeToggle } from "./theme-toggle";

/** Deriva un título legible a partir del pathname. */
function tituloDeRuta(pathname: string): string {
  const item = NAV_ITEMS.find(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
  );
  if (item) return item.label;
  return "Ludimente";
}

export function Header({ rol }: { rol: Rol }) {
  const pathname = usePathname();
  const titulo = tituloDeRuta(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-luda-lila/15 bg-luda-blanco/80 px-4 backdrop-blur md:px-8">
      <h1 className="flex items-center gap-2 font-fredoka text-xl text-luda-gris md:hidden">
        <LogoLudimente parte="pulpito" className="w-7 shrink-0" /> {titulo}
      </h1>
      <nav aria-label="Migas de pan" className="hidden text-sm md:block">
        <span className="font-semibold text-luda-gris-light">Ludimente</span>
        <span className="mx-2 text-luda-gris-light">/</span>
        <span className="font-bold text-luda-gris">{titulo}</span>
      </nav>

      {/* Buscador global (⌘K) + notificaciones + tema */}
      <div className="flex items-center gap-2">
        <BuscadorGlobal rol={rol} />
        <Campana />
        <ThemeToggle />
      </div>
    </header>
  );
}
