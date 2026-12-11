import { cuerpoInforme, pieInforme } from "@/lib/informe/cuerpo";
import type { SeccionInforme } from "@/lib/informe/plantilla";
import {
  MARCA,
  abrirDocumentoMembretado,
  type ConfigMembrete,
} from "@/lib/print-membrete";
import { portadaHtml, type DatosPortada } from "@/lib/print-portada";

/**
 * Estilos del informe. Cada bloque (título, párrafo, lista, tabla) se imprime
 * como elemento suelto, sin envolverlo en un contenedor, para que el
 * paginador pueda repartirlo entre hojas sin cortar el texto.
 */
const CSS = `
  .inf-toc{margin:4px 0 14px;padding:10px 14px 8px;background:rgba(237,224,248,.5);
           border-left:3px solid ${MARCA.lilaDark};border-radius:0 8px 8px 0;break-inside:avoid}
  .inf-toc-t{margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.2px;
             text-transform:uppercase;color:${MARCA.tinta}}
  .inf-toc ol{list-style:none;margin:0;padding:0}
  .inf-toc li{display:flex;align-items:baseline;gap:6px;font-size:11px;line-height:1.7;color:#4a4a5a}
  .inf-toc .n{width:16px;color:${MARCA.lilaDark};font-weight:700}
  .inf-toc .pt{flex:1;border-bottom:1px dotted #b9a6d3;transform:translateY(-3px);min-width:12px}
  .inf-toc .pg{min-width:14px;text-align:right;font-weight:600;color:${MARCA.tinta}}

  h2.inf-h2{display:flex;align-items:center;gap:8px;margin:18px 0 7px;padding:0 0 4px;
            font-size:13.5px;text-transform:none;letter-spacing:0;color:${MARCA.tinta};
            border-bottom:1.5px solid ${MARCA.lila}}
  h2.inf-h2 .inf-n{display:inline-flex;align-items:center;justify-content:center;flex:none;
                   width:20px;height:20px;border-radius:50%;background:${MARCA.lilaDark};
                   color:#fff;font-size:10.5px;font-weight:700}
  h3.inf-h3{margin:11px 0 4px;font-size:12px;color:${MARCA.lilaDark}}
  h3.inf-h3 .inf-sn{margin-right:5px;color:#8b7fa0;font-weight:600}

  p.inf-p{margin:0 0 7px;font-size:11.5px;line-height:1.6;text-align:justify;color:#3d3d3d}
  ul.inf-ul{margin:0 0 7px;padding-left:18px}
  ul.inf-ul li{font-size:11.5px;line-height:1.55;margin-bottom:3px;text-align:justify}
  ul.inf-ul li::marker{color:${MARCA.lilaDark}}

  .inf-caja{margin:0 0 8px;padding:9px 13px 4px;background:rgba(237,224,248,.55);
            border-left:3px solid ${MARCA.lilaDark};border-radius:0 8px 8px 0}
  .inf-caja p.inf-p:last-child,.inf-caja ul.inf-ul:last-child{margin-bottom:5px}

  table.inf-tabla{margin:4px 0 9px;font-size:11px;break-inside:avoid}
  table.inf-tabla th,table.inf-tabla td{padding:5px 8px;border:1px solid #e2d9ee}
  table.inf-tabla thead th{background:${MARCA.lilaDark};color:#fff;font-weight:600;border-color:${MARCA.lilaDark}}
  table.inf-tabla tbody tr:nth-child(even) td{background:rgba(251,249,246,.9)}
  table.inf-datos th{width:30%;background:${MARCA.lilaLight};color:${MARCA.tinta};font-weight:600}

  .inf-cierre{margin:20px 0 0;text-align:right;font-size:11px;color:#6b5f80}
  .inf-aviso{margin-top:16px;font-size:9.5px;line-height:1.5;color:#8b7fa0;text-align:center}
`;

/**
 * Informe psicopedagógico: la portada va como hoja 1 y el contenido después,
 * sobre la hoja membretada, con pie "Página X de Y" y confidencialidad.
 */
export function imprimirInforme(
  opts: {
    portada: DatosPortada;
    secciones: SeccionInforme[];
    evaluadoras: string[];
  },
  config?: ConfigMembrete,
) {
  abrirDocumentoMembretado({
    titulo: `${opts.portada.titulo} - ${opts.portada.nombre_paciente}`,
    config,
    extraCss: CSS,
    portadaHtml: portadaHtml(opts.portada, config),
    bodyHtml: cuerpoInforme(opts.secciones, opts.evaluadoras, opts.portada.fecha_informe),
    pie: pieInforme(opts.portada.nombre_paciente, opts.portada.numero_expediente),
  });
}
