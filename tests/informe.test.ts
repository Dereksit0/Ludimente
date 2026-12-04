import { describe, expect, it } from "vitest";

import type { DatosEntrevista } from "../lib/entrevista/esquema";
import { entrevistaTieneDatos, generarBorrador } from "../lib/informe/plantilla";

const ctx = {
  nombre: "Lucía Prueba Ramos",
  sexo: "femenino" as const,
  motivoConsulta: "Dificultades de lectura",
  hoyISO: "2026-10-27",
};

const completa: DatosEntrevista = {
  alumno_nacimiento: "2016-11-29",
  escuela: "Escuela Demo",
  grado: "4",
  grupo: "A",
  turno: "Matutino",
  fecha_entrevista: "2026-10-20",
  informante: "Rosa Ramos",
  madre_nombre: "Rosa Ramos",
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
  conductas: ["Berrinches", "Succión del pulgar"],
  med_vacunas: "Sí",
  med_operaciones: "No",
  med_padecimientos: { "Fiebres altas": "1 año 5 meses", Anemia: "" },
  esc_pre_dificultades: "Retraso de lenguaje",
  esc_reprobado: "No",
  observaciones: "Se muestra colaboradora.",
};

const por = (id: string, d = completa) =>
  generarBorrador(d, ctx).find((s) => s.id === id)!.texto;

describe("generarBorrador", () => {
  it("redacta los datos generales con edad al día del informe", () => {
    const t = por("generales");
    expect(t).toContain("Lucía Prueba Ramos tiene 9 años 10 meses.");
    expect(t).toContain("Cursa el grado 4, grupo A en Escuela Demo, turno matutino.");
    expect(t).toContain("20 de octubre de 2026");
    expect(t).toContain("con Rosa Ramos");
  });

  it("redacta el desarrollo solo con lo respondido", () => {
    const t = por("desarrollo");
    expect(t).toContain("Embarazo número 1, planeado.");
    expect(t).toContain("se reportó: caídas, infecciones y nostalgia");
    expect(t).toContain("por cesárea, con anestesia bloqueo");
    expect(t).toContain("peso 2.600 kg, talla 49 cm");
    expect(t).toContain("se sentó (7 meses); caminó solo (14 meses)");
    expect(t).not.toContain("gateó");
  });

  it("no deja rastros de datos vacíos", () => {
    for (const s of generarBorrador(completa, ctx)) {
      expect(s.texto).not.toMatch(/undefined|null|\[object/);
    }
    const vacio = generarBorrador({}, ctx);
    expect(vacio.find((s) => s.id === "desarrollo")!.texto).toBe("");
    expect(vacio.find((s) => s.id === "familia")!.texto).toBe("");
  });

  it("incluye padecimientos con edad y salud", () => {
    const t = por("medica");
    expect(t).toContain("esquema de vacunación completo");
    expect(t).toContain("fiebres altas (1 año 5 meses), anemia");
    expect(t).toContain("No se le han realizado operaciones");
  });

  it("deja hallazgos y áreas de atención para la terapeuta", () => {
    expect(por("hallazgos")).toBe("");
    expect(por("areas_atencion")).toBe("");
  });

  it("usa el motivo de consulta del expediente", () => {
    expect(por("motivo")).toBe("Dificultades de lectura");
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
