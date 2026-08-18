import { METODO_PAGO_OPCIONES } from "@/lib/catalogos";
import {
  abrirDocumentoMembretado,
  escMembrete as esc,
  fechaLarga,
  type ConfigMembrete,
} from "@/lib/print-membrete";

/**
 * Lo mínimo que necesita un recibo. Así lo puede imprimir tanto el
 * expediente (fila completa de `pagos`) como el portal de padres, que
 * solo recibe los campos publicables del cobro.
 */
export interface PagoRecibo {
  id: string;
  concepto: string;
  monto: number;
  descuento: number | null;
  monto_final: number | null;
  metodo_pago: string;
  referencia: string | null;
  fecha_pago: string | null;
  created_at: string;
}

const mx = (n: number) =>
  `$${Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2 })}`;

const metodoLabel = (v: string) =>
  METODO_PAGO_OPCIONES.find((m) => m.value === v)?.label ?? v;

/** Abre una ventana imprimible (Guardar como PDF) con el recibo membretado. */
export function imprimirRecibo(
  pago: PagoRecibo,
  pacienteNombre: string,
  config?: ConfigMembrete,
) {
  const folio = `REC-${pago.id.slice(0, 8).toUpperCase()}`;
  const fecha = pago.fecha_pago
    ? fechaLarga(pago.fecha_pago)
    : fechaLarga(new Date(pago.created_at));

  const body = `
  <p class="lm-doc-title">Recibo de pago</p>
  <p class="lm-doc-sub">Folio ${esc(folio)} · ${esc(fecha)}</p>

  <div class="lm-meta">
    <span><strong>Recibí de:</strong> ${esc(pacienteNombre)}</span>
    <span><strong>Forma de pago:</strong> ${esc(metodoLabel(pago.metodo_pago))}</span>
    ${pago.referencia ? `<span><strong>Referencia:</strong> ${esc(pago.referencia)}</span>` : ""}
  </div>

  <h2>Concepto</h2>
  <table style="max-width:520px">
    <tbody>
      <tr><td>${esc(pago.concepto)}</td><td class="right">${mx(pago.monto)}</td></tr>
      ${
        Number(pago.descuento) > 0
          ? `<tr><td>Descuento</td><td class="right">- ${mx(pago.descuento ?? 0)}</td></tr>`
          : ""
      }
      <tr><th>Total</th><th class="right">${mx(pago.monto_final ?? 0)}</th></tr>
    </tbody>
  </table>

  <div class="lm-firma">Recibió · Nombre y firma</div>
  <p class="lm-nota">Gracias por su confianza.</p>`;

  abrirDocumentoMembretado({
    titulo: `Recibo ${folio}`,
    bodyHtml: body,
    config,
  });
}
