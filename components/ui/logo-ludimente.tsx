import Image from "next/image";

import logoOficial from "@/app/imgs/logo.png";
import { cn } from "@/lib/utils";

/**
 * Logotipo oficial de Ludimente (`app/imgs/logo.png`).
 *
 * El archivo es una imagen cuadrada con tres zonas: el pulpito, el texto
 * "LUDIMENTE" y el eslogan. Estas cajas se midieron sobre el canal alfa del
 * archivo, así que cada pantalla puede usar solo la parte que necesita sin
 * márgenes transparentes de sobra:
 *
 *   · `pulpito` → solo la mascota (para ir junto a un título).
 *   · `logo`    → pulpito + LUDIMENTE.
 *   · `completo`→ todo, con el eslogan.
 *
 * El tamaño se controla con el ancho (`className="w-48"`); la altura sale
 * sola de la proporción de la zona recortada.
 */

const ZONAS = {
  pulpito: { l: 0.187, r: 0.81, t: 0.075, b: 0.668 },
  logo: { l: 0.037, r: 0.976, t: 0.075, b: 0.836 },
  completo: { l: 0.037, r: 0.976, t: 0.075, b: 0.933 },
} as const;

export type ParteLogo = keyof typeof ZONAS;

export function LogoLudimente({
  parte = "logo",
  className,
  prioridad = false,
  sizes = "(max-width: 768px) 240px, 420px",
}: {
  parte?: ParteLogo;
  /** Define el ancho; la altura se calcula sola. Ej. "w-48". */
  className?: string;
  /** `true` en pantallas donde el logo es lo primero que se ve (logins). */
  prioridad?: boolean;
  sizes?: string;
}) {
  const z = ZONAS[parte];
  const ancho = z.r - z.l;
  const alto = z.b - z.t;

  return (
    <span
      className={cn("relative block overflow-hidden", className)}
      style={{ aspectRatio: `${ancho} / ${alto}` }}
    >
      <Image
        src={logoOficial}
        alt="Ludimente"
        priority={prioridad}
        sizes={sizes}
        className="absolute left-0 top-0 h-auto max-w-none"
        style={{
          width: `${100 / ancho}%`,
          // Los porcentajes de translate son relativos al propio tamaño de
          // la imagen, así que recortan exactamente la zona pedida.
          transform: `translate(${-z.l * 100}%, ${-z.t * 100}%)`,
        }}
      />
    </span>
  );
}
