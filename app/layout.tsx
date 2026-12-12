import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { Providers } from "@/components/providers";

import "./globals.css";

// Las fuentes viven en app/fonts (subconjunto latino, licencia SIL OFL) para que
// compilar no dependa de descargarlas de Google Fonts.
// Fredoka cubre el rol de "Fredoka One" (display) del brief.
const fredoka = localFont({
  src: "./fonts/fredoka-latin.woff2",
  weight: "500 700",
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = localFont({
  src: "./fonts/nunito-latin.woff2",
  weight: "400 700",
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ludimente — Donde aprender es jugar",
  description:
    "Sistema de gestión clínica del Consultorio Ludimente · Psicopedagogía infantil",
};

export const viewport: Viewport = {
  themeColor: "#C9A8E0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es-MX"
      className={`${fredoka.variable} ${nunito.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Aplica el tema guardado antes de pintar (evita parpadeo). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('tema')==='oscuro')document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body className="font-nunito">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
