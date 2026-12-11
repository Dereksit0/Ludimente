import logoOficial from "@/app/imgs/logo.png";

import type { Tables } from "@/types/database.types";

/**
 * Hoja membretada oficial de Ludimente para TODO documento imprimible
 * (formatos, consentimientos, informes, recibos,
 * reportes de progreso, portadas…).
 *
 * Cómo funciona
 * ─────────────
 * El navegador coloca mal los encabezados `position:fixed` cuando pagina, así
 * que aquí no se depende de eso: la ventana de impresión pagina el contenido
 * a mano. Cada página es un `<div class="lm-hoja">` del tamaño exacto de una
 * carta (215.9 × 279.4 mm) con:
 *
 *   · el membrete dibujado a sangre completa (cenefa lila con onda arriba,
 *     barra de contacto abajo, tentáculo en filigrana) — o la imagen de la
 *     papelería real si se subió en Configuración;
 *   · un área de contenido dentro de los márgenes seguros del membrete.
 *
 * Así el diseño cubre toda la hoja en todas las páginas, sin espacios en
 * blanco y sin que el texto se encime con la cenefa.
 */

export type ConfigMembrete =
  | Partial<
      Pick<
        Tables<"configuracion">,
        | "nombre_consultorio"
        | "slogan"
        | "direccion"
        | "telefono"
        | "email"
        | "instagram"
        | "facebook"
        | "logo_url"
        | "membrete_url"
      >
    >
  | null
  | undefined;

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;",
  );

// ── Paleta de marca (hex exactos del logotipo) ──
export const MARCA = {
  lila: "#C9A8E0",
  lilaDark: "#9B70C4",
  lilaLight: "#EDE0F8",
  rosa: "#F2B5C8",
  azul: "#A8C8E8",
  verde: "#A8E0C4",
  amarillo: "#F7D98B",
  durazno: "#F7C9A8",
  tinta: "#3F1259",
  gris: "#4A4A5A",
  papel: "#FBF9F6",
} as const;

// ── Medidas de la hoja carta y del área segura del membrete ──
export const HOJA = {
  ancho: "215.9mm",
  alto: "279.4mm",
  margenSuperior: "40mm",
  margenInferior: "23mm",
  margenLateral: "17mm",
} as const;

/**
 * Zonas útiles del logotipo oficial (`app/imgs/logo.png`, medidas sobre el
 * canal alfa del archivo): pulpito, "LUDIMENTE" y el eslogan.
 * Sirven para recortar la parte que se necesita en cada documento.
 */
export const LOGO_ZONAS = {
  /** Arriba del pulpito: todo lo anterior es transparente. */
  inicio: 0.083,
  /** Fin del texto "LUDIMENTE" (sin eslogan). */
  finWordmark: 0.845,
  /** Fin del eslogan "Donde aprender es jugar". */
  finEslogan: 0.945,
} as const;

/**
 * URL absoluta del logotipo oficial. La ventana de impresión se abre en
 * blanco y no tiene URL base, así que las rutas relativas no sirven.
 */
export function urlLogoOficial() {
  const base = typeof window === "undefined" ? null : window.location?.href;
  return base ? new URL(logoOficial.src, base).href : logoOficial.src;
}

/** Tentáculo de marca — filigrana decorativa de la hoja y la portada. */
export function tentaculoSvg(color: string = MARCA.lilaDark) {
  const cups = [
    [316, 84],
    [296, 126],
    [270, 164],
    [240, 196],
    [212, 232],
    [196, 274],
    [192, 318],
    [202, 360],
    [220, 400],
    [238, 442],
    [250, 486],
    [252, 530],
    [246, 574],
    [230, 616],
    [206, 656],
    [176, 694],
    [146, 730],
  ]
    .map(
      ([x, y]) =>
        `<g><circle cx="${x}" cy="${y}" r="17" fill="none" stroke="${color}" stroke-width="5"/>
          <circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${color}" stroke-width="4"/></g>`,
    )
    .join("");
  return `<svg viewBox="0 0 400 800" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
    <path d="M330,30 C300,150 196,196 190,320 C184,444 258,470 252,594 C246,700 176,742 120,790"
      fill="none" stroke="${color}" stroke-width="86" stroke-linecap="round"/>
    <path d="M330,30 C300,150 196,196 190,320 C184,444 258,470 252,594 C246,700 176,742 120,790"
      fill="none" stroke="#FFFFFF" stroke-width="62" stroke-linecap="round" opacity="0.55"/>
    ${cups}
  </svg>`;
}

