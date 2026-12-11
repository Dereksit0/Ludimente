import { describe, expect, it } from "vitest";

import {
  agregarSinRepetir,
  aPuntuacion,
  clasificar,
  datosPlonRVacios,
  edadEnAnios,
  filaInstrumento,
  filasResultados,
  grupoSugerido,
  interpretacionArea,
  leerDatosPlonR,
  resultadosPlonR,
  resumenGeneral,
  textoResultado,
  type Baremo,
} from "../lib/pruebas/plon-r";

const baremo = (area: Baremo["area"], max: number, retraso: number, mejorar: number): Baremo => ({
  edad: 4,
  area,
  maxPuntos: max,
  corteRetraso: retraso,
  corteMejorar: mejorar,
});

const BAREMOS: Baremo[] = [
  baremo("fonologia", 20, 8, 12),
  baremo("morfologia_sintaxis", 20, 6, 10),
  baremo("contenido", 20, 7, 11),
  baremo("uso", 20, 5, 9),
  baremo("total", 80, 30, 45),
];

describe("edad y grupo", () => {
  it("cuenta años cumplidos a la fecha de aplicación", () => {
    expect(edadEnAnios("2022-06-15", "2026-06-14")).toBe(3);
    expect(edadEnAnios("2022-06-15", "2026-06-15")).toBe(4);
  });

  it("devuelve null con fechas inválidas o aplicación anterior al nacimiento", () => {
    expect(edadEnAnios("", "2026-01-01")).toBeNull();
    expect(edadEnAnios("2030-01-01", "2026-01-01")).toBeNull();
  });

  it("solo sugiere grupo de 3 a 5 años", () => {
    expect(grupoSugerido(3)).toBe(3);
    expect(grupoSugerido(5)).toBe(5);
    expect(grupoSugerido(2)).toBeNull();
    expect(grupoSugerido(6)).toBeNull();
    expect(grupoSugerido(null)).toBeNull();
  });
});

describe("aPuntuacion", () => {
  it("acepta números y coma decimal; rechaza vacío, texto y negativos", () => {
    expect(aPuntuacion("12")).toBe(12);
    expect(aPuntuacion(" 7,5 ")).toBe(7.5);
    expect(aPuntuacion("")).toBeNull();
    expect(aPuntuacion(undefined)).toBeNull();
    expect(aPuntuacion("abc")).toBeNull();
    expect(aPuntuacion("-3")).toBeNull();
  });
});

describe("clasificar", () => {
  const b = baremo("fonologia", 20, 8, 12);

  it("usa los cortes como máximos incluidos de cada nivel", () => {
    expect(clasificar(8, b)).toBe("retraso");
    expect(clasificar(9, b)).toBe("necesita_mejorar");
    expect(clasificar(12, b)).toBe("necesita_mejorar");
    expect(clasificar(13, b)).toBe("normal");
  });

  it("no clasifica sin puntuación o sin baremo", () => {
    expect(clasificar(null, b)).toBeNull();
    expect(clasificar(10, undefined)).toBeNull();
    expect(
      clasificar(10, { edad: 4, area: "uso", maxPuntos: null, corteRetraso: null, corteMejorar: null }),
    ).toBeNull();
  });
});

