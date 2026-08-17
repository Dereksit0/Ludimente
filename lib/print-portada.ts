import {
  MARCA,
  abrirDocumentoMembretado,
  escMembrete as esc,
  fechaLarga,
  tentaculoSvg,
  urlLogoOficial,
  type ConfigMembrete,
} from "@/lib/print-membrete";

/**
 * Portada del informe psicopedagógico (la carátula de la papelería de
 * Ludimente): marco lila a sangre completa, fondo de pulpitos, logotipo con
 * el slogan, título grande y el recuadro con los datos que captura la
 * terapeuta.
 *
 * Se usa de dos formas:
 *   · `imprimirPortada()` → imprime solo la portada.
 *   · `portadaHtml()` → se pasa a `abrirDocumentoMembretado({ portadaHtml })`
 *     para que sea la hoja 1 de cualquier formato o informe.
 */

export interface CampoPortada {
  etiqueta: string;
  valor: string;
}

export interface DatosPortada {
  titulo: string;
  subtitulo?: string | null;
  nombre_paciente: string;
  edad?: string | null;
  grado?: string | null;
  escuela?: string | null;
  evaluadores?: string[] | null;
  /** Fecha en formato ISO (yyyy-mm-dd). */
  fecha_informe?: string | null;
  numero_expediente?: string | null;
  campos_extra?: CampoPortada[] | null;
}

/** Pulpito diminuto para el fondo tapizado de la portada. */
function pulpitoMini(fill: string) {
  return `<g fill="${fill}">
    <ellipse cx="100" cy="82" rx="54" ry="50"/>
    <path d="M46 108 c-16 24 -20 44 -8 58 6 7 16 4 14 -6 -3 -14 -2 -30 8 -44z"/>
    <path d="M154 108 c16 24 20 44 8 58 -6 7 -16 4 -14 -6 3 -14 2 -30 -8 -44z"/>
    <path d="M74 126 c-6 22 -8 38 0 50 5 7 15 5 13 -5 -2 -12 -1 -26 5 -38z"/>
    <path d="M126 126 c6 22 8 38 0 50 -5 7 -15 5 -13 -5 2 -12 1 -26 -5 -38z"/>
    <path d="M100 130 c-5 24 -5 40 0 54 5 -14 5 -30 0 -54z"/>
  </g>`;
}

/** Fondo tapizado de pulpitos, a sangre completa. */
function patronPulpitos() {
  return `<svg class="pt-patron" width="100%" height="100%" aria-hidden="true">
    <defs>
      <pattern id="pt-pulpitos" width="64" height="64" patternUnits="userSpaceOnUse"
               patternTransform="rotate(-8)">
        <g opacity="0.3" transform="translate(12,10) scale(0.2)">
          ${pulpitoMini(MARCA.lila)}
        </g>
        <g opacity="0.22" transform="translate(44,42) scale(0.13)">
          ${pulpitoMini(MARCA.rosa)}
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="${MARCA.papel}"/>
    <rect width="100%" height="100%" fill="url(#pt-pulpitos)"/>
  </svg>`;
}

/** Filas de datos de la portada, en el orden en que las lee la familia. */
export function filasPortada(d: DatosPortada): CampoPortada[] {
  const evaluadores = (d.evaluadores ?? []).filter((e) => e.trim());
  const filas: CampoPortada[] = [
    { etiqueta: "Nombre del Paciente", valor: d.nombre_paciente },
  ];
  if (d.edad) filas.push({ etiqueta: "Edad", valor: d.edad });
  if (d.grado) filas.push({ etiqueta: "Grado", valor: d.grado });
  if (d.escuela) filas.push({ etiqueta: "Escuela", valor: d.escuela });
  if (evaluadores.length)
    filas.push({
      etiqueta: evaluadores.length > 1 ? "Evaluadores" : "Evaluadora(o)",
      valor: evaluadores.join(" / "),
    });
  if (d.numero_expediente)
    filas.push({ etiqueta: "Expediente", valor: d.numero_expediente });
  if (d.fecha_informe)
    filas.push({ etiqueta: "Fecha", valor: fechaLarga(d.fecha_informe) });
  (d.campos_extra ?? []).forEach((c) => {
    if (c.etiqueta.trim() || c.valor.trim())
      filas.push({ etiqueta: c.etiqueta, valor: c.valor });
  });
  return filas;
}

