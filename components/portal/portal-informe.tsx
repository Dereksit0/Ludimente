"use client";

import { Download, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  LudaCard,
  LudaCardContent,
  LudaCardHeader,
  LudaCardTitle,
} from "@/components/ui/luda-card";
import type { PortalInforme } from "@/lib/portal/data";
import type { ConfigMembrete } from "@/lib/print-membrete";
import { imprimirInforme } from "@/lib/print-informe";

/** Informe psicopedagógico que el equipo compartió con la familia. */
export function PortalInformeCard({
  informe,
  config,
}: {
  informe: PortalInforme;
  config: ConfigMembrete;
}) {
  return (
    <LudaCard>
      <LudaCardHeader>
        <LudaCardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-luda-lila-dark" /> Informe psicopedagógico
        </LudaCardTitle>
      </LudaCardHeader>
      <LudaCardContent className="space-y-3">
        <p className="text-sm text-luda-gris-light">
          Ya está listo el informe de {informe.portada.nombre_paciente}. Ábrelo para
          guardarlo como PDF o imprimirlo.
        </p>
        <Button
          variant="outline"
          onClick={() =>
            imprimirInforme(
              {
                portada: informe.portada,
                secciones: informe.secciones,
                evaluadoras: informe.evaluadoras,
              },
              config,
            )
          }
        >
          <Download className="h-4 w-4" /> Descargar informe
        </Button>
      </LudaCardContent>
    </LudaCard>
  );
}
