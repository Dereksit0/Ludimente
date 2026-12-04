import {
  PASOS,
  etiqueta,
  valorLegible,
  type DatosEntrevista,
  type Sexo,
} from "@/lib/entrevista/esquema";
import {
  abrirDocumentoMembretado,
  escMembrete as esc,
  type ConfigMembrete,
} from "@/lib/print-membrete";

const CSS = `
  .ent-paso{break-inside:auto;margin:0 0 14px}
  .ent-paso h2{margin:14px 0 6px;font-size:15px;color:#4b3a8a;border-bottom:1px solid #d9d2f0;padding-bottom:3px}
  .ent-sec{margin:10px 0 4px;font-size:12px;font-weight:700;color:#4b3a8a;text-transform:uppercase;letter-spacing:.04em}
  .ent-fila{display:flex;gap:8px;margin:0 0 4px;font-size:12px;line-height:1.45;break-inside:avoid}
  .ent-fila b{flex:0 0 42%;font-weight:600;color:#555}
  .ent-fila span{flex:1}
  .ent-firmas{display:flex;gap:40px;margin-top:28px;break-inside:avoid}
  .ent-firma{flex:1;text-align:center;font-size:11px}
  .ent-firma img{max-height:70px;display:block;margin:0 auto}
  .ent-firma .ent-linea{border-top:1px solid #333;margin-top:6px;padding-top:4px}
`;

/** Entrevista inicial llena, sobre la hoja membretada. Solo imprime lo respondido. */
export function imprimirEntrevista(
  opts: {
    nombrePaciente: string;
    sexo: Sexo;
    datos: DatosEntrevista;
    firma?: string | null;
  },
  config?: ConfigMembrete,
) {
  const { datos, sexo } = opts;

  const pasos = PASOS.map((paso) => {
    let html = "";
    let seccionPendiente = "";
    for (const c of paso.campos) {
      if (c.tipo === "seccion") {
        seccionPendiente = `<p class="ent-sec">${esc(etiqueta(c.label, sexo))}</p>`;
        continue;
      }
      const v = valorLegible(c, datos);
      if (!v) continue;
      if (seccionPendiente) {
        html += seccionPendiente;
        seccionPendiente = "";
      }
      html += `<div class="ent-fila"><b>${esc(etiqueta(c.label, sexo))}</b><span>${esc(v)}</span></div>`;
    }
    return html
      ? `<section class="ent-paso"><h2>${esc(paso.titulo)}</h2>${html}</section>`
      : "";
  }).join("");

  const informante = typeof datos.informante === "string" ? datos.informante : "";
  const aplico = typeof datos.aplico === "string" ? datos.aplico : "";
  const firmas = `<div class="ent-firmas">
    <div class="ent-firma"><div style="height:70px"></div>
      <div class="ent-linea">${esc(aplico) || "&nbsp;"}<br>Aplicó</div></div>
    <div class="ent-firma">${
      opts.firma ? `<img src="${esc(opts.firma)}" alt="Firma">` : `<div style="height:70px"></div>`
    }<div class="ent-linea">${esc(informante) || "&nbsp;"}<br>Madre, padre o tutor</div></div>
  </div>`;

  abrirDocumentoMembretado({
    titulo: `Entrevista a padres de familia — ${opts.nombrePaciente}`,
    config,
    extraCss: CSS,
    bodyHtml: `<h1 style="font-size:18px;margin:0 0 2px">Entrevista a padres de familia</h1>
      <p style="margin:0 0 8px;font-size:12px;color:#666">${esc(opts.nombrePaciente)}</p>
      ${pasos}${firmas}`,
  });
}
