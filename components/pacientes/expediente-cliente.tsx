"use client";

import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { ExpedienteHeader } from "@/components/pacientes/expediente-header";
import { CitasTab } from "@/components/pacientes/tabs/citas-tab";
import { ConsentimientosTab } from "@/components/pacientes/tabs/consentimientos-tab";
import { DocumentosTab } from "@/components/pacientes/tabs/documentos-tab";
import { EntrevistaTab } from "@/components/pacientes/tabs/entrevista-tab";
import { InformeTab } from "@/components/pacientes/tabs/informe-tab";
import { InfoTab } from "@/components/pacientes/tabs/info-tab";
import { PaquetesSection } from "@/components/pacientes/paquetes-section";
import { PagosTab } from "@/components/pacientes/tabs/pagos-tab";
import { PlanTab } from "@/components/pacientes/tabs/plan-tab";
import { PortalTab } from "@/components/pacientes/tabs/portal-tab";
import { PruebasTab } from "@/components/pacientes/tabs/pruebas-tab";
import { ProgresoTab } from "@/components/pacientes/tabs/progreso-tab";
import { SesionesTab } from "@/components/pacientes/tabs/sesiones-tab";
import { TimelineTab } from "@/components/pacientes/tabs/timeline-tab";
import { TutoresTab } from "@/components/pacientes/tabs/tutores-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePaciente } from "@/hooks/use-pacientes";
import { useRolActual } from "@/hooks/use-rol";

export function ExpedienteCliente({ id }: { id: string }) {
  const { data: paciente, isLoading, isError } = usePaciente(id);
  const { data: rol } = useRolActual();
  const esAdmin = rol === "admin";
  // Las terapeutas administran los paquetes de sesiones de sus pacientes;
  // la cobranza del consultorio sigue siendo solo de administración.
  const esClinico = esAdmin || rol === "psicologo";

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="skeleton-luda h-24" />
        <div className="skeleton-luda h-64" />
      </div>
    );
  }

  if (isError || !paciente) {
    return (
      <div className="mx-auto max-w-5xl">
        <Link
          href="/pacientes"
          className="inline-flex items-center gap-1 text-sm font-semibold text-luda-lila-dark"
        >
          <ArrowLeft className="h-4 w-4" /> Volver a pacientes
        </Link>
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
          No encontramos este expediente o no tienes acceso a él.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/pacientes"
          className="inline-flex items-center gap-1 text-sm font-semibold text-luda-gris-light hover:text-luda-lila-dark"
        >
          <ArrowLeft className="h-4 w-4" /> Pacientes
        </Link>
      </div>

      <ExpedienteHeader paciente={paciente} />

      <div className="mx-auto max-w-5xl pt-2">
        <Tabs defaultValue="info">
          <TabsList>
            <TabsTrigger value="info">Información</TabsTrigger>
            <TabsTrigger value="timeline">Línea de tiempo</TabsTrigger>
            <TabsTrigger value="tutores">Tutores</TabsTrigger>
            {esClinico && <TabsTrigger value="entrevista">Entrevista</TabsTrigger>}
            {esClinico && <TabsTrigger value="pruebas">Pruebas</TabsTrigger>}
            {esClinico && <TabsTrigger value="informe">Informe</TabsTrigger>}
            <TabsTrigger value="citas">Citas</TabsTrigger>
            <TabsTrigger value="sesiones">Sesiones</TabsTrigger>
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="progreso">Progreso</TabsTrigger>
            <TabsTrigger value="documentos">Documentos</TabsTrigger>
            <TabsTrigger value="consentimientos">Consentimientos</TabsTrigger>
            {esClinico && <TabsTrigger value="paquetes">Paquetes</TabsTrigger>}
            {esAdmin && <TabsTrigger value="pagos">Pagos</TabsTrigger>}
            <TabsTrigger value="portal">Portal</TabsTrigger>
          </TabsList>

          <TabsContent value="info">
            <InfoTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="timeline">
            <TimelineTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="tutores">
            <TutoresTab paciente={paciente} />
          </TabsContent>
          {esClinico && (
            <TabsContent value="entrevista">
              <EntrevistaTab key={paciente.id} paciente={paciente} />
            </TabsContent>
          )}
          {esClinico && (
            <TabsContent value="pruebas">
              <PruebasTab key={paciente.id} paciente={paciente} />
            </TabsContent>
          )}
          {esClinico && (
            <TabsContent value="informe">
              <InformeTab key={paciente.id} paciente={paciente} />
            </TabsContent>
          )}
          <TabsContent value="citas">
            <CitasTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="sesiones">
            <SesionesTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="plan">
            <PlanTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="progreso">
            <ProgresoTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="documentos">
            <DocumentosTab paciente={paciente} />
          </TabsContent>
          <TabsContent value="consentimientos">
            <ConsentimientosTab paciente={paciente} />
          </TabsContent>
          {esClinico && (
            <TabsContent value="paquetes">
              <PaquetesSection paciente={paciente} />
            </TabsContent>
          )}
          {esAdmin && (
            <TabsContent value="pagos">
              <PagosTab paciente={paciente} />
            </TabsContent>
          )}
          <TabsContent value="portal">
            <PortalTab paciente={paciente} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
