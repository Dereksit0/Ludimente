import type { Metadata } from "next";

import { EntrevistaLibreCliente } from "@/components/entrevista/entrevista-libre-cliente";

export const metadata: Metadata = { title: "Entrevista inicial · Ludimente" };

export default function EntrevistaPage({ params }: { params: { id: string } }) {
  return <EntrevistaLibreCliente id={params.id} />;
}