// ── Iconos del pie (blancos, sobre la barra lila) ──
const ICONO_CORREO = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="#fff" stroke-width="2"/></svg>`;
const ICONO_TEL = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M6 3h3l2 5-2.5 1.5a12 12 0 006 6L16 13l5 2v3a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z" fill="#fff"/></svg>`;
const ICONO_IG = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.3" fill="#fff"/></svg>`;
const ICONO_FB = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#fff"/><path d="M13.6 12.4h2l.35-2.6h-2.35V8.4c0-.75.2-1.25 1.3-1.25h1.15V4.8c-.2-.03-.95-.1-1.8-.1-1.8 0-3.1 1.1-3.1 3.1v2H9.3v2.6h1.85V19h2.45z" fill="${MARCA.lilaDark}"/></svg>`;

/**
 * Logotipo de la cenefa: pulpito + "LUDIMENTE", recortando el eslogan (en el
 * lila de la cenefa no se leería). Si en Configuración se subió otro logo, se
 * usa completo tal cual.
 */
function logoHtml(config?: ConfigMembrete) {
  if (config?.logo_url) {
    return `<img class="lm-logo-propio" src="${esc(config.logo_url)}" alt="Ludimente">`;
  }
  return `<div class="lm-logo-caja">
    <img class="lm-logo-img" src="${esc(urlLogoOficial())}" alt="Ludimente">
  </div>`;
}

/** Membrete a sangre completa de una hoja: cenefa, filigrana y barra de contacto. */
export function fondoHojaHtml(config?: ConfigMembrete) {
  // Papelería propia: la imagen es el membrete completo, tal cual.
  if (config?.membrete_url) {
    return `<img class="lm-fondo-img" src="${esc(config.membrete_url)}" alt="">`;
  }

  const contacto = [
    [ICONO_CORREO, config?.email],
    [ICONO_TEL, config?.telefono],
    [ICONO_IG, config?.instagram],
    [ICONO_FB, config?.facebook],
    ["", config?.direccion],
  ]
    .filter(([, valor]) => Boolean(valor))
    .map(
      ([icono, valor]) =>
        `<span class="lm-pie-item">${icono}${esc(valor)}</span>`,
    )
    .join("");

  return `<svg class="lm-fondo-svg" viewBox="0 0 1102 1400" preserveAspectRatio="none" aria-hidden="true">
    <rect width="1102" height="1400" fill="${MARCA.papel}"/>
    <path fill="${MARCA.lila}" d="M0,0 H1102 V120 C900,178 780,198 520,191 C300,185 160,140 0,180 Z"/>
    <path fill="${MARCA.lilaDark}" d="M0,0 H1102 V98 C900,152 780,172 520,165 C300,159 160,116 0,152 Z"/>
    <rect x="0" y="1330" width="1102" height="12" fill="${MARCA.lila}"/>
    <rect x="0" y="1342" width="1102" height="58" fill="${MARCA.lilaDark}"/>
  </svg>
  <div class="lm-agua">${tentaculoSvg()}</div>
  <div class="lm-marca">${logoHtml(config)}</div>
  <div class="lm-pie">${contacto}</div>`;
}

