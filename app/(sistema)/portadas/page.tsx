import type { Metadata } from "next";

import { PortadasCliente } from "@/components/portadas/portadas-cliente";

export const metadata: Metadata = { title: "Portadas · Ludimente" };

export default function PortadasPage() {
  return <PortadasCliente />;
}