describe("resultadosPlonR", () => {
  it("saca nivel por área y total a partir de la puntuación capturada", () => {
    const d = {
      ...datosPlonRVacios(4),
      puntos: { fonologia: "15", morfologia_sintaxis: "8", contenido: "5", uso: "10" },
    };
    const r = resultadosPlonR(d, BAREMOS);
    expect(r.areas.map((a) => a.nivel)).toEqual(["normal", "necesita_mejorar", "retraso", "normal"]);
    expect(r.total.puntos).toBe(38);
    expect(r.total.nivel).toBe("necesita_mejorar");
    expect(r.faltanBaremos).toBe(false);
    expect(textoResultado(r.areas[0])).toBe("15 de 20 · Normal");
  });

  it("el total solo se calcula con las cuatro áreas capturadas", () => {
    const d = { ...datosPlonRVacios(4), puntos: { fonologia: "15" } };
    const r = resultadosPlonR(d, BAREMOS);
    expect(r.total.puntos).toBeNull();
    expect(r.total.nivel).toBeNull();
    expect(r.hayCaptura).toBe(true);
  });

  it("sin baremos el nivel solo sale si se eligió a mano", () => {
    const d = {
      ...datosPlonRVacios(3),
      puntos: { fonologia: "10", uso: "4" },
      nivelManual: { uso: "retraso" as const },
    };
    const r = resultadosPlonR(d, BAREMOS);
    expect(r.faltanBaremos).toBe(true);
    expect(r.areas[0].nivel).toBeNull();
    expect(r.areas[3].nivel).toBe("retraso");
    expect(r.areas[3].origen).toBe("manual");
  });

  it("el nivel a mano manda sobre el del baremo", () => {
    const d = {
      ...datosPlonRVacios(4),
      puntos: { fonologia: "15" },
      nivelManual: { fonologia: "retraso" as const },
    };
    const r = resultadosPlonR(d, BAREMOS);
    expect(r.areas[0].nivel).toBe("retraso");
    expect(r.areas[0].origen).toBe("manual");
  });

  it("sin captura no hay resultados", () => {
    const r = resultadosPlonR(datosPlonRVacios(5), BAREMOS);
    expect(r.hayCaptura).toBe(false);
    expect(resumenGeneral(r)).toBe("");
  });
});

describe("interpretación y resumen", () => {
  const d = {
    ...datosPlonRVacios(4),
    puntos: { fonologia: "15", morfologia_sintaxis: "8", contenido: "5", uso: "10" },
  };
  const r = resultadosPlonR(d, BAREMOS);

  it("redacta la interpretación según el nivel", () => {
    expect(interpretacionArea(r.areas[0])).toContain("dentro de lo esperado");
    expect(interpretacionArea(r.areas[2])).toContain("valoración especializada");
  });

  it("no interpreta sin nivel", () => {
    expect(interpretacionArea({ ...r.areas[0], nivel: null })).toBe("");
  });

  it("resume el panorama agrupando áreas por nivel", () => {
    const t = resumenGeneral(r);
    expect(t).toContain("dentro de lo esperado en fonología y uso");
    expect(t).toContain("necesidad de reforzar morfología-sintaxis");
    expect(t).toContain("por debajo de lo esperado en contenido");
  });
});

describe("filas para el informe", () => {
  const d = {
    ...datosPlonRVacios(4),
    puntos: { fonologia: "15", morfologia_sintaxis: "8" },
  };
  const app = { fechaAplicacion: "2026-12-10", resultado: resultadosPlonR(d, BAREMOS) };

  it("arma el renglón del instrumento con la fecha en texto", () => {
    const f = filaInstrumento(app, (iso) => `fecha ${iso}`);
    expect(f[0]).toContain("PLON-R");
    expect(f[1]).toBe("fecha 2026-12-10");
  });

  it("solo lleva las áreas con puntuación", () => {
    const filas = filasResultados(app);
    expect(filas).toHaveLength(2);
    expect(filas[0]).toEqual([
      "Comunicativo-lingüística",
      "PLON-R · Fonología",
      "15 de 20 · Normal",
      expect.stringContaining("fonología"),
    ]);
  });

  it("no repite renglones que ya están", () => {
    const filas = filasResultados(app);
    const unidas = agregarSinRepetir(filas, [...filas, ["Otra", "x", "y", "z"]]);
    expect(unidas).toHaveLength(3);
  });
});

describe("leerDatosPlonR", () => {
  it("tolera datos vacíos o mal formados", () => {
    expect(leerDatosPlonR(null, 3)).toEqual(datosPlonRVacios(3));
    expect(leerDatosPlonR("x", 4)).toEqual(datosPlonRVacios(4));
  });

  it("lee números como texto y descarta niveles inválidos", () => {
    const d = leerDatosPlonR(
      {
        edadGrupo: 5,
        puntos: { fonologia: 12, uso: "7" },
        nivelManual: { uso: "retraso", contenido: "otro" },
      },
      3,
    );
    expect(d.edadGrupo).toBe(5);
    expect(d.puntos).toEqual({ fonologia: "12", uso: "7" });
    expect(d.nivelManual).toEqual({ uso: "retraso" });
  });
});