/** CSS base compartido por todos los documentos membretados. */
export const MEMBRETE_CSS = `
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  @page{size:letter;margin:0}
  body{font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#3d3d3d;
       line-height:1.5;font-size:12.5px;background:#fff}
  #lm-fuente{display:none}

  /* ── La hoja: una página física completa ── */
  .lm-hoja{position:relative;width:${HOJA.ancho};height:${HOJA.alto};overflow:hidden;
           background:${MARCA.papel};page-break-after:always;break-after:page;
           page-break-inside:avoid;break-inside:avoid}
  .lm-hoja:last-child{page-break-after:auto;break-after:auto}
  .lm-fondo-svg,.lm-fondo-img{position:absolute;top:0;left:0;width:100%;height:100%}
  .lm-fondo-img{object-fit:cover}
  .lm-agua{position:absolute;right:0;bottom:0;width:64mm;height:118mm;opacity:.08}
  /* Logo centrado en la cenefa. Se recorta a la zona pulpito + LUDIMENTE
     (ver LOGO_ZONAS): la imagen mide 32mm de ancho, se sube 8.3% y se
     muestra el 76.2%, así que ocupa de 3mm a 27.4mm y queda dentro del
     lila (al centro la onda baja hasta ~32mm). */
  .lm-marca{position:absolute;top:3mm;left:0;right:0;text-align:center}
  .lm-logo-caja{width:32mm;height:24.4mm;margin:0 auto;overflow:hidden}
  .lm-logo-img{display:block;width:32mm;margin-top:-2.7mm}
  .lm-logo-propio{display:block;width:32mm;max-height:24mm;margin:0 auto;object-fit:contain}
  .lm-pie{position:absolute;left:0;right:0;bottom:0;height:11.6mm;
          display:flex;align-items:center;justify-content:center}
  .lm-pie-item{display:flex;align-items:center;gap:5px;color:#fff;font-size:9px;
               padding:0 11px;border-right:1px solid rgba(255,255,255,.5);white-space:nowrap}
  .lm-pie-item:last-child{border-right:0}
  .lm-numero{position:absolute;left:${HOJA.margenLateral};right:${HOJA.margenLateral};bottom:16.5mm;
             display:flex;justify-content:space-between;gap:10px;font-size:8.5px;
             color:#8b7fa0;letter-spacing:.2px}
  .lm-area{position:absolute;left:${HOJA.margenLateral};right:${HOJA.margenLateral};
           top:${HOJA.margenSuperior};bottom:${HOJA.margenInferior};overflow:hidden}

  /* ── Tipografía del documento ── */
  .lm-doc-title{margin:0 0 2px;color:${MARCA.lilaDark};font-size:16px;font-weight:700;
                text-transform:uppercase;letter-spacing:.5px;text-align:center}
  .lm-doc-sub{color:#8b7fa0;font-size:11.5px;margin:0 0 8px;text-align:center}
  h1{color:${MARCA.lilaDark};font-size:19px;margin:0 0 4px}
  h2{color:${MARCA.lilaDark};font-size:13px;border-bottom:1px solid ${MARCA.lila};
     padding-bottom:3px;margin:14px 0 6px;text-transform:uppercase;letter-spacing:.3px}
  table{width:100%;border-collapse:collapse;margin-top:6px;font-size:11.5px}
  th,td{border:1px solid #e2d9ee;padding:5px 7px;vertical-align:top}
  th{background:${MARCA.lilaLight};text-align:left;color:#5a4a72}
  .lm-meta{display:flex;flex-wrap:wrap;gap:4px 22px;font-size:11.5px;margin:8px 0 4px;
           background:rgba(237,224,248,.55);border-radius:7px;padding:7px 11px}
  .lm-firma{margin-top:34px;border-top:1px solid #8d8d9c;width:270px;text-align:center;
            padding-top:5px;font-size:11.5px}
  .lm-nota{color:#8b7fa0;font-size:10px;text-align:center;margin-top:10px}
  ul{margin:4px 0;padding-left:18px}
  p{margin:5px 0}
  .right{text-align:right}

  /* Vista en pantalla: las hojas se ven como hojas. */
  @media screen{
    body{background:#8e8e99;padding:8mm 0}
    .lm-hoja{margin:0 auto 8mm;box-shadow:0 3mm 9mm rgba(0,0,0,.28)}
  }
`;

/**
 * Script de paginación que corre dentro de la ventana de impresión: reparte el
 * contenido en hojas membretadas y manda a imprimir. Si algo falla, imprime el
 * contenido en una sola hoja en lugar de dejar la ventana vacía.
 */
