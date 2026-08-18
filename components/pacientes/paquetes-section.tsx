"use client";

import { useState } from "react";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Package,
  PencilLine,
  Plus,
  Undo2,
  Wallet,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LudaCard } from "@/components/ui/luda-card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BarraAvance } from "@/components/planes/barra-avance";
import type { PacienteDetalle } from "@/hooks/use-pacientes";
import {
  useAbonosPaquete,
  useActualizarPaquetePaciente,
  useAsignarPaquete,
  useCatalogoPaquetes,
  useDevolverSesion,
  useEliminarAbono,
  useEliminarPaquetePaciente,
  usePaquetesPaciente,
  useRegistrarAbono,
  useUsarSesion,
  type Abono,
  type PaquetePaciente,
} from "@/hooks/use-paquetes";
import { METODO_PAGO_OPCIONES } from "@/lib/catalogos";
import type { MetodoPago } from "@/types/database.types";

const mx = (n: number) =>
  `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

const metodoLabel = (v: string) =>
  METODO_PAGO_OPCIONES.find((m) => m.value === v)?.label ?? v;

const fechaCorta = (iso: string) =>
  format(new Date(iso), "d MMM yyyy", { locale: es });

export function PaquetesSection({ paciente }: { paciente: PacienteDetalle }) {
  const { data: catalogo = [] } = useCatalogoPaquetes();
  const { data: asignados = [] } = usePaquetesPaciente(paciente.id);
  const asignar = useAsignarPaquete(paciente.id);
  const usar = useUsarSesion(paciente.id);
  const devolver = useDevolverSesion(paciente.id);
  const eliminar = useEliminarPaquetePaciente(paciente.id);
  const abonar = useRegistrarAbono(paciente.id);
  const confirmar = useConfirm();

  const [sel, setSel] = useState("");
  const [editando, setEditando] = useState<PaquetePaciente | null>(null);
  const [abonando, setAbonando] = useState<PaquetePaciente | null>(null);
  const [verAbonos, setVerAbonos] = useState<string | null>(null);
  const [montoAbono, setMontoAbono] = useState("");
  const [metodoAbono, setMetodoAbono] = useState<MetodoPago>("efectivo");

  async function onAsignar() {
    const paquete = catalogo.find((p) => p.id === sel);
    if (!paquete) return;
    try {
      await asignar.mutateAsync(paquete);
      setSel("");
      toast.success("Paquete asignado");
    } catch {
      toast.error("No se pudo asignar el paquete");
    }
  }

  async function onUsar(pp: PaquetePaciente) {
    try {
      await usar.mutateAsync(pp);
      toast.success("Sesión descontada del paquete");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo descontar");
    }
  }

  async function onDevolver(pp: PaquetePaciente) {
    try {
      await devolver.mutateAsync(pp);
      toast.success("Sesión devuelta al paquete");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo devolver");
    }
  }

  async function onEliminar(pp: PaquetePaciente) {
    const ok = await confirmar({
      titulo: "Eliminar paquete",
      mensaje:
        pp.abonado > 0
          ? `Este paquete tiene ${mx(pp.abonado)} en abonos registrados. Al eliminarlo también se borran esos abonos y dejan de contar en cobranza. ¿Eliminarlo?`
          : `¿Eliminar el paquete "${pp.nombre}" de este paciente?`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(pp.id);
      toast.success("Paquete eliminado");
    } catch {
      toast.error("No se pudo eliminar el paquete");
    }
  }

  function abrirAbono(pp: PaquetePaciente) {
    setMontoAbono(Math.max(pp.saldo, 0).toFixed(2));
    setMetodoAbono("efectivo");
    setAbonando(pp);
  }

  async function confirmarAbono(e: React.FormEvent) {
    e.preventDefault();
    if (!abonando) return;
    const monto = Number(montoAbono);
    if (!Number.isFinite(monto) || monto <= 0) {
      toast.error("Monto inválido");
      return;
    }
    if (monto > abonando.saldo) {
      toast.error(`El abono no puede superar el saldo (${mx(abonando.saldo)})`);
      return;
    }
    try {
      await abonar.mutateAsync({
        paquete_paciente_id: abonando.id,
        monto,
        metodo_pago: metodoAbono,
      });
      toast.success("Abono registrado");
      setAbonando(null);
    } catch {
      toast.error("No se pudo registrar el abono");
    }
  }

  return (
    <LudaCard className="space-y-4 p-5">
      <h3 className="flex items-center gap-2 font-bold text-luda-gris">
        <Package className="h-4 w-4 text-luda-lila-dark" /> Paquetes de sesiones
      </h3>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={sel}
          onChange={(e) => setSel(e.target.value)}
          className="h-9 w-auto text-xs"
        >
          <option value="">Elegir paquete…</option>
          {catalogo.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre} · {p.num_sesiones} sesiones · {mx(p.precio)}
            </option>
          ))}
        </Select>
        <Button size="sm" onClick={onAsignar} disabled={!sel || asignar.isPending}>
          <Plus className="h-4 w-4" /> Asignar
        </Button>
      </div>

      {asignados.length === 0 ? (
        <p className="text-sm text-luda-gris-light">
          Este paciente no tiene paquetes asignados.
        </p>
      ) : (
        <div className="space-y-2">
          {asignados.map((pp) => {
            const restantes = pp.sesiones_totales - pp.sesiones_usadas;
            const abierto = verAbonos === pp.id;
            return (
              <div key={pp.id} className="rounded-xl bg-luda-fondo p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-luda-gris">{pp.nombre}</p>
                    <p className="text-xs text-luda-gris-light">
                      Paquete de {pp.sesiones_totales} sesiones · Precio{" "}
                      {mx(Number(pp.precio_total))} · Abonado {mx(pp.abonado)}
                      {pp.fecha ? ` · ${fechaCorta(`${pp.fecha}T12:00:00`)}` : ""}
                    </p>
                    {pp.notas && (
                      <p className="mt-0.5 text-xs italic text-luda-gris-light">
                        {pp.notas}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pp.saldo <= 0
                        ? "bg-green-50 text-green-700"
                        : "bg-yellow-50 text-yellow-700"
                    }`}
                  >
                    {pp.saldo <= 0 ? "Liquidado" : `Saldo ${mx(pp.saldo)}`}
                  </span>
                </div>

                <div className="mt-2 rounded-lg bg-white/70 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-luda-gris">
                      Sesiones tomadas: {pp.sesiones_usadas} de{" "}
                      {pp.sesiones_totales}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        restantes > 0
                          ? "bg-luda-lila-light text-luda-lila-dark"
                          : "bg-gray-100 text-luda-gris-light"
                      }`}
                    >
                      {restantes > 0
                        ? `Le quedan ${restantes}`
                        : "Sin sesiones disponibles"}
                    </span>
                  </div>
                  <BarraAvance
                    className="mt-2"
                    valor={(pp.sesiones_usadas / pp.sesiones_totales) * 100}
                  />
                  <p className="mt-2 text-xs text-luda-gris-light">
                    Cada vez que el paciente asiste, marca la sesión: se
                    descuenta una del paquete.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      disabled={restantes <= 0 || usar.isPending}
                      onClick={() => onUsar(pp)}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Marcar sesión tomada
                    </Button>
                    {pp.sesiones_usadas > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={devolver.isPending}
                        onClick={() => onDevolver(pp)}
                      >
                        <Undo2 className="h-4 w-4" /> Quitar una tomada
                      </Button>
                    )}
                    {pp.sesiones_usadas > 0 && (
                      <span className="text-xs text-luda-gris-light">
                        (si la marcaste por error)
                      </span>
                    )}
                  </div>
                  {restantes <= 0 && (
                    <p className="mt-2 text-xs font-semibold text-luda-lila-dark">
                      Ya se tomaron todas las sesiones. Para agregar más, abre
                      Editar y sube las “sesiones totales”.
                    </p>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {pp.saldo > 0 && (
                    <Button size="sm" variant="outline" onClick={() => abrirAbono(pp)}>
                      <Wallet className="h-4 w-4" /> Registrar abono
                    </Button>
                  )}
                  {pp.abonado > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setVerAbonos(abierto ? null : pp.id)}
                    >
                      {abierto ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                      Ver abonos ({mx(pp.abonado)})
                    </Button>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      onClick={() => setEditando(pp)}
                      aria-label="Editar paquete"
                      title="Cambiar sesiones, precio, fecha y notas"
                      className="rounded-lg p-2 text-luda-gris-light hover:bg-luda-lila-light hover:text-luda-lila-dark"
                    >
                      <PencilLine className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onEliminar(pp)}
                      aria-label="Eliminar paquete"
                      className="rounded-lg p-2 text-luda-gris-light hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {abierto && <ListaAbonos pacienteId={paciente.id} paquete={pp} />}
              </div>
            );
          })}
        </div>
      )}

      {editando && (
        <ModalEditarPaquete
          pacienteId={paciente.id}
          paquete={editando}
          onCerrar={() => setEditando(null)}
        />
      )}

      {abonando && (
        <Modal
          abierto
          onCerrar={() => setAbonando(null)}
          titulo="Registrar abono"
          className="max-w-sm"
        >
          <form onSubmit={confirmarAbono} className="space-y-4">
            <p className="text-sm text-luda-gris-light">
              {abonando.nombre} · Saldo {mx(abonando.saldo)}
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="monto-abono">Monto del abono</Label>
              <Input
                id="monto-abono"
                type="number"
                min="0"
                step="0.01"
                autoFocus
                value={montoAbono}
                onChange={(e) => setMontoAbono(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="metodo-abono">Método de pago</Label>
              <Select
                id="metodo-abono"
                value={metodoAbono}
                onChange={(e) => setMetodoAbono(e.target.value as MetodoPago)}
              >
                {METODO_PAGO_OPCIONES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setAbonando(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={abonar.isPending}>
                {abonar.isPending ? "Guardando…" : "Registrar"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </LudaCard>
  );
}

/** Abonos del paquete, con opción de borrar uno mal capturado. */
function ListaAbonos({
  pacienteId,
  paquete,
}: {
  pacienteId: string;
  paquete: PaquetePaciente;
}) {
  const { data: abonos = [], isLoading } = useAbonosPaquete(paquete.id);
  const eliminar = useEliminarAbono(pacienteId);
  const confirmar = useConfirm();

  async function borrar(abono: Abono) {
    const ok = await confirmar({
      titulo: "Eliminar abono",
      mensaje: `¿Eliminar el abono de ${mx(Number(abono.monto))}? El saldo del paquete se recalcula solo.`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(abono);
      toast.success("Abono eliminado");
    } catch {
      toast.error("No se pudo eliminar el abono");
    }
  }

  return (
    <div className="mt-2 space-y-1 border-t border-luda-lila/20 pt-2">
      <p className="text-xs font-bold text-luda-gris">
        Abonos registrados de este paquete
      </p>
      {isLoading && <p className="text-xs text-luda-gris-light">Cargando abonos…</p>}
      {abonos.map((a) => (
        <div key={a.id} className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-luda-gris">{mx(Number(a.monto))}</span>
          <span className="text-luda-gris-light">{metodoLabel(a.metodo_pago)}</span>
          <span className="text-luda-gris-light">{fechaCorta(a.fecha)}</span>
          <button
            onClick={() => borrar(a)}
            aria-label="Eliminar abono"
            className="ml-auto rounded-lg p-1.5 text-luda-gris-light hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Edición completa del paquete asignado. */
function ModalEditarPaquete({
  pacienteId,
  paquete,
  onCerrar,
}: {
  pacienteId: string;
  paquete: PaquetePaciente;
  onCerrar: () => void;
}) {
  const actualizar = useActualizarPaquetePaciente(pacienteId);
  const [nombre, setNombre] = useState(paquete.nombre);
  const [totales, setTotales] = useState(String(paquete.sesiones_totales));
  const [usadas, setUsadas] = useState(String(paquete.sesiones_usadas));
  const [precio, setPrecio] = useState(String(Number(paquete.precio_total)));
  const [fecha, setFecha] = useState(paquete.fecha ?? "");
  const [notas, setNotas] = useState(paquete.notas ?? "");

  const nTotales = Number(totales);
  const nUsadas = Number(usadas);
  const nPrecio = Number(precio);
  const disponibles = nTotales - nUsadas;
  const saldoNuevo = nPrecio - paquete.abonado;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      toast.error("El paquete necesita un nombre");
      return;
    }
    if (!Number.isInteger(nTotales) || nTotales < 1) {
      toast.error("Las sesiones totales deben ser un número mayor a 0");
      return;
    }
    if (!Number.isInteger(nUsadas) || nUsadas < 0) {
      toast.error("Las sesiones usadas no pueden ser negativas");
      return;
    }
    if (nUsadas > nTotales) {
      toast.error("Las sesiones usadas no pueden ser más que el total");
      return;
    }
    if (!Number.isFinite(nPrecio) || nPrecio < 0) {
      toast.error("Precio inválido");
      return;
    }
    try {
      await actualizar.mutateAsync({
        id: paquete.id,
        nombre: nombre.trim(),
        sesiones_totales: nTotales,
        sesiones_usadas: nUsadas,
        precio_total: nPrecio,
        fecha: fecha || null,
        notas: notas.trim() || null,
      });
      toast.success("Paquete actualizado");
      onCerrar();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "No se pudo actualizar el paquete",
      );
    }
  }

  return (
    <Modal abierto onCerrar={onCerrar} titulo="Editar paquete" className="max-w-lg">
      <form onSubmit={guardar} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="pq-nombre">Nombre del paquete</Label>
          <Input
            id="pq-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pq-totales">Sesiones totales</Label>
            <Input
              id="pq-totales"
              type="number"
              min="1"
              step="1"
              value={totales}
              onChange={(e) => setTotales(e.target.value)}
            />
            <p className="text-xs text-luda-gris-light">
              Súbelo para agregar más sesiones al paquete.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pq-usadas">Sesiones ya tomadas</Label>
            <Input
              id="pq-usadas"
              type="number"
              min="0"
              step="1"
              value={usadas}
              onChange={(e) => setUsadas(e.target.value)}
            />
            <p className="text-xs text-luda-gris-light">
              {Number.isFinite(disponibles)
                ? `Le quedarían ${disponibles} por tomar.`
                : "Escribe un número válido."}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pq-precio">Precio total</Label>
            <Input
              id="pq-precio"
              type="number"
              min="0"
              step="0.01"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pq-fecha">Fecha del paquete</Label>
            <Input
              id="pq-fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>
        </div>

        <p className="rounded-xl bg-luda-lila-light/50 p-3 text-xs text-luda-gris">
          Ya abonado: <span className="font-semibold">{mx(paquete.abonado)}</span> ·
          con este precio el saldo quedaría en{" "}
          <span className="font-semibold">
            {mx(Number.isFinite(saldoNuevo) ? saldoNuevo : 0)}
          </span>
          {saldoNuevo < 0 && " (a favor del paciente)"}
        </p>

        <div className="space-y-1.5">
          <Label htmlFor="pq-notas">Notas</Label>
          <Textarea
            id="pq-notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Ej. Paquete con descuento por hermanos, vence en diciembre…"
            className="min-h-[70px]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={actualizar.isPending}>
            {actualizar.isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
