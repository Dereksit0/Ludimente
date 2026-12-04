import type { SeccionInforme } from "@/lib/informe/plantilla";
import {
  abrirDocumentoMembretado,
  escMembrete as esc,
  type ConfigMembrete,
} from "@/lib/print-membrete";
import { portadaHtml, type DatosPortada } from "@/lib/print-portada";

const CSS = `
  .inf h2{margin:16px 0 6px;font-size:15px;color:#4b3a8a;border-bottom:1px solid #d9d2f0;padding-bottom:3px;break-after:avoid}
  .inf p{margin:0 0 7px;font-size:12px;line-height:1.55;text-align:justify}
  .inf ul{margin:0 0 7px;padding-left:18px}
  .inf li{font-size:12px;line-height:1.5;margin-bottom:3px;text-align:justify}
  .inf-firmas{display:flex;flex-wrap:wrap;gap:36px;margin-top:34px;break-inside:avoid}
  .inf-firma{flex:1;min-width:180px;text-align:center;font-size:11px}
  .inf-firma div{border-top:1px solid #333;padding-top:4px;margin-top:46px}
`;

/** Párrafos y viñetas ("• ", "- ") de una sección, ya escapados. */
function cuerpoSeccion(texto: string): string {
  const bloques: string[] = [];
  let viñetas: string[] = [];
  const cerrarLista = () => {
    if (viñetas.length) {
      bloques.push(`<ul>${viñetas.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`);
      viñetas = [];
    }
  };
  for (const linea of texto.split("\n")) {
    const l = linea.trim();
    if (!l) {
      cerrarLista();
      continue;
    }
    const v = /^[•\-*]\s+(.*)$/.exec(l);
    if (v) viñetas.push(v[1]);
    else {
      cerrarLista();
      bloques.push(`<p>${esc(l)}</p>`);
    }
  }
  cerrarLista();
  return bloques.join("");
}

/**
 * Informe psicopedagógico: la portada va como hoja 1 y el contenido después,
 * sobre la hoja membretada. Las secciones vacías no se imprimen.
 */
export function imprimirInforme(
  opts: {
    portada: DatosPortada;
    secciones: SeccionInforme[];
    evaluadoras: string[];
  },
  config?: ConfigMembrete,
) {
  const cuerpo = opts.secciones
    .filter((s) => s.texto.trim())
    .map((s) => `<section><h2>${esc(s.titulo)}</h2>${cuerpoSeccion(s.texto)}</section>`)
    .join("");

  const firmantes = opts.evaluadoras.map((e) => e.trim()).filter(Boolean);
  const firmas = `<div class="inf-firmas">${(firmantes.length ? firmantes : [""])
    .map((n) => `<div class="inf-firma"><div>${esc(n) || "&nbsp;"}<br>Evaluadora(o)</div></div>`)
    .join("")}</div>`;

  abrirDocumentoMembretado({
    titulo: `${opts.portada.titulo} - ${opts.portada.nombre_paciente}`,
    config,
    extraCss: CSS,
    portadaHtml: portadaHtml(opts.portada, config),
    bodyHtml: `<div class="inf">${cuerpo}${firmas}</div>`,
  });
}
