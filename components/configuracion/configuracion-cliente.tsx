"use client";

import { useState } from "react";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Loader2, Pencil, Printer, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { useAuditoria } from "@/hooks/use-auditoria";
import {
  useActualizarPaquete,
  useCatalogoPaquetes,
  useCrearPaquete,
  useEliminarPaquete,
} from "@/hooks/use-paquetes";
import { useGuardarPrecioCita, usePreciosCitas } from "@/hooks/use-precios-citas";
import { createClient } from "@/lib/supabase/client";
import { descargarCSV } from "@/lib/csv";
import { TIPO_CITA_OPCIONES } from "@/lib/catalogos";
import { imprimirHojaEjemplo } from "@/lib/print-membrete";
import { imprimirPortada } from "@/lib/print-portada";
import {
  BUCKET_MARCA,
  borrarArchivo,
  pathDeUrlPublica,
  subirArchivo,
  urlPublica,
} from "@/lib/storage";
import type { TipoCita } from "@/types/database.types";

import { UsuariosPanel } from "@/components/configuracion/usuarios-panel";
import { Campo } from "@/components/pacientes/form-nuevo-paciente/campo";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { LudaCard } from "@/components/ui/luda-card";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useConfiguracion,
  useGuardarConfiguracion,
  type Configuracion,
} from "@/hooks/use-configuracion";
import { hoyISO } from "@/lib/fechas";

/** Días de la semana como los guarda `configuracion.dias_laborales`. */
const DIAS_SEMANA = [
  { valor: "lunes", label: "Lunes" },
  { valor: "martes", label: "Martes" },
  { valor: "miercoles", label: "Miércoles" },
  { valor: "jueves", label: "Jueves" },
  { valor: "viernes", label: "Viernes" },
  { valor: "sabado", label: "Sábado" },
  { valor: "domingo", label: "Domingo" },
] as const;