function scriptPaginador(fondo: string, pie?: string) {
  // `<` se escapa para que nada escrito por el usuario cierre el <script>.
  const seguro = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
  return `
(function(){
  var FONDO = ${seguro(fondo)};
  var PIE = ${seguro(pie ?? null)};
  var doc = document.getElementById('lm-doc');
  var fuente = document.getElementById('lm-fuente');
  var area = null;

  function nuevaHoja(){
    var hoja = document.createElement('div');
    hoja.className = 'lm-hoja';
    hoja.innerHTML = FONDO;
    var a = document.createElement('div');
    a.className = 'lm-area';
    hoja.appendChild(a);
    doc.appendChild(hoja);
    return a;
  }
  function cabe(){ return area.scrollHeight <= area.clientHeight + 1; }
  function esTitulo(el){ return el && /^H[1-3]$/.test(el.tagName); }
  function divisible(el){
    return el.tagName === 'TABLE' || (el.children && el.children.length > 1);
  }

  /**
   * Pasa a una hoja nueva. Limpia envases vacíos y se lleva el encabezado que
   * quedaría huérfano al pie de la hoja anterior.
   */
  function siguienteHoja(){
    var arrastre = null;
    if (area){
      var ultimo = area.lastElementChild;
      while (ultimo && !ultimo.children.length && !ultimo.textContent.trim()){
        area.removeChild(ultimo);
        ultimo = area.lastElementChild;
      }
      if (esTitulo(ultimo)) arrastre = area.removeChild(ultimo);
    }
    area = nuevaHoja();
    if (arrastre) area.appendChild(arrastre);
  }

  /** Coloca un bloque; si no cabe, lo reparte o lo pasa a la hoja siguiente. */
  function colocar(nodo){
    if (!area) area = nuevaHoja();
    area.appendChild(nodo);
    if (cabe()) return;
    area.removeChild(nodo);
    // Se aprovecha lo que queda de la hoja partiendo el bloque.
    if (divisible(nodo)){ dividir(nodo); return; }
    siguienteHoja();
    area.appendChild(nodo);
  }

  /** Reparte los hijos de un bloque entre la hoja actual y las siguientes. */
  function dividir(nodo){
    if (nodo.tagName === 'TABLE'){ dividirTabla(nodo); return; }
    var hijos = [];
    while (nodo.firstChild) hijos.push(nodo.removeChild(nodo.firstChild));
    var envase = nodo.cloneNode(false);
    area.appendChild(envase);
    hijos.forEach(function(h){
      envase.appendChild(h);
      if (cabe()) return;
      envase.removeChild(h);
      if (!envase.children.length) area.removeChild(envase);
      siguienteHoja();
      envase = nodo.cloneNode(false);
      area.appendChild(envase);
      envase.appendChild(h);
    });
    if (envase.parentNode && !envase.children.length){
      envase.parentNode.removeChild(envase);
    }
  }

  /** Parte una tabla por renglones, repitiendo el encabezado en cada hoja. */
  function dividirTabla(tabla){
    var thead = tabla.querySelector('thead');
    var tbody = tabla.querySelector('tbody') || tabla;
    var filas = [];
    while (tbody.firstChild) filas.push(tbody.removeChild(tbody.firstChild));

    function nuevaTabla(){
      var t = tabla.cloneNode(false);
      if (thead) t.appendChild(thead.cloneNode(true));
      var cuerpo = document.createElement('tbody');
      t.appendChild(cuerpo);
      area.appendChild(t);
      return cuerpo;
    }
    var cuerpo = nuevaTabla();
    filas.forEach(function(fila){
      cuerpo.appendChild(fila);
      if (cabe()) return;
      cuerpo.removeChild(fila);
      if (!cuerpo.children.length) area.removeChild(cuerpo.parentNode);
      siguienteHoja();
      cuerpo = nuevaTabla();
      cuerpo.appendChild(fila);
    });
    if (!cuerpo.children.length && cuerpo.parentNode){
      area.removeChild(cuerpo.parentNode);
    }
  }

  try{
    var portada = document.getElementById('lm-portada');
    if (portada) doc.appendChild(portada.content.cloneNode(true));

    var bloques = [];
    fuente.childNodes.forEach(function(n){
      if (n.nodeType === 3 && !n.textContent.trim()) return;
      bloques.push(n);
    });
    bloques.forEach(function(n){ colocar(n.parentNode ? n.parentNode.removeChild(n) : n); });
  }catch(e){
    // Respaldo: todo el contenido en una hoja, sin paginar.
    if (!doc.querySelector('.lm-area')){
      var a = nuevaHoja();
      a.style.overflow = 'visible';
      a.innerHTML = fuente.innerHTML;
    }
  }

  // Pie "Página X de Y" y números de página del índice (solo si se pidió pie).
  if (PIE !== null){
    try{
      var hojas = [].slice.call(doc.querySelectorAll('.lm-hoja'));
      hojas.forEach(function(h, i){
        if (!h.querySelector('.lm-area')) return;
        var n = document.createElement('div');
        n.className = 'lm-numero';
        var izq = document.createElement('span');
        izq.textContent = PIE;
        var der = document.createElement('span');
        der.textContent = 'Página ' + (i + 1) + ' de ' + hojas.length;
        n.appendChild(izq);
        n.appendChild(der);
        h.appendChild(n);
      });
      [].forEach.call(doc.querySelectorAll('[data-toc]'), function(el){
        var hoja = el.closest('.lm-hoja');
        var dest = doc.querySelector('[data-pag="' + el.getAttribute('data-toc') + '"]');
        if (hoja && dest) dest.textContent = String(hojas.indexOf(hoja) + 1);
      });
    }catch(e){}
  }

  // Imprimir sólo cuando el logo y la hoja membretada ya cargaron.
  var imgs = [].slice.call(document.images).filter(function(i){ return !i.complete; });
  if (!imgs.length){ window.print(); return; }
  var faltan = imgs.length;
  var listo = function(){ if (--faltan <= 0) window.print(); };
  imgs.forEach(function(i){
    i.addEventListener('load', listo);
    i.addEventListener('error', listo);
  });
  setTimeout(function(){ if (faltan > 0){ faltan = 0; window.print(); } }, 6000);
})();`;
}

