"use client";

import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  CheckCircle2,
  HandCoins,
  Loader2,
  PencilLine,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Campo } from "@/components/pacientes/form-nuevo-paciente/campo";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LudaCard } from "@/components/ui/luda-card";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useActualizarPago,
  useCrearPago,
  useEliminarPago,
  useMarcarPagoPagado,
  usePagosPaciente,
  type Pago,
} from "@/hooks/use-pagos";
import { useConfiguracion } from "@/hooks/use-configuracion";
import type { PacienteDetalle } from "@/hooks/use-pacientes";
import {
  CONCEPTOS_EXTRA,
  ESTATUS_PAGO_OPCIONES,
  METODO_PAGO_OPCIONES,
} from "@/lib/catalogos";
import { usePaquetesPaciente } from "@/hooks/use-paquetes";
import { periodoDe } from "@/lib/paquetes";
import { imprimirRecibo } from "@/lib/print-recibo";
import { pagoSchema, type PagoInput } from "@/lib/validations/pago.schema";
import { ESTATUS_PAGO_CLASES, ESTATUS_PAGO_LABEL } from "@/types/app.types";
import type { MetodoPago } from "@/types/database.types";
import { fechaLocal, hoyISO } from "@/lib/fechas";

const mx = (n: number) =>
  `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

const metodoLabel = (v: string) =>
  METODO_PAGO_OPCIONES.find((m) => m.value === v)?.label ?? v;

const hoy = () => hoyISO();

const diaMes = (iso: string) =>
  format(fechaLocal(iso), "d MMM yyyy", { locale: es });

const fechaLegible = (iso: string | null) =>
  iso ? format(new Date(iso), "d 'de' MMMM yyyy", { locale: es }) : null;

function PagoForm({
  pacienteId,
  inicial,
  guardando,
  textoBoton,
  onGuardar,
}: {
  pacienteId: string;
  inicial?: Pago;
  guardando: boolean;
  textoBoton: string;
  onGuardar: (v: PagoInput) => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PagoInput>({
    resolver: zodResolver(pagoSchema),
    defaultValues: inicial
      ? {
          concepto: inicial.concepto,
          paquete_paciente_id: inicial.paquete_paciente_id ?? "",
          monto: Number(inicial.monto),
          descuento: Number(inicial.descuento ?? 0),
          metodo_pago: inicial.metodo_pago,
          estatus: inicial.estatus,
          fecha_pago: inicial.fecha_pago
            ? inicial.fecha_pago.slice(0, 10)
            : hoy(),
          referencia: inicial.referencia ?? "",
          notas: inicial.notas ?? "",
        }
      : {
          concepto: "",
          paquete_paciente_id: "",
          monto: 0,
          descuento: 0,
          metodo_pago: "efectivo",
          estatus: "pagado",
          fecha_pago: hoy(),
        },
  });

  const { data: paquetes = [], isLoading: cargandoPaquetes } =
    usePaquetesPaciente(pacienteId);

  const opciones = paquetes.map((pp) => {
    const { inicio, fin } = periodoDe(pp);
    return {
      id: pp.id,
      concepto: `${pp.nombre} (${diaMes(inicio)} al ${diaMes(fin)})`,
      precio: Number(pp.precio_total),
      saldo: pp.saldo,
    };
  });
  const paqueteId = watch("paquete_paciente_id") ?? "";
  const concepto = watch("concepto");
  const esExtra = (CONCEPTOS_EXTRA as readonly string[]).includes(concepto);
  // Un cobro ya guardado conserva su concepto aunque no esté en la lista.
  const conceptoPrevio =
    inicial &&
    !inicial.paquete_paciente_id &&
    !(CONCEPTOS_EXTRA as readonly string[]).includes(inicial.concepto)
      ? inicial.concepto
      : null;
  const seleccion = paqueteId
    ? `paquete:${paqueteId}`
    : concepto
      ? `concepto:${concepto}`
      : "";

  function elegir(valor: string) {
    const paquete = opciones.find((o) => valor === `paquete:${o.id}`);
    setValue("paquete_paciente_id", paquete?.id ?? "");
    setValue(
      "concepto",
      paquete ? paquete.concepto : valor.replace(/^concepto:/, ""),
      { shouldValidate: true },
    );
    if (paquete) {
      setValue("monto", paquete.saldo > 0 ? paquete.saldo : paquete.precio);
    }
  }

  function guardar(v: PagoInput) {
    const paquete = opciones.find((o) => o.id === v.paquete_paciente_id);
    if (paquete && v.estatus === "pagado") {
      // Al editar, lo que este cobro ya abonó vuelve a estar disponible.
      const yaAbonado =
        inicial?.estatus === "pagado" &&
        inicial.paquete_paciente_id === paquete.id
          ? Number(inicial.monto_final ?? 0)
          : 0;
      const disponible = Math.max(paquete.saldo + yaAbonado, 0);
      if (v.monto - v.descuento > disponible + 0.005) {
        toast.error(`Ese paquete solo tiene ${mx(disponible)} de saldo`);
        return;
      }
    }
    onGuardar(v);
  }

  return (
    <form onSubmit={handleSubmit(guardar)} className="space-y-4">
      <Campo
        label="Paquete o concepto"
        htmlFor="cobro-paquete"
        requerido
        error={errors.concepto?.message}
      >
        <Select
          id="cobro-paquete"
          value={cargandoPaquetes ? "" : seleccion}
          disabled={cargandoPaquetes}
          onChange={(e) => elegir(e.target.value)}
        >
          <option value="">
            {cargandoPaquetes ? "Cargando paquetes…" : "Elegir…"}
          </option>
          {opciones.length > 0 && (
            <optgroup label="Paquetes del paciente">
              {opciones.map((o) => (
                <option key={o.id} value={`paquete:${o.id}`}>
                  {o.concepto} ·{" "}
                  {o.saldo > 0 ? `Saldo ${mx(o.saldo)}` : "Liquidado"}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Cursos">
            {CONCEPTOS_EXTRA.map((c) => (
              <option key={c} value={`concepto:${c}`}>
                {c}
              </option>
            ))}
          </optgroup>
          {conceptoPrevio && (
            <option value={`concepto:${conceptoPrevio}`}>
              {conceptoPrevio}
            </option>
          )}
        </Select>
        {paqueteId && (
          <p className="text-xs text-luda-gris-light">
            Al quedar como pagado, se abona al saldo de este paquete.
          </p>
        )}
        {!cargandoPaquetes && opciones.length === 0 && !esExtra && (
          <p className="text-xs text-luda-gris-light">
            Este paciente no tiene paquetes. Puedes asignarle uno en la pestaña{" "}
            <span className="font-semibold">Paquetes</span>.
          </p>
        )}
      </Campo>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Monto" requerido error={errors.monto?.message}>
          <Input type="number" step="0.01" {...register("monto")} />
        </Campo>
        <Campo
          label="Descuento (si aplica)"
          error={errors.descuento?.message}
        >
          <Input type="number" step="0.01" {...register("descuento")} />
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="¿Ya pagó?" error={errors.estatus?.message}>
          <Select {...register("estatus")}>
            {ESTATUS_PAGO_OPCIONES.map((e) => (
              <option key={e.value} value={e.value}>
                {e.value === "pagado"
                  ? "Sí, ya pagó"
                  : e.value === "pendiente"
                    ? "No, queda pendiente"
                    : e.label}
              </option>
            ))}
          </Select>
        </Campo>
        <Campo label="¿Cómo pagó?" error={errors.metodo_pago?.message}>
          <Select {...register("metodo_pago")}>
            {METODO_PAGO_OPCIONES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Fecha del pago">
          <Input type="date" {...register("fecha_pago")} />
        </Campo>
        <Campo label="Referencia (transferencia, folio…)">
          <Input {...register("referencia")} />
        </Campo>
      </div>

      <Campo label="Notas para el equipo">
        <Textarea {...register("notas")} />
      </Campo>

      <Button type="submit" className="w-full" disabled={guardando}>
        {guardando ? (
          <>
            <Loader2 className="animate-spin" /> Guardando…
          </>
        ) : (
          textoBoton
        )}
      </Button>
    </form>
  );
}

/** Renglón de un cobro, con las acciones que aplican según su estatus. */
function FilaPago({
  pago,
  nombrePaciente,
  onCobrar,
  onEditar,
  onBorrar,
  config,
}: {
  pago: Pago;
  nombrePaciente: string;
  onCobrar: (p: Pago) => void;
  onEditar: (p: Pago) => void;
  onBorrar: (p: Pago) => void;
  config: Parameters<typeof imprimirRecibo>[2];
}) {
  const fecha = fechaLegible(pago.fecha_pago);
  const pendiente = pago.estatus === "pendiente";

  return (
    <LudaCard className="flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-luda-gris">{pago.concepto}</p>
        <p className="text-xs text-luda-gris-light">
          {pendiente
            ? "Sin pagar"
            : `Pagado ${fecha ?? "sin fecha"} · ${metodoLabel(pago.metodo_pago)}`}
          {Number(pago.descuento) > 0
            ? ` · Descuento ${mx(Number(pago.descuento))}`
            : ""}
          {pago.referencia ? ` · Ref. ${pago.referencia}` : ""}
        </p>
        {pago.notas && (
          <p className="mt-0.5 text-xs italic text-luda-gris-light">
            {pago.notas}
          </p>
        )}
      </div>

      <div className="text-right">
        <p className="text-sm font-bold text-luda-gris">
          {mx(Number(pago.monto_final ?? 0))}
        </p>
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            ESTATUS_PAGO_CLASES[pago.estatus]
          }`}
        >
          {ESTATUS_PAGO_LABEL[pago.estatus]}
        </span>
      </div>

      {pendiente && (
        <Button size="sm" onClick={() => onCobrar(pago)}>
          <CheckCircle2 className="h-4 w-4" /> Ya pagó
        </Button>
      )}
      {pago.estatus === "pagado" && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => imprimirRecibo(pago, nombrePaciente, config)}
        >
          <Receipt className="h-4 w-4" /> Recibo
        </Button>
      )}
      <button
        type="button"
        onClick={() => onEditar(pago)}
        aria-label="Editar cobro"
        title="Cambiar concepto, monto, descuento o fecha"
        className="rounded-lg p-2 text-luda-gris-light hover:bg-luda-lila-light hover:text-luda-lila-dark"
      >
        <PencilLine className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onBorrar(pago)}
        aria-label="Eliminar cobro"
        className="rounded-lg p-2 text-luda-gris-light hover:bg-red-50 hover:text-red-500"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </LudaCard>
  );
}