/** CSS de la portada (viaja junto al markup para no tocar el CSS del documento). */
export const PORTADA_CSS = `
  .pt-hoja .pt-patron{position:absolute;top:0;left:0}
  .pt-marco{position:absolute;top:7mm;left:7mm;right:7mm;bottom:7mm;
            border:3mm solid ${MARCA.lila};border-radius:11mm;overflow:hidden}
  .pt-marco-in{position:absolute;top:2.5mm;left:2.5mm;right:2.5mm;bottom:2.5mm;
               border:0.5mm dashed rgba(155,112,196,.5);border-radius:8mm;
               display:flex;flex-direction:column;align-items:center;
               padding:15mm 14mm 10mm;text-align:center}
  /* El logotipo oficial es cuadrado con márgenes transparentes arriba y abajo. */
  .pt-logo-img{display:block;width:66mm;height:auto;margin:-5mm 0}
  .pt-slogan{margin-top:2mm;color:${MARCA.lilaDark};font-size:11.5px;
             font-style:italic;letter-spacing:.4px}
  .pt-titulo{margin:9mm 0 0;max-width:150mm;color:${MARCA.lilaDark};font-size:38px;
             font-weight:800;line-height:1.08;letter-spacing:1px;text-transform:uppercase;
             text-shadow:-1px -1px 0 #fff,1px -1px 0 #fff,-1px 1px 0 #fff,1px 1px 0 #fff}
  .pt-subtitulo{margin:3mm 0 0;color:#7a6a90;font-size:13px;font-style:italic}
  .pt-panel{margin-top:13mm;width:100%;max-width:150mm;background:#fff;
            border:0.7mm solid ${MARCA.lila};border-radius:8mm;
            padding:9mm 10mm;box-shadow:0 2mm 6mm -2mm rgba(155,112,196,.25)}
  .pt-fila{font-size:13.5px;color:#3d3d3d;margin:3mm 0;line-height:1.45}
  .pt-fila b{color:#3d3d3d;font-weight:800}
  .pt-tentaculo{position:absolute;right:-14mm;bottom:-16mm;width:46mm;height:92mm;
                opacity:.45;transform:rotate(-14deg)}
  .pt-pie{margin-top:auto;color:${MARCA.lilaDark};font-size:9.5px;letter-spacing:.6px}
`;

/**
 * HTML de la portada: una hoja completa (`.lm-hoja`) con su propio `<style>`,
 * lista para insertarse como página 1 de cualquier documento membretado.
 */
export function portadaHtml(d: DatosPortada, config?: ConfigMembrete) {
  const filas = filasPortada(d)
    .map(
      (f) =>
        `<p class="pt-fila"><b>${esc(f.etiqueta)}:</b> ${esc(f.valor)}</p>`,
    )
    .join("");

  // Títulos cortos van una palabra por renglón (como la papelería impresa);
  // los largos se acomodan solos dentro del ancho del marco.
  const palabras = (d.titulo || "INFORME PSICOPEDAGÓGICO").trim().split(/\s+/);
  const titulo =
    palabras.length <= 3
      ? palabras.map((p) => esc(p)).join("<br>")
      : esc(palabras.join(" "));

  // El logotipo oficial ya trae el eslogan; con un logo propio se imprime
  // aparte el eslogan de Configuración.
  const logo = config?.logo_url
    ? `<img class="pt-logo-img" src="${esc(config.logo_url)}" alt="Ludimente">
       <p class="pt-slogan">${esc(config?.slogan ?? "Donde aprender es jugar")}</p>`
    : `<img class="pt-logo-img" src="${esc(urlLogoOficial())}" alt="Ludimente">`;

  return `<style>${PORTADA_CSS}</style>
  <div class="lm-hoja pt-hoja">
    ${patronPulpitos()}
    <div class="pt-marco">
      <div class="pt-marco-in">
        ${logo}
        <h1 class="pt-titulo">${titulo}</h1>
        ${d.subtitulo ? `<p class="pt-subtitulo">${esc(d.subtitulo)}</p>` : ""}
        <div class="pt-panel">${filas}</div>
        <div class="pt-tentaculo">${tentaculoSvg(MARCA.lila)}</div>
        <p class="pt-pie">${esc(config?.nombre_consultorio ?? "Ludimente")}</p>
      </div>
    </div>
  </div>`;
}

/** Abre una ventana imprimible solo con la portada. */
export function imprimirPortada(d: DatosPortada, config?: ConfigMembrete) {
  abrirDocumentoMembretado({
    titulo: `${d.titulo} - ${d.nombre_paciente}`,
    bodyHtml: "",
    config,
    portadaHtml: portadaHtml(d, config),
  });
}
