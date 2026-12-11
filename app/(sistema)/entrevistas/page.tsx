import type { Metadata } from "next";

import { EntrevistasCliente } from "@/components/entrevista/entrevistas-cliente";

export const metadata: Metadata = { title: "Entrevistas iniciales · Ludimente" };

export default function EntrevistasPage() {
  return <EntrevistasCliente />;
}