export function PagosTab({ paciente }: { paciente: PacienteDetalle }) {
  const { data: pagos = [], isLoading } = usePagosPaciente(paciente.id);
  const { data: config } = useConfiguracion();
  const crear = useCrearPago(paciente.id);
  const actualizar = useActualizarPago(paciente.id);
  const marcarPagado = useMarcarPagoPagado(paciente.id);
  const eliminar = useEliminarPago(paciente.id);
  const confirmar = useConfirm();

  const [nuevo, setNuevo] = useState(false);
  const [editando, setEditando] = useState<Pago | null>(null);
  const [cobrando, setCobrando] = useState<Pago | null>(null);
  const [metodoCobro, setMetodoCobro] = useState<MetodoPago>("efectivo");
  const [fechaCobro, setFechaCobro] = useState(hoy());

  const nombrePaciente = `${paciente.nombre} ${paciente.apellido_paterno}`;

  const pendientes = pagos.filter((p) => p.estatus === "pendiente");
  const pagados = pagos.filter((p) => p.estatus === "pagado");
  const otros = pagos.filter(
    (p) => p.estatus !== "pendiente" && p.estatus !== "pagado",
  );

  const totalPorCobrar = pendientes.reduce(
    (s, p) => s + Number(p.monto_final ?? 0),
    0,
  );
  const totalPagado = pagados.reduce(
    (s, p) => s + Number(p.monto_final ?? 0),
    0,
  );

  async function guardarNuevo(v: PagoInput) {
    try {
      await crear.mutateAsync(v);
      toast.success("Cobro registrado");
      setNuevo(false);
    } catch {
      toast.error("No se pudo registrar el cobro");
    }
  }

  async function guardarEdicion(v: PagoInput) {
    if (!editando) return;
    try {
      await actualizar.mutateAsync({ id: editando.id, input: v });
      toast.success("Cobro actualizado");
      setEditando(null);
    } catch {
      toast.error("No se pudo actualizar el cobro");
    }
  }

  function abrirCobro(p: Pago) {
    setMetodoCobro((p.metodo_pago as MetodoPago) ?? "efectivo");
    setFechaCobro(hoy());
    setCobrando(p);
  }

  async function confirmarCobro(e: React.FormEvent) {
    e.preventDefault();
    if (!cobrando) return;
    try {
      await marcarPagado.mutateAsync({
        id: cobrando.id,
        metodo_pago: metodoCobro,
        fecha_pago: fechaCobro,
      });
      toast.success("Cobro marcado como pagado");
      setCobrando(null);
    } catch {
      toast.error("No se pudo marcar como pagado");
    }
  }

  async function borrar(p: Pago) {
    const ok = await confirmar({
      titulo: "Eliminar cobro",
      mensaje: `¿Eliminar “${p.concepto}” por ${mx(
        Number(p.monto_final ?? 0),
      )}? Desaparece del expediente y de cobranza.`,
      confirmar: "Eliminar",
      peligro: true,
    });
    if (!ok) return;
    try {
      await eliminar.mutateAsync(p.id);
      toast.success("Cobro eliminado");
    } catch {
      toast.error("No se pudo eliminar el cobro");
    }
  }

  return (
    <div className="space-y-4">
      <LudaCard className="space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-bold text-luda-gris">
              <HandCoins className="h-4 w-4 text-luda-lila-dark" /> Cobros de
              este paciente
            </h3>
            <p className="mt-1 text-xs text-luda-gris-light">
              Cada cita genera su cobro automáticamente. Aquí marcas cuándo la
              familia paga y puedes agregar cobros a mano. Los paquetes de
              sesiones se administran en la pestaña{" "}
              <span className="font-semibold">Paquetes</span>.
            </p>
          </div>
          <Button size="sm" onClick={() => setNuevo(true)}>
            <Plus className="h-4 w-4" /> Agregar cobro
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-yellow-50 px-4 py-3">
            <p className="text-xs font-semibold text-yellow-700">
              Falta que pague
            </p>
            <p className="text-xl font-bold text-yellow-700">
              {mx(totalPorCobrar)}
            </p>
            <p className="text-xs text-yellow-700/80">
              {pendientes.length}{" "}
              {pendientes.length === 1 ? "cobro pendiente" : "cobros pendientes"}
            </p>
          </div>
          <div className="rounded-xl bg-green-50 px-4 py-3">
            <p className="text-xs font-semibold text-green-700">Ya pagado</p>
            <p className="text-xl font-bold text-green-700">{mx(totalPagado)}</p>
            <p className="text-xs text-green-700/80">
              {pagados.length}{" "}
              {pagados.length === 1 ? "pago recibido" : "pagos recibidos"}
            </p>
          </div>
        </div>
      </LudaCard>

      {isLoading && (
        <p className="text-sm text-luda-gris-light">Cargando cobros…</p>
      )}

      {!isLoading && pagos.length === 0 && (
        <LudaCard className="p-6 text-center">
          <HandCoins className="mx-auto h-9 w-9 text-luda-lila" />
          <p className="mt-2 font-semibold text-luda-gris">
            Todavía no hay cobros
          </p>
          <p className="mt-1 text-sm text-luda-gris-light">
            Aparecerán solos cuando el paciente tenga citas, o puedes agregar
            uno con el botón <span className="font-semibold">Agregar cobro</span>
            .
          </p>
        </LudaCard>
      )}

      {pendientes.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-luda-gris">
            Falta que pague ({pendientes.length})
          </h4>
          <p className="text-xs text-luda-gris-light">
            Cuando la familia pague, toca{" "}
            <span className="font-semibold">Ya pagó</span> y elige cómo pagó.
          </p>
          {pendientes.map((p) => (
            <FilaPago
              key={p.id}
              pago={p}
              nombrePaciente={nombrePaciente}
              config={config}
              onCobrar={abrirCobro}
              onEditar={setEditando}
              onBorrar={borrar}
            />
          ))}
        </section>
      )}

      {pagados.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-luda-gris">
            Ya pagado ({pagados.length})
          </h4>
          {pagados.map((p) => (
            <FilaPago
              key={p.id}
              pago={p}
              nombrePaciente={nombrePaciente}
              config={config}
              onCobrar={abrirCobro}
              onEditar={setEditando}
              onBorrar={borrar}
            />
          ))}
        </section>
      )}

      {otros.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-luda-gris">
            Cancelados y reembolsados ({otros.length})
          </h4>
          {otros.map((p) => (
            <FilaPago
              key={p.id}
              pago={p}
              nombrePaciente={nombrePaciente}
              config={config}
              onCobrar={abrirCobro}
              onEditar={setEditando}
              onBorrar={borrar}
            />
          ))}
        </section>
      )}

      <Modal
        abierto={nuevo}
        onCerrar={() => setNuevo(false)}
        titulo="Agregar cobro"
      >
        <PagoForm
          pacienteId={paciente.id}
          guardando={crear.isPending}
          textoBoton="Guardar cobro"
          onGuardar={guardarNuevo}
        />
      </Modal>

      {editando && (
        <Modal abierto onCerrar={() => setEditando(null)} titulo="Editar cobro">
          <PagoForm
            pacienteId={paciente.id}
            inicial={editando}
            guardando={actualizar.isPending}
            textoBoton="Guardar cambios"
            onGuardar={guardarEdicion}
          />
        </Modal>
      )}

      {cobrando && (
        <Modal
          abierto
          onCerrar={() => setCobrando(null)}
          titulo="Registrar el pago"
          className="max-w-sm"
        >
          <form onSubmit={confirmarCobro} className="space-y-4">
            <p className="text-sm text-luda-gris-light">
              {cobrando.concepto} ·{" "}
              <span className="font-bold text-luda-gris">
                {mx(Number(cobrando.monto_final ?? 0))}
              </span>
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="metodo-cobro">¿Cómo pagó?</Label>
              <Select
                id="metodo-cobro"
                value={metodoCobro}
                onChange={(e) => setMetodoCobro(e.target.value as MetodoPago)}
              >
                {METODO_PAGO_OPCIONES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fecha-cobro">¿Qué día pagó?</Label>
              <Input
                id="fecha-cobro"
                type="date"
                value={fechaCobro}
                onChange={(e) => setFechaCobro(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCobrando(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={marcarPagado.isPending}>
                {marcarPagado.isPending ? "Guardando…" : "Confirmar pago"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
