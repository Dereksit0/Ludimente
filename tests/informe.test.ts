import { describe, expect, it } from "vitest";

import type { DatosEntrevista } from "../lib/entrevista/esquema";
import {
  GRUPO_AREAS,
  SECCIONES_ANALISIS,
  entrevistaTieneDatos,
  generarBorrador,
} from "../lib/informe/plantilla";
import { cuerpoInforme } from "../lib/informe/cuerpo";

const ctx = {
  nombre: "Lucía Prueba Ramos",
  sexo: "femenino" as const,
  motivoConsulta: "Dificultades de lectura",
  hoyISO: "2026-10-27",
  expediente: "EXP-0042",
};

const completa: DatosEntrevista = {
  alumno_nacimiento: "2016-11-29",
  alumno_sexo: "Femenino",
  escuela: "Escuela Demo",
  grado: "4",
  grupo: "A",
  turno: "Matutino",
  fecha_entrevista: "2026-10-20",
  informante: "Rosa Ramos",
  madre_nombre: "Rosa Ramos",
  madre_edad: "38",
  madre_ocupacion: "docente",
  emb_numero: "1",
  emb_planeado: "Sí",
  emb_evolucion: ["Caídas", "Infecciones"],
  emb_evolucion_otro: "Nostalgia",
  emb_semanas: "38",
  parto_tipo: "Cesárea",
  parto_anestesia: "Bloqueo",
  parto_peso: "2.600",
  parto_talla: "49 cm",
  mot_sento: "7 meses",
  mot_camino: "14 meses",
  len_palabras: "8 meses",
  len_entiende: "A su manera",
  fam_estructura: "Divorciados",
  fam_vive_con: "mamá y abuela",
  rel_madre: "Cercana y afectuosa",
  rel_hermanos: "Juegan juntos",
  conductas: ["Berrinches", "Succión del pulgar"],
  sueno_horas: "9",
  sueno_tranquilo: "Sí",
  med_vacunas: "Sí",
  med_operaciones: "No",
  med_padecimientos: { "Fiebres altas": "1 año 5 meses", Anemia: "" },
  esc_inicio: "3",
  esc_pre_dificultades: "Retraso de lenguaje",
  esc_reprobado: "No",
  observaciones: "Se muestra colaboradora.",
};

const sec = (id: string, d = completa, c = ctx) =>
  generarBorrador(d, c).find((s) => s.id === id)!;
const por = (id: string, d = completa) => sec(id, d).texto;