/**
 * Abre una ventana imprimible con el documento ya membretado y paginado.
 * `bodyHtml` es el contenido; `portadaHtml` (opcional) se imprime como
 * primera hoja, antes del contenido.
 */
export function abrirDocumentoMembretado(opts: {
  titulo: string;
  bodyHtml: string;
  config?: ConfigMembrete;
  extraCss?: string;
  /** Portada de informe a imprimir como hoja 1 (ver lib/print-portada). */
  portadaHtml?: string;
  /**
   * Texto del pie de página ("Documento confidencial · …"). Si se da, cada
   * hoja lleva el pie con "Página X de Y" y se numera el índice del informe.
   */
  pie?: string;
}) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${esc(opts.titulo)}</title>
<style>${MEMBRETE_CSS}${opts.extraCss ?? ""}</style>
</head><body>
${opts.portadaHtml ? `<template id="lm-portada">${opts.portadaHtml}</template>` : ""}
<div id="lm-fuente">${opts.bodyHtml}</div>
<div id="lm-doc"></div>
<script>${scriptPaginador(fondoHojaHtml(opts.config), opts.pie)}</script>
</body></html>`;

  abrirVentanaImpresion(html);
}

/**
 * Hoja de ejemplo para revisar la papelería desde Configuración: trae texto
 * suficiente para ocupar dos páginas y comprobar que el membrete se repite
 * completo en todas.
 */
export function imprimirHojaEjemplo(config?: ConfigMembrete) {
  const parrafo = `Este texto es de ejemplo para revisar cómo se ve la hoja
    membretada de ${esc(config?.nombre_consultorio ?? "Ludimente")}: el
    contenido siempre cae dentro del área segura, sin encimarse con la cenefa
    superior ni con la barra de contacto. `.repeat(6);

  abrirDocumentoMembretado({
    titulo: "Hoja membretada de ejemplo",
    config,
    bodyHtml: `
      <p class="lm-doc-title">Hoja membretada de ejemplo</p>
      <p class="lm-doc-sub">Así se imprimen todos los documentos del sistema</p>
      <div class="lm-meta">
        <span><strong>Paciente:</strong> Nombre del paciente</span>
        <span><strong>Expediente:</strong> EXP-0000</span>
        <span><strong>Fecha:</strong> ${fechaLarga()}</span>
      </div>
      <h2>Primer apartado</h2><p>${parrafo}</p>
      <h2>Tabla de ejemplo</h2>
      <table><thead><tr><th>Área</th><th>Nivel</th><th>Observaciones</th></tr></thead>
        <tbody>
          <tr><td>Lenguaje</td><td>En proceso</td><td>Ejemplo</td></tr>
          <tr><td>Trazo</td><td>Logrado</td><td>Ejemplo</td></tr>
          <tr><td>Matemáticas</td><td>En proceso</td><td>Ejemplo</td></tr>
        </tbody></table>
      <h2>Segundo apartado</h2><p>${parrafo}</p>
      <h2>Tercer apartado</h2><p>${parrafo}</p>
      <div class="lm-firma">Nombre y firma del profesional</div>`,
  });
}

/** Escribe un documento HTML completo en una ventana nueva. */
export function abrirVentanaImpresion(html: string) {
  const win = window.open("", "_blank", "width=980,height=980");
  if (!win) return;
  win.document.write(html);
  win.document.close();
}

/** Fecha larga en español para pies y portadas. */
export function fechaLarga(d: Date | string = new Date()) {
  const fecha = typeof d === "string" ? new Date(`${d}T12:00:00`) : d;
  return fecha.toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export const escMembrete = esc;
