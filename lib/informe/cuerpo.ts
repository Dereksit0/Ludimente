/**
 * Cuerpo HTML del informe psicopedagógico (índice, secciones numeradas,
 * tablas, firmas). Es una función pura: no depende de la app ni del
 * navegador, así que se prueba sola. La hoja membretada y la paginación las
 * pone `lib/print-informe.ts`.
 */

import { fechaLargaES, type SeccionInforme, type TablaInforme } from "./plantilla";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;",
  );

/** Secciones de análisis de la terapeuta: se destacan en un recuadro. */
const EN_RECUADRO = new Set(["resumen", "fortalezas", "hallazgos", "areas_atencion", "recomendaciones"]);

/** Párrafos y viñetas ("• ", "- ") de un texto, como bloques sueltos y ya escapados. */
function cuerpoTexto(texto: string): string {
  const bloques: string[] = [];
  let viñetas: string[] = [];
  const cerrarLista = () => {
    if (viñetas.length) {
      bloques.push(`<ul class="inf-ul">${viñetas.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`);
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
      bloques.push(`<p class="inf-p">${esc(l)}</p>`);
    }
  }
  cerrarLista();
  return bloques.join("");
}

/** Pie de cada hoja: confidencialidad, nombre del paciente y número de expediente. */
export function pieInforme(nombre: string, expediente?: string | null): string {
  const exp = (expediente ?? "").trim();
  return `Documento confidencial · ${nombre.trim()}${exp ? ` · Exp. ${exp}` : ""}`;
}

/** Renglones con algo escrito (los que la terapeuta dejó en blanco no se imprimen). */
function filasUtiles(t: TablaInforme): string[][] {
  return t.filas.filter((f) => f.some((c) => (c ?? "").trim()));
}

function tablaHtml(original: TablaInforme): string {
  const t = { ...original, filas: filasUtiles(original) };
  if (t.filas.length === 0) return "";
  if (t.encabezados?.length) {
    return `<table class="inf-tabla"><thead><tr>${t.encabezados
      .map((h) => `<th>${esc(h)}</th>`)
      .join("")}</tr></thead><tbody>${t.filas
      .map((f) => `<tr>${f.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody></table>`;
  }
  // Tabla de datos: etiqueta · valor.
  return `<table class="inf-tabla inf-datos"><tbody>${t.filas
    .map(([etiqueta, valor]) => `<tr><th>${esc(etiqueta)}</th><td>${esc(valor ?? "")}</td></tr>`)
    .join("")}</tbody></table>`;
}

const tieneContenido = (s: SeccionInforme) =>
  Boolean(s.texto.trim()) || Boolean(s.tabla && filasUtiles(s.tabla).length > 0);

interface Entrada {
  id: string;
  numero: string;
  titulo: string;
}

/**
 * Cuerpo del informe: índice, secciones numeradas (las de un mismo grupo
 * cuelgan de un solo título), cierre con fecha, firmas y nota de
 * confidencialidad. Las secciones vacías no se imprimen.
 */
export function cuerpoInforme(
  secciones: SeccionInforme[],
  evaluadoras: string[],
  fechaISO?: string | null,
): string {
  const visibles = secciones.filter(tieneContenido);

  // 1) Numeración: un título por sección o por grupo.
  const entradas: Entrada[] = [];
  const subnumero = new Map<string, string>();
  const tituloGrupo = new Map<string, string>(); // id de la primera sección → grupo
  let n = 0;
  let k = 0;
  let grupoActual: string | undefined;
  for (const s of visibles) {
    if (s.grupo) {
      if (s.grupo !== grupoActual) {
        n += 1;
        k = 0;
        grupoActual = s.grupo;
        entradas.push({ id: `g-${s.id}`, numero: String(n), titulo: s.grupo });
        tituloGrupo.set(s.id, s.grupo);
      }
      k += 1;
      subnumero.set(s.id, `${n}.${k}`);
    } else {
      grupoActual = undefined;
      n += 1;
      entradas.push({ id: s.id, numero: String(n), titulo: s.titulo });
    }
  }

  const indice = entradas.length
    ? `<div class="inf-toc"><p class="inf-toc-t">Contenido</p><ol>${entradas
        .map(
          (e) =>
            `<li><span class="n">${esc(e.numero)}</span><span>${esc(e.titulo)}</span><span class="pt"></span><span class="pg" data-pag="${esc(e.id)}">·</span></li>`,
        )
        .join("")}</ol></div>`
    : "";

  // 2) Secciones.
  const num = new Map(entradas.map((e) => [e.id, e.numero]));
  const cuerpo = visibles
    .map((s) => {
      const grupo = tituloGrupo.get(s.id);
      const encabezado = grupo
        ? `<h2 class="inf-h2" data-toc="g-${esc(s.id)}"><span class="inf-n">${esc(num.get(`g-${s.id}`) ?? "")}</span>${esc(grupo)}</h2>`
        : "";
      const titulo = s.grupo
        ? `<h3 class="inf-h3"><span class="inf-sn">${esc(subnumero.get(s.id) ?? "")}</span>${esc(s.titulo)}</h3>`
        : `<h2 class="inf-h2" data-toc="${esc(s.id)}"><span class="inf-n">${esc(num.get(s.id) ?? "")}</span>${esc(s.titulo)}</h2>`;

      const texto = cuerpoTexto(s.texto);
      const contenido = texto && EN_RECUADRO.has(s.id) ? `<div class="inf-caja">${texto}</div>` : texto;
      return `${encabezado}${titulo}${contenido}${s.tabla ? tablaHtml(s.tabla) : ""}`;
    })
    .join("");

  // 3) Cierre. El bloque de firmas está desactivado por ahora; `evaluadoras`
  // se conserva en la firma de la función para volver a activarlo.
  void evaluadoras;
  const fecha = fechaISO ? `<p class="inf-cierre">Fecha de elaboración: ${esc(fechaLargaES(fechaISO))}</p>` : "";
  const aviso =
    `<p class="inf-aviso">Este informe es confidencial y está dirigido a la familia y a los profesionales ` +
    `que participan en la atención del menor. Resume lo referido por la familia y lo observado en la evaluación; ` +
    `por sí solo no constituye un diagnóstico.</p>`;

  return `${indice}${cuerpo}${fecha}${aviso}`;
}