describe("generarBorrador · estructura", () => {
  it("sigue el orden de un informe psicopedagógico", () => {
    const ids = generarBorrador(completa, ctx).map((s) => s.id);
    expect(ids).toEqual([
      "resumen",
      "identificacion",
      "fuentes",
      "motivo",
      "desarrollo",
      "hitos",
      "medica",
      "familia",
      "vida",
      "escolar",
      "observaciones",
      "instrumentos",
      "conducta_evaluacion",
      "area_cognitiva",
      "area_motriz",
      "area_lenguaje",
      "area_social",
      "area_socioemocional",
      "resultados_areas",
      "fortalezas",
      "hallazgos",
      "areas_atencion",
      "recomendaciones",
    ]);
  });

  it("deja para la terapeuta la evaluación por áreas, los hallazgos y las recomendaciones", () => {
    for (const id of SECCIONES_ANALISIS) expect(por(id)).toBe("");
    expect(sec("area_motriz").grupo).toBe(GRUPO_AREAS);
    expect(sec("resultados_areas").grupo).toBe(GRUPO_AREAS);
    expect(sec("hallazgos").grupo).toBeUndefined();
  });

  it("incluye resumen, instrumentos, conducta en la evaluación y fortalezas", () => {
    for (const id of ["resumen", "instrumentos", "conducta_evaluacion", "fortalezas"]) {
      expect(SECCIONES_ANALISIS).toContain(id);
    }
    expect(sec("resumen").titulo).toBe("Resumen ejecutivo");
    expect(sec("fortalezas").titulo).toBe("Fortalezas e intereses");
  });

  it("las tablas de instrumentos y resultados nacen vacías y con sus columnas", () => {
    expect(sec("instrumentos").tabla).toEqual({
      encabezados: ["Prueba o instrumento", "Fecha de aplicación", "Qué evalúa"],
      filas: [],
    });
    expect(sec("resultados_areas").tabla!.encabezados).toEqual([
      "Área",
      "Prueba o actividad",
      "Resultado",
      "Interpretación",
    ]);
    expect(sec("resultados_areas").tabla!.filas).toEqual([]);
    expect(sec("hallazgos").tabla).toBeUndefined();
  });

  it("no deja rastros de datos vacíos", () => {
    for (const s of generarBorrador(completa, ctx)) {
      expect(JSON.stringify(s)).not.toMatch(/undefined|null|\[object/);
    }
    const vacio = generarBorrador({}, ctx);
    for (const id of ["desarrollo", "hitos", "medica", "familia", "vida", "escolar"]) {
      expect(vacio.find((s) => s.id === id)!.texto).toBe("");
    }
    expect(vacio.find((s) => s.id === "hitos")!.tabla).toBeUndefined();
  });
});

describe("generarBorrador · identificación y fuentes", () => {
  it("presenta al menor con concordancia de género y edad al día del informe", () => {
    const t = por("identificacion");
    expect(t).toContain("Lucía Prueba Ramos es una niña de 9 años 10 meses");
    expect(t).toContain("cursa el grado 4, grupo A en Escuela Demo, turno matutino");
  });

  it("usa el masculino o la forma neutra según el sexo", () => {
    expect(por("identificacion", completa)).toContain("una niña");
    const m = generarBorrador(completa, { ...ctx, sexo: "masculino" }).find((s) => s.id === "identificacion")!;
    expect(m.texto).toContain("es un niño de");
    const o = generarBorrador(completa, { ...ctx, sexo: "otro" }).find((s) => s.id === "identificacion")!;
    expect(o.texto).toContain("es un(a) menor de");
  });

  it("arma la ficha de identificación como tabla de datos", () => {
    const filas = Object.fromEntries(sec("identificacion").tabla!.filas);
    expect(filas["Nombre"]).toBe("Lucía Prueba Ramos");
    expect(filas["Fecha de nacimiento"]).toBe("29 de noviembre de 2016");
    expect(filas["Edad"]).toBe("9 años 10 meses");
    expect(filas["Grado y grupo"]).toBe("4 · Grupo A");
    expect(filas["Madre"]).toBe("Rosa Ramos (38 años; ocupación: docente)");
    expect(filas["Expediente"]).toBe("EXP-0042");
    expect(filas["Padre"]).toBeUndefined();
  });

  it("indica de dónde sale la información y que es referida por la familia", () => {
    const t = por("fuentes");
    expect(t).toContain("entrevista inicial realizada el 20 de octubre de 2026 a la madre, Rosa Ramos");
    expect(t).toContain("referido por la familia");
  });

  it("usa el motivo de consulta del expediente", () => {
    expect(por("motivo")).toBe("Dificultades de lectura");
  });
});

describe("generarBorrador · antecedentes", () => {
  it("atribuye a la madre lo que ella refiere y redacta solo lo respondido", () => {
    const t = por("desarrollo");
    expect(t).toMatch(/^Según refiere la madre, se trató del embarazo número 1, planeado\./);
    expect(t).toContain("Durante el embarazo se reportó: caídas, infecciones y nostalgia");
    expect(t).toContain("El embarazo llegó a 38 semanas");
    expect(t).toContain("por cesárea, con anestesia bloqueo");
    expect(t).toContain("peso 2.600 kg y talla 49 cm");
  });

  it("si responde otra persona, atribuye a la familia", () => {
    const t = por("desarrollo", { ...completa, informante: "Abuela Elena" });
    expect(t).toMatch(/^Según refiere la familia, se trató del embarazo número 1 de la madre, planeado\./);
  });

  it("pone los hitos en una tabla con la edad referida", () => {
    const h = sec("hitos");
    expect(h.tabla!.encabezados).toEqual(["Área", "Hito del desarrollo", "Edad referida"]);
    expect(h.tabla!.filas).toEqual([
      ["Motricidad", "Se sentó", "7 meses"],
      ["Motricidad", "Caminó solo", "14 meses"],
      ["Lenguaje", "Primeras palabras", "8 meses"],
    ]);
    expect(h.texto).toContain("Se da a entender con las demás personas a su manera");
  });

  it("incluye padecimientos con edad y salud", () => {
    const t = por("medica");
    expect(t).toContain("esquema de vacunación completo");
    expect(t).toContain("Ha presentado fiebres altas (1 año 5 meses) y anemia");
    expect(t).toContain("No se le han realizado operaciones");
  });

  it("redacta el contexto familiar con las relaciones en viñetas", () => {
    const t = por("familia");
    expect(t).toContain("los padres están divorciados");
    expect(t).toContain("Vive con mamá y abuela");
    expect(t).toContain("• Con la madre: Cercana y afectuosa.");
    expect(t).toContain("• Entre hermanos: Juegan juntos.");
    expect(t).not.toContain("• Con el padre");
    // La atribución va en el primer párrafo, no en la lista.
    expect(t).toMatch(/^Según refiere la madre, los padres están divorciados/);
  });

  it("separa la vida diaria y la conducta de la familia", () => {
    const t = por("vida");
    expect(t).toContain("duerme 9 horas");
    expect(t).toContain("Duerme de manera tranquila");
    expect(t).toContain("berrinches y succión del pulgar");
    expect(por("familia")).not.toContain("berrinches");
  });

  it("redacta la historia escolar", () => {
    const t = por("escolar");
    expect(t).toMatch(/^Según refiere la madre, inició su vida escolar a los 3 años/);
    expect(t).toContain("Dificultades en preescolar: Retraso de lenguaje");
    expect(t).toContain("No ha reprobado ningún grado");
  });
});

describe("entrevistaTieneDatos", () => {
  it("la ficha precargada sola no cuenta", () => {
    expect(entrevistaTieneDatos({ alumno_nombre: "Lucía", escuela: "X", fecha_entrevista: "2026-10-27" })).toBe(false);
  });
  it("cuenta cuando hay respuestas de otros pasos", () => {
    expect(entrevistaTieneDatos({ emb_planeado: "Sí" })).toBe(true);
  });
});

describe("cuerpoInforme (impresión)", () => {
  const secciones = generarBorrador(completa, ctx).map((s) =>
    s.id === "area_motriz"
      ? { ...s, texto: "Coordinación acorde a su edad." }
      : s.id === "recomendaciones"
        ? { ...s, texto: "• Practicar lectura 15 minutos al día.\n• Reunión con la maestra." }
        : s,
  );
  const html = cuerpoInforme(secciones, ["Ana Pérez", ""], "2026-10-27");

  it("numera los títulos y arma el índice con las secciones que tienen contenido", () => {
    expect(html).toContain('<p class="inf-toc-t">Contenido</p>');
    expect(html).toContain('data-toc="identificacion"');
    expect(html).toContain('data-pag="identificacion"');
    // Las áreas sin contenido no aparecen; la que se redactó cuelga de un solo título.
    expect(html).not.toContain("Área cognitiva");
    expect(html).toContain(`data-toc="g-area_motriz"`);
    expect(html).toContain(">Área motriz<");
    expect(html.match(/class="inf-h2"/g)!.length).toBe(html.match(/data-toc=/g)!.length);
  });

  it("imprime tablas y destaca el análisis en recuadro", () => {
    expect(html).toContain('<table class="inf-tabla inf-datos">');
    expect(html).toContain("<thead><tr><th>Área</th><th>Hito del desarrollo</th>");
    expect(html).toContain('<div class="inf-caja"><ul class="inf-ul"><li>Practicar lectura');
  });

  it("cierra con fecha y nota de confidencialidad, sin bloque de firmas", () => {
    expect(html).toContain("Fecha de elaboración: 27 de octubre de 2026");
    expect(html).toContain("es confidencial");
    expect(html).not.toContain("inf-firma");
    expect(html).not.toContain("Ana Pérez");
  });

  it("imprime las tablas que llena la terapeuta y omite renglones en blanco", () => {
    const con = secciones.map((s) =>
      s.id === "instrumentos"
        ? {
            ...s,
            tabla: {
              encabezados: s.tabla!.encabezados,
              filas: [
                ["WISC-V", "5 de noviembre de 2026", "Funcionamiento intelectual"],
                ["", "", ""],
              ],
            },
          }
        : s.id === "resumen"
          ? { ...s, texto: "Se confirman las dificultades de lectura." }
          : s,
    );
    const h = cuerpoInforme(con, [], null);
    expect(h).toContain("Instrumentos y pruebas aplicadas");
    expect(h).toContain("<th>Prueba o instrumento</th>");
    expect(h).toContain("<td>WISC-V</td>");
    expect(h.match(/<td>WISC-V<\/td>/g)!.length).toBe(1);
    expect(h.match(/<tbody><tr>/g)!.length).toBeGreaterThan(0);
    // El renglón vacío no genera una fila.
    expect(h).not.toContain("<td></td><td></td><td></td>");
    expect(h).toContain('<div class="inf-caja"><p class="inf-p">Se confirman');
  });

  it("no imprime una tabla editable que quedó vacía", () => {
    expect(html).not.toContain("Instrumentos y pruebas aplicadas");
    expect(html).not.toContain("Resumen ejecutivo");
  });

  it("escapa el contenido escrito por la terapeuta", () => {
    const h = cuerpoInforme(
      [{ id: "hallazgos", titulo: "Hallazgos <b>", texto: "<script>alert(1)</script>" }],
      [],
      null,
    );
    expect(h).not.toContain("<script>");
    expect(h).toContain("&lt;script&gt;");
  });
});
