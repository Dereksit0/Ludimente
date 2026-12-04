import { describe, expect, it } from "vitest";

import {
  PASOS,
  avancePaso,
  datosATexto,
  datosIniciales,
  edadDesde,
  etiqueta,
  idsDeFamilia,
  sanearDatos,
  valorLegible,
  type Campo,
} from "../lib/entrevista/esquema";

describe("etiqueta", () => {
  it("adapta el género y el artículo según el sexo del paciente", () => {
    expect(etiqueta("Relación madre-{hijo}", "femenino")).toBe("Relación madre-hija");
    expect(etiqueta("Relación madre-{hijo}", "masculino")).toBe("Relación madre-hijo");
    expect(etiqueta("Datos {del alumno}", "femenino")).toBe("Datos de la alumna");
    expect(etiqueta("¿Con quién vive {el niño}?", "femenino")).toBe("¿Con quién vive la niña?");
    expect(etiqueta("¿Quién cuida {del niño}?", "femenino")).toBe("¿Quién cuida de la niña?");
  });

  it("sin dato de sexo usa el masculino del formato original", () => {
    expect(etiqueta("¿Con quién vive {el niño}?", null)).toBe("¿Con quién vive el niño?");
    expect(etiqueta("Datos {del alumno}", "otro")).toBe("Datos del alumno");
  });
});

describe("edadDesde", () => {
  const hoy = new Date(2026, 9, 27); // 27 oct 2026

  it("da años y meses cumplidos", () => {
    expect(edadDesde("2016-11-29", hoy)).toBe("9 años 10 meses");
  });

  it("no cuenta el mes si aún no llega el día", () => {
    expect(edadDesde("2016-10-28", hoy)).toBe("9 años 11 meses");
  });

  it("usa solo meses para menores de un año", () => {
    expect(edadDesde("2026-04-27", hoy)).toBe("6 meses");
  });

  it("devuelve vacío con fechas inválidas o futuras", () => {
    expect(edadDesde("", hoy)).toBe("");
    expect(edadDesde("2030-01-01", hoy)).toBe("");
  });
});

describe("esquema", () => {
  it("no repite ids de campo", () => {
    const ids = PASOS.flatMap((p) => p.campos.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la edad apunta a un campo de fecha que existe", () => {
    const campos = PASOS.flatMap((p) => p.campos);
    for (const c of campos.filter((x) => x.tipo === "edad")) {
      const origen = campos.find((x) => x.id === (c as Extract<Campo, { tipo: "edad" }>).deCampo);
      expect(origen?.tipo).toBe("fecha");
    }
  });
});

describe("datosIniciales", () => {
  it("precarga paciente y tutores sin inventar lo que no hay", () => {
    const d = datosIniciales(
      {
        paciente: {
          nombre: "Ana",
          apellido_paterno: "López",
          apellido_materno: null,
          fecha_nacimiento: "2016-11-29",
          sexo: "femenino",
          turno_escolar: "matutino",
        },
        tutores: [
          { parentesco: "Madre", nombre_completo: "Rosa Pérez", telefono_principal: "222 000 0000" },
        ],
      },
      "2026-10-27",
    );
    expect(d.alumno_nombre).toBe("Ana López");
    expect(d.alumno_sexo).toBe("Femenino");
    expect(d.turno).toBe("Matutino");
    expect(d.madre_nombre).toBe("Rosa Pérez");
    expect(d.padre_nombre).toBeUndefined();
    expect(d.escuela).toBeUndefined();
    expect(d.fecha_entrevista).toBe("2026-10-27");
  });
});

describe("respuestas", () => {
  const paso = PASOS.find((p) => p.id === "salud")!;

  it("cuenta el avance sin contar secciones", () => {
    const antes = avancePaso(paso, {});
    expect(antes.respondidas).toBe(0);
    const despues = avancePaso(paso, {
      med_vacunas: "Sí",
      hered: ["Diabetes"],
      med_padecimientos: { "Fiebres altas": "1 año 5 meses" },
    });
    expect(despues.respondidas).toBe(3);
    expect(despues.total).toBe(antes.total);
  });

  it("escribe las casillas con su edad", () => {
    const c = paso.campos.find((x) => x.id === "med_padecimientos")!;
    expect(valorLegible(c, { med_padecimientos: { "Fiebres altas": "1 año 5 meses", Anemia: "" } })).toBe(
      "Fiebres altas (1 año 5 meses), Anemia",
    );
  });

  it("datosATexto omite lo no respondido y adapta el género", () => {
    const t = datosATexto(
      { rel_madre: "Buena, firme y amorosa", conductas: ["Berrinches"], conductas_otro: "Se muerde las uñas" },
      "femenino",
    );
    expect(t).toContain("Relación madre-hija: Buena, firme y amorosa");
    expect(t).toContain("Berrinches, Se muerde las uñas");
    expect(t).not.toContain("Embarazo");
  });
});

describe("sanearDatos", () => {
  it("descarta ids desconocidos, opciones inventadas y campos del equipo", () => {
    const limpio = sanearDatos({
      alumno_nombre: "  Ana  ",
      hack: "x",
      aplico: "Alguien",
      emb_planeado: "Tal vez",
      parto_tipo: "Cesárea",
      alumno_nacimiento: "2016-11-29",
      escuela: 42,
      conductas: ["Berrinches", "Inventada"],
      conductas_otro: "Se muerde las uñas",
      med_padecimientos: { Anemia: "3 años", Falso: "1" },
    });
    expect(limpio).toEqual({
      alumno_nombre: "Ana",
      parto_tipo: "Cesárea",
      alumno_nacimiento: "2016-11-29",
      conductas: ["Berrinches"],
      conductas_otro: "Se muerde las uñas",
      med_padecimientos: { Anemia: "3 años" },
    });
  });

  it("rechaza fechas mal formadas y acota los textos", () => {
    const limpio = sanearDatos({ alumno_nacimiento: "29/11/2016", rel_madre: "a".repeat(5000) });
    expect(limpio.alumno_nacimiento).toBeUndefined();
    expect((limpio.rel_madre as string).length).toBe(2000);
  });

  it("tolera entradas que no son objetos", () => {
    expect(sanearDatos(null)).toEqual({});
    expect(sanearDatos("texto")).toEqual({});
    expect(sanearDatos([1, 2])).toEqual({});
  });

  it("los ids de la familia no incluyen los del equipo", () => {
    expect(idsDeFamilia()).not.toContain("aplico");
    expect(idsDeFamilia()).toContain("conductas_otro");
  });
});