function ConsultorioTab() {
  const { data: config, isLoading } = useConfiguracion();
  const guardar = useGuardarConfiguracion();

  if (isLoading) return <p className="text-sm text-luda-gris-light">Cargando…</p>;
  if (!config)
    return (
      <p className="text-sm text-luda-gris-light">
        No se encontró la configuración del consultorio.
      </p>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const cambios = {
      nombre_consultorio: String(fd.get("nombre_consultorio") ?? ""),
      slogan: String(fd.get("slogan") ?? ""),
      direccion: String(fd.get("direccion") ?? ""),
      telefono: String(fd.get("telefono") ?? ""),
      email: String(fd.get("email") ?? ""),
      sitio_web: String(fd.get("sitio_web") ?? ""),
      instagram: String(fd.get("instagram") ?? ""),
      facebook: String(fd.get("facebook") ?? ""),
      horario_inicio: String(fd.get("horario_inicio") ?? ""),
      horario_fin: String(fd.get("horario_fin") ?? ""),
      duracion_sesion_mins: Number(fd.get("duracion_sesion_mins") ?? 50),
      precio_sesion_default: Number(fd.get("precio_sesion_default") ?? 0),
      dias_laborales: fd.getAll("dias_laborales").map(String),
    };
    try {
      await guardar.mutateAsync({ id: config!.id, cambios });
      toast.success("Configuración guardada");
    } catch {
      toast.error("No se pudo guardar");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-6">
        <LudaCard className="space-y-4 p-5">
          <h3 className="font-bold text-luda-gris">Datos del consultorio</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo label="Nombre">
              <Input name="nombre_consultorio" defaultValue={config.nombre_consultorio ?? ""} />
            </Campo>
            <Campo label="Slogan">
              <Input name="slogan" defaultValue={config.slogan ?? ""} />
            </Campo>
            <Campo label="Dirección" className="sm:col-span-2">
              <Input name="direccion" defaultValue={config.direccion ?? ""} />
            </Campo>
            <Campo label="Teléfono">
              <Input name="telefono" defaultValue={config.telefono ?? ""} />
            </Campo>
            <Campo label="Correo">
              <Input name="email" defaultValue={config.email ?? ""} />
            </Campo>
            <Campo label="Sitio web">
              <Input name="sitio_web" defaultValue={config.sitio_web ?? ""} />
            </Campo>
            <Campo label="Instagram">
              <Input
                name="instagram"
                defaultValue={config.instagram ?? ""}
                placeholder="@ludimente.puebla"
              />
            </Campo>
            <Campo label="Facebook">
              <Input
                name="facebook"
                defaultValue={config.facebook ?? ""}
                placeholder="ludimente.puebla"
              />
            </Campo>
          </div>
          <p className="text-xs text-luda-gris-light">
            Estos datos son los que aparecen en la barra inferior de la hoja
            membretada de todos los documentos impresos.
          </p>
        </LudaCard>

        <LudaCard className="space-y-4 p-5">
          <h3 className="font-bold text-luda-gris">Agenda y tarifas</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Campo label="Horario inicio">
              <Input type="time" name="horario_inicio" defaultValue={config.horario_inicio ?? "09:00"} />
            </Campo>
            <Campo label="Horario fin">
              <Input type="time" name="horario_fin" defaultValue={config.horario_fin ?? "18:00"} />
            </Campo>
            <Campo label="Duración sesión (min)">
              <Input type="number" name="duracion_sesion_mins" defaultValue={config.duracion_sesion_mins ?? 50} />
            </Campo>
            <Campo label="Precio general (respaldo)">
              <Input type="number" step="0.01" name="precio_sesion_default" defaultValue={config.precio_sesion_default ?? 0} />
            </Campo>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-luda-gris">
              Días en que se atiende
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {DIAS_SEMANA.map((d) => (
                <label
                  key={d.valor}
                  className="flex cursor-pointer items-center gap-2 text-sm text-luda-gris"
                >
                  <input
                    type="checkbox"
                    name="dias_laborales"
                    value={d.valor}
                    defaultChecked={(config.dias_laborales ?? []).includes(
                      d.valor,
                    )}
                    className="h-4 w-4 accent-luda-lila"
                  />
                  {d.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-luda-gris-light">
              Solo se pueden agendar citas en los días marcados.
            </p>
          </div>

          <p className="text-xs text-luda-gris-light">
            Cada tipo de cita tiene su propia tarifa en la pestaña{" "}
            <span className="font-semibold">Tarifas</span>. Este precio general solo
            se usa como respaldo si un tipo no tiene tarifa configurada.
          </p>
        </LudaCard>

        <Button type="submit" disabled={guardar.isPending}>
          {guardar.isPending ? (
            <>
              <Loader2 className="animate-spin" /> Guardando…
            </>
          ) : (
            "Guardar cambios"
          )}
        </Button>
      </form>

      <MembreteCard config={config} />
    </div>
  );
}
/**
 * Identidad impresa: el logotipo y la hoja membretada que usan TODOS los
 * documentos. Si se suben las imágenes oficiales, se imprimen tal cual; si no,
 * el sistema dibuja el membrete y el logo de marca.
 */
function MembreteCard({ config }: { config: Configuracion }) {
  return (
    <LudaCard className="space-y-5 p-5">
      <div>
        <h3 className="font-bold text-luda-gris">Identidad impresa</h3>
        <p className="mt-1 text-xs text-luda-gris-light">
          Formatos, evaluaciones, consentimientos, reportes, recibos y portadas
          se imprimen sobre la hoja membretada de Ludimente. Sube aquí los
          archivos oficiales para que salgan idénticos a tu papelería.
        </p>
      </div>

      <ImagenMarca
        config={config}
        campo="logo_url"
        prefijo="logo"
        titulo="Logotipo"
        descripcion="Aparece en la cenefa superior de cada hoja y en la portada. Ideal: PNG con fondo transparente, cuadrado (1000 × 1000 px o más)."
        vacio="Sin archivo: se usa el pulpito dibujado por el sistema."
        clasePreview="h-28 w-28 bg-luda-lila-light/40 p-2"
      />

      <ImagenMarca
        config={config}
        campo="membrete_url"
        prefijo="membrete"
        titulo="Hoja membretada"
        descripcion="Se imprime a sangre completa como fondo de cada página. Ideal: carta completa (2550 × 3300 px, 300 dpi)."
        vacio="Sin archivo: se usa el membrete dibujado (cenefa lila con onda, logo arriba y barra de contacto abajo)."
        clasePreview="h-44 w-auto bg-white"
      />

      <div className="flex flex-wrap items-center gap-3 border-t border-luda-lila/15 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            imprimirPortada(
              {
                titulo: "INFORME PSICOPEDAGÓGICO",
                nombre_paciente: "Nombre del paciente",
                edad: "7 años",
                grado: "2° primaria",
                evaluadores: [
                  "Lic. Arely Quezada Saldaña",
                  "L.E.E. Susana Sánchez González",
                ],
                fecha_informe: hoyISO(),
                numero_expediente: "EXP-0000",
              },
              config,
            )
          }
        >
          <Printer className="h-4 w-4" /> Ver portada de ejemplo
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => imprimirHojaEjemplo(config)}
        >
          <Printer className="h-4 w-4" /> Ver hoja membretada de ejemplo
        </Button>
      </div>
      <p className="text-xs text-luda-gris-light">
        Al imprimir, deja los márgenes en{" "}
        <span className="font-semibold">Ninguno / Predeterminado</span> y activa{" "}
        <span className="font-semibold">Gráficos de fondo</span> para que el
        diseño cubra toda la hoja.
      </p>
    </LudaCard>
  );
}

/** Subida / reemplazo / borrado de una imagen de marca del consultorio. */
function ImagenMarca({
  config,
  campo,
  prefijo,
  titulo,
  descripcion,
  vacio,
  clasePreview,
}: {
  config: Configuracion;
  campo: "logo_url" | "membrete_url";
  prefijo: string;
  titulo: string;
  descripcion: string;
  vacio: string;
  clasePreview: string;
}) {
  const guardar = useGuardarConfiguracion();
  const confirmar = useConfirm();
  const [subiendo, setSubiendo] = useState(false);
  const url = config[campo];

  async function subir(archivo: File) {
    if (!archivo.type.startsWith("image/")) {
      toast.error("Sube una imagen (PNG, JPG o WEBP)");
      return;
    }
    setSubiendo(true);
    try {
      const ext = archivo.name.split(".").pop()?.toLowerCase() ?? "png";
      const path = `${prefijo}-${Date.now()}.${ext}`;
      await subirArchivo(BUCKET_MARCA, path, archivo);
      await guardar.mutateAsync({
        id: config.id,
        cambios: { [campo]: urlPublica(BUCKET_MARCA, path) },
      });
      toast.success(`${titulo} actualizado`);
    } catch {
      toast.error("No se pudo subir la imagen (revisa permisos: admin)");
    } finally {
      setSubiendo(false);
    }
  }

  async function quitar() {
    const ok = await confirmar({
      titulo: `Quitar ${titulo.toLowerCase()}`,
      mensaje:
        "Los documentos volverán a imprimirse con el diseño que dibuja el sistema. ¿Continuar?",
      confirmar: "Quitar",
      peligro: true,
    });
    if (!ok) return;
    const path = pathDeUrlPublica(BUCKET_MARCA, url);
    await guardar.mutateAsync({ id: config.id, cambios: { [campo]: null } });
    if (path) await borrarArchivo(BUCKET_MARCA, path);
    toast.success(`${titulo} quitado`);
  }

  return (
    <div className="space-y-3 rounded-xl border border-luda-lila/20 p-4">
      <div>
        <p className="text-sm font-bold text-luda-gris">{titulo}</p>
        <p className="mt-0.5 text-xs text-luda-gris-light">{descripcion}</p>
      </div>

      {url ? (
        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={titulo}
            className={`rounded-xl border border-luda-lila/25 object-contain ${clasePreview}`}
          />
          <Button type="button" variant="ghost" onClick={quitar}>
            <Trash2 className="h-4 w-4" /> Quitar
          </Button>
        </div>
      ) : (
        <p className="rounded-lg bg-luda-lila-light/40 p-2.5 text-xs text-luda-gris-light">
          {vacio}
        </p>
      )}

      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-luda-lila/40 bg-white px-4 text-xs font-semibold text-luda-gris hover:border-luda-lila hover:bg-luda-lila-light">
        <Upload className="h-4 w-4" />
        {subiendo ? "Subiendo…" : url ? "Reemplazar archivo" : "Subir archivo"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          disabled={subiendo}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void subir(f);
          }}
        />
      </label>
    </div>
  );
}

const TABLA_LABEL: Record<string, string> = {
  pacientes: "Pacientes",
  sesiones: "Sesiones",
  citas: "Citas",
  pagos: "Pagos",
  evaluaciones: "Evaluaciones",
  documentos: "Documentos",
  profiles: "Usuarios del equipo",
  paquetes: "Paquetes (catálogo)",
  paquetes_paciente: "Paquetes asignados",
  abonos: "Abonos",
  configuracion: "Configuración",
  precios_citas: "Tarifas por tipo de cita",
  planes_intervencion: "Planes de intervención",
  objetivos_intervencion: "Objetivos de intervención",
  objetivo_seguimientos: "Avances de objetivos",
  reportes_progreso: "Reportes de progreso",
  consentimientos: "Consentimientos",
  gastos: "Gastos",
  inventario_items: "Inventario",
  recursos: "Biblioteca de recursos",
  planeaciones: "Planeación semanal",
  tamizajes: "Tamizaje",
  formatos_llenados: "Formatos",
  portadas_informe: "Portadas de informe",
};
const ACCION_LABEL: Record<string, string> = {
  INSERT: "Creó",
  UPDATE: "Editó",
  DELETE: "Eliminó",
  VIEW: "Consultó",
};
const ACCION_CLASE: Record<string, string> = {
  INSERT: "bg-green-50 text-green-700",
  UPDATE: "bg-blue-50 text-blue-700",
  DELETE: "bg-red-50 text-red-600",
  VIEW: "bg-gray-50 text-gray-600",
};

const CAMPOS_IGNORADOS = new Set(["updated_at", "created_at"]);

function camposCambiados(
  antes: Record<string, unknown> | null,
  despues: Record<string, unknown> | null,
) {
  const llaves = new Set([
    ...Object.keys(antes ?? {}),
    ...Object.keys(despues ?? {}),
  ]);
  const cambios: { campo: string; antes: unknown; despues: unknown }[] = [];
  for (const llave of llaves) {
    if (CAMPOS_IGNORADOS.has(llave)) continue;
    const a = antes?.[llave];
    const d = despues?.[llave];
    if (JSON.stringify(a) !== JSON.stringify(d)) {
      cambios.push({ campo: llave, antes: a, despues: d });
    }
  }
  return cambios;
}

function valorCorto(v: unknown): string {
  if (v === null || v === undefined) return "—";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 60 ? `${s.slice(0, 60)}…` : s;
}

function AuditoriaTab() {
  const [tabla, setTabla] = useState("");
  const { data: eventos = [], isLoading } = useAuditoria({
    tabla: tabla || undefined,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Select
          value={tabla}
          onChange={(e) => setTabla(e.target.value)}
          className="h-9 w-auto text-xs"
        >
          <option value="">Todos los módulos</option>
          {Object.entries(TABLA_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        <span className="text-sm text-luda-gris-light">
          Últimos {eventos.length} eventos
        </span>
      </div>

      {isLoading && <p className="text-sm text-luda-gris-light">Cargando…</p>}
      {!isLoading && eventos.length === 0 && (
        <LudaCard className="p-6">
          <p className="text-sm text-luda-gris-light">Sin eventos registrados.</p>
        </LudaCard>
      )}

      <div className="space-y-2">
        {eventos.map((ev) => {
          const cambios =
            ev.accion === "UPDATE"
              ? camposCambiados(ev.datos_antes, ev.datos_despues)
              : [];
          return (
            <LudaCard key={ev.id} className="p-3">
              <details>
                <summary className="flex flex-wrap items-center gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      ACCION_CLASE[ev.accion] ?? "bg-gray-50 text-gray-600"
                    }`}
                  >
                    {ACCION_LABEL[ev.accion] ?? ev.accion}
                  </span>
                  <span className="text-sm font-semibold text-luda-gris">
                    {TABLA_LABEL[ev.tabla] ?? ev.tabla}
                  </span>
                  <span className="text-sm text-luda-gris-light">
                    por {ev.usuario_nombre}
                  </span>
                  {cambios.length > 0 && (
                    <span className="text-xs text-luda-lila-dark">
                      {cambios.length} campo(s) cambiado(s)
                    </span>
                  )}
                  <span className="ml-auto text-xs text-luda-gris-light">
                    {format(new Date(ev.created_at), "d 'de' MMM yyyy, HH:mm", {
                      locale: es,
                    })}
                  </span>
                </summary>

                {ev.accion === "UPDATE" && (
                  <div className="mt-3 space-y-1.5 border-t border-luda-lila/10 pt-3">
                    {cambios.length === 0 ? (
                      <p className="text-xs text-luda-gris-light">
                        Sin cambios visibles en los datos.
                      </p>
                    ) : (
                      cambios.map((c) => (
                        <div key={c.campo} className="text-xs text-luda-gris">
                          <span className="font-semibold">{c.campo}: </span>
                          <span className="text-red-600 line-through">
                            {valorCorto(c.antes)}
                          </span>{" "}
                          → <span className="text-green-700">{valorCorto(c.despues)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
                {ev.accion === "INSERT" && ev.datos_despues && (
                  <div className="mt-3 border-t border-luda-lila/10 pt-3">
                    <p className="text-xs text-luda-gris-light">
                      Registro creado con {Object.keys(ev.datos_despues).length} campos.
                    </p>
                  </div>
                )}
                {ev.accion === "DELETE" && ev.datos_antes && (
                  <div className="mt-3 border-t border-luda-lila/10 pt-3">
                    <p className="text-xs text-luda-gris-light">
                      Registro eliminado (id {ev.registro_id}).
                    </p>
                  </div>
                )}
              </details>
            </LudaCard>
          );
        })}
      </div>
    </div>
  );
}

const mxn = (n: number) =>
  `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

function PaquetesCatalogoTab() {
  const { data: paquetes = [], isLoading } = useCatalogoPaquetes(false);
  const crear = useCrearPaquete();
  const eliminar = useEliminarPaquete();
  const actualizar = useActualizarPaquete();
  const [editando, setEditando] = useState<string | null>(null);

  const [numSesiones, setNumSesiones] = useState("");
  const [precioSesion, setPrecioSesion] = useState("");
  const [descuentoPct, setDescuentoPct] = useState("");

  const subtotal = (Number(numSesiones) || 0) * (Number(precioSesion) || 0);
  const descuentoMonto = subtotal * ((Number(descuentoPct) || 0) / 100);
  const precioTotal = Math.max(subtotal - descuentoMonto, 0);

  async function onCrear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      await crear.mutateAsync({
        nombre: String(fd.get("nombre") ?? ""),
        num_sesiones: Number(numSesiones),
        precio: precioTotal,
      });
      form.reset();
      setNumSesiones("");
      setPrecioSesion("");
      setDescuentoPct("");
      toast.success("Paquete creado");
    } catch {
      toast.error("No se pudo crear el paquete");
    }
  }

  return (
    <div className="space-y-6">
      <LudaCard className="space-y-4 p-5">
        <h3 className="font-bold text-luda-gris">Nuevo paquete</h3>
        <form onSubmit={onCrear} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Campo label="Nombre" requerido className="sm:col-span-3">
            <Input name="nombre" required placeholder="Ej. Paquete 10 sesiones" />
          </Campo>
          <Campo label="N° sesiones" requerido>
            <Input
              name="num_sesiones"
              type="number"
              min={1}
              required
              value={numSesiones}
              onChange={(e) => setNumSesiones(e.target.value)}
            />
          </Campo>
          <Campo label="Precio por sesión" requerido>
            <Input
              name="precio_sesion"
              type="number"
              step="0.01"
              min={0}
              required
              value={precioSesion}
              onChange={(e) => setPrecioSesion(e.target.value)}
            />
          </Campo>
          <Campo label="Descuento (%)">
            <Input
              name="descuento_pct"
              type="number"
              step="0.01"
              min={0}
              max={100}
              placeholder="0"
              value={descuentoPct}
              onChange={(e) => setDescuentoPct(e.target.value)}
            />
          </Campo>
          <Campo label="Precio total" className="sm:col-span-2">
            <div className="flex h-9 items-center gap-2 rounded-lg border border-luda-borde bg-luda-fondo px-3 text-sm">
              <span className="font-bold text-luda-gris">{mxn(precioTotal)}</span>
              {descuentoMonto > 0 && (
                <span className="text-xs text-luda-gris-light line-through">
                  {mxn(subtotal)}
                </span>
              )}
            </div>
          </Campo>
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={crear.isPending || !numSesiones || !precioSesion}
            >
              {crear.isPending ? (
                <>
                  <Loader2 className="animate-spin" /> Creando…
                </>
              ) : (
                "Crear paquete"
              )}
            </Button>
          </div>
        </form>
      </LudaCard>

      {isLoading && <p className="text-sm text-luda-gris-light">Cargando…</p>}
      <div className="space-y-2">
        {paquetes.map((p) =>
          editando === p.id ? (
            <LudaCard key={p.id} className="p-4">
              <form
                className="grid grid-cols-1 gap-3 sm:grid-cols-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  try {
                    await actualizar.mutateAsync({
                      id: p.id,
                      nombre: String(fd.get("nombre") ?? p.nombre),
                      num_sesiones: Number(fd.get("num_sesiones") ?? p.num_sesiones),
                      precio: Number(fd.get("precio") ?? p.precio),
                    });
                    toast.success("Paquete actualizado");
                    setEditando(null);
                  } catch {
                    toast.error("No se pudo actualizar el paquete");
                  }
                }}
              >
                <Campo label="Nombre" className="sm:col-span-2">
                  <Input name="nombre" defaultValue={p.nombre} required />
                </Campo>
                <Campo label="N° sesiones">
                  <Input
                    name="num_sesiones"
                    type="number"
                    min={1}
                    defaultValue={p.num_sesiones}
                    required
                  />
                </Campo>
                <Campo label="Precio">
                  <Input
                    name="precio"
                    type="number"
                    step="0.01"
                    min={0}
                    defaultValue={p.precio}
                    required
                  />
                </Campo>
                <div className="flex items-end gap-2 sm:col-span-4">
                  <Button type="submit" size="sm" disabled={actualizar.isPending}>
                    {actualizar.isPending ? "Guardando…" : "Guardar"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditando(null)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </LudaCard>
          ) : (
            <LudaCard key={p.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="flex-1">
                <p className="text-sm font-bold text-luda-gris">
                  {p.nombre}{" "}
                  {!p.activo && (
                    <span className="text-xs font-normal text-luda-gris-light">
                      (inactivo)
                    </span>
                  )}
                </p>
                <p className="text-xs text-luda-gris-light">
                  {p.num_sesiones} sesiones · {mxn(Number(p.precio))}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditando(p.id)}
              >
                <Pencil className="h-4 w-4" /> Editar precio
              </Button>
              {p.activo && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => eliminar.mutate(p.id)}
                >
                  Desactivar
                </Button>
              )}
            </LudaCard>
          ),
        )}
      </div>
    </div>
  );
}

function TarifasCitasTab() {
  const { data: precios = [], isLoading } = usePreciosCitas();
  const guardar = useGuardarPrecioCita();
  const [valores, setValores] = useState<Record<string, number>>({});

  const precioDe = (tipo: string) => {
    if (valores[tipo] !== undefined) return valores[tipo];
    const encontrado = precios.find((p) => p.tipo === tipo);
    return encontrado ? Number(encontrado.precio) : 0;
  };

  async function guardarTodo(e: React.FormEvent) {
    e.preventDefault();
    try {
      await Promise.all(
        TIPO_CITA_OPCIONES.map((t) =>
          guardar.mutateAsync({
            tipo: t.value as TipoCita,
            precio: precioDe(t.value),
          }),
        ),
      );
      toast.success("Tarifas actualizadas");
      setValores({});
    } catch {
      toast.error("No se pudieron guardar todas las tarifas");
    }
  }

  return (
    <form onSubmit={guardarTodo} className="space-y-4">
      <LudaCard className="space-y-1 p-5">
        <h3 className="font-bold text-luda-gris">Tarifa por tipo de cita</h3>
        <p className="text-sm text-luda-gris-light">
          Pon en $0 los tipos que no se cobran (por ejemplo, las entrevistas).
        </p>
      </LudaCard>

      {isLoading && <p className="text-sm text-luda-gris-light">Cargando…</p>}

      <div className="space-y-2">
        {TIPO_CITA_OPCIONES.map((t) => (
          <LudaCard
            key={t.value}
            className="flex flex-wrap items-center justify-between gap-3 p-3"
          >
            <span className="text-sm font-semibold text-luda-gris">{t.label}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-sm text-luda-gris-light">$</span>
              <Input
                type="number"
                step="0.01"
                min={0}
                className="h-9 w-28"
                value={precioDe(t.value)}
                onChange={(e) =>
                  setValores((prev) => ({
                    ...prev,
                    [t.value]: Number(e.target.value),
                  }))
                }
              />
            </div>
          </LudaCard>
        ))}
      </div>

      <Button type="submit" disabled={guardar.isPending}>
        {guardar.isPending ? (
          <>
            <Loader2 className="animate-spin" /> Guardando…
          </>
        ) : (
          "Guardar tarifas"
        )}
      </Button>
    </form>
  );
}

function RespaldoTab() {
  const [trabajando, setTrabajando] = useState(false);

  async function exportarPacientes() {
    setTrabajando(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("pacientes")
      .select("numero_expediente, nombre, apellido_paterno, apellido_materno, fecha_nacimiento, estatus, fecha_ingreso");
    setTrabajando(false);
    descargarCSV(
      `pacientes-${hoyISO()}.csv`,
      ["Expediente", "Nombre", "Ap. paterno", "Ap. materno", "Nacimiento", "Estatus", "Ingreso"],
      (data ?? []).map((p) => [
        p.numero_expediente,
        p.nombre,
        p.apellido_paterno,
        p.apellido_materno ?? "",
        p.fecha_nacimiento,
        p.estatus,
        p.fecha_ingreso ?? "",
      ]),
    );
    toast.success("Pacientes exportados");
  }

  async function exportarPagos() {
    setTrabajando(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("pagos")
      .select("concepto, monto_final, estatus, metodo_pago, fecha_pago, created_at");
    setTrabajando(false);
    descargarCSV(
      `pagos-${hoyISO()}.csv`,
      ["Concepto", "Monto", "Estatus", "Método", "Fecha"],
      (data ?? []).map((p) => [
        p.concepto,
        Number(p.monto_final ?? 0),
        p.estatus,
        p.metodo_pago,
        (p.fecha_pago ?? p.created_at)?.slice(0, 10) ?? "",
      ]),
    );
    toast.success("Pagos exportados");
  }

  async function exportarJSON() {
    setTrabajando(true);
    const supabase = createClient();
    const [pac, pagos] = await Promise.all([
      supabase.from("pacientes").select("*"),
      supabase.from("pagos").select("*"),
    ]);
    setTrabajando(false);
    const blob = new Blob(
      [JSON.stringify({ pacientes: pac.data ?? [], pagos: pagos.data ?? [] }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo-ludimente-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Respaldo JSON generado");
  }

  return (
    <LudaCard className="space-y-4 p-5">
      <h3 className="font-bold text-luda-gris">Exportar datos</h3>
      <p className="text-sm text-luda-gris-light">
        Descarga respaldos de la información del consultorio.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={trabajando} onClick={exportarPacientes}>
          Pacientes (CSV)
        </Button>
        <Button variant="outline" disabled={trabajando} onClick={exportarPagos}>
          Pagos (CSV)
        </Button>
        <Button variant="outline" disabled={trabajando} onClick={exportarJSON}>
          Respaldo completo (JSON)
        </Button>
      </div>
    </LudaCard>
  );
}

export function ConfiguracionCliente() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="font-fredoka text-3xl text-luda-gris">Configuración</h1>
      <Tabs defaultValue="consultorio">
        <TabsList>
          <TabsTrigger value="consultorio">Consultorio</TabsTrigger>
          <TabsTrigger value="tarifas">Tarifas</TabsTrigger>
          <TabsTrigger value="usuarios">Usuarios</TabsTrigger>
          <TabsTrigger value="paquetes">Paquetes</TabsTrigger>
          <TabsTrigger value="auditoria">Auditoría</TabsTrigger>
          <TabsTrigger value="respaldo">Respaldo</TabsTrigger>
        </TabsList>
        <TabsContent value="consultorio">
          <ConsultorioTab />
        </TabsContent>
        <TabsContent value="tarifas">
          <TarifasCitasTab />
        </TabsContent>
        <TabsContent value="usuarios">
          <UsuariosPanel />
        </TabsContent>
        <TabsContent value="paquetes">
          <PaquetesCatalogoTab />
        </TabsContent>
        <TabsContent value="auditoria">
          <AuditoriaTab />
        </TabsContent>
        <TabsContent value="respaldo">
          <RespaldoTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
