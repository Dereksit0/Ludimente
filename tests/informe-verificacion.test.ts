import { describe, expect, it } from "vitest";

import { pieInforme } from "../lib/informe/cuerpo";
import { generarBorrador } from "../lib/informe/plantilla";
import {
  compararConExpediente,
  datosConExpediente,
  estadoOrigen,
  nombreExpediente,
  origenRequiereConfirmar,
} from "../lib/informe/verificacion";

const paciente = {
  nombre: "Lucía",
  apellido_paterno: "Prueba",
  apellido_materno: "Ramos",
  fecha_nacimiento: "2016-11-29",
  sexo: "femenino" as const,
  escuela: "Escuela Demo",
  grado_escolar: "4",
  turno_escolar: "matutino" as const,
};

describe("compararConExpediente", () => {
  it("no marca diferencias cuando la entrevista es del mismo paciente", () => {
    expect(
      compararConExpediente(
        { alumno_nombre: "Lucía Prueba Ramos", alumno_nacimiento: "2016-11-29" },
        paciente,
      ),
    ).toEqual([]);
  });

  it("ignora acentos, mayúsculas y espacios de más en el nombre", () => {
    expect(compararConExpediente({ alumno_nombre: "  LUCIA   prueba ramos " }, paciente)).toEqual([]);
  });

  it("detecta que el nombre es de otra persona", () => {
    const d = compararConExpediente({ alumno_nombre: "Mateo Pérez Gil" }, paciente);
    expect(d).toEqual([
      { campo: "nombre", etiqueta: "Nombre", entrevista: "Mateo Pérez Gil", expediente: "Lucía Prueba Ramos" },
    ]);
  });

  it("detecta una fecha de nacimiento distinta", () => {
    const d = compararConExpediente({ alumno_nacimiento: "2015-01-02" }, paciente);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ campo: "fecha_nacimiento", entrevista: "2015-01-02", expediente: "2016-11-29" });
  });

  it("detecta las dos diferencias a la vez", () => {
    const d = compararConExpediente({ alumno_nombre: "Otro Niño", alumno_nacimiento: "2010-05-05" }, paciente);
    expect(d.map((x) => x.campo)).toEqual(["nombre", "fecha_nacimiento"]);
  });

  it("un dato no capturado en la entrevista no cuenta como diferencia", () => {
    expect(compararConExpediente({}, paciente)).toEqual([]);
    expect(compararConExpediente({ alumno_nombre: "   " }, paciente)).toEqual([]);
  });

  it("arma el nombre del expediente sin apellido materno", () => {
    expect(nombreExpediente({ ...paciente, apellido_materno: null })).toBe("Lucía Prueba");
  });
});

describe("datosConExpediente", () => {
  it("toma la ficha del alumno del expediente, aunque la entrevista diga otra cosa", () => {
    const d = datosConExpediente(
      {
        alumno_nombre: "Mateo Pérez",
        alumno_nacimiento: "2010-05-05",
        escuela: "Otra Escuela",
        grado: "1",
        rel_madre: "Cercana",
      },
      paciente,
    );
    expect(d.alumno_nombre).toBe("Lucía Prueba Ramos");
    expect(d.alumno_nacimiento).toBe("2016-11-29");
    expect(d.alumno_sexo).toBe("Femenino");
    expect(d.escuela).toBe("Escuela Demo");
    expect(d.grado).toBe("4");
    expect(d.turno).toBe("Matutino");
    // Lo demás de la entrevista no se toca.
    expect(d.rel_madre).toBe("Cercana");
  });

  it("si el expediente no tiene un dato, conserva el de la entrevista", () => {
    const d = datosConExpediente(
      { escuela: "Escuela de la entrevista" },
      { ...paciente, escuela: null },
    );
    expect(d.escuela).toBe("Escuela de la entrevista");
  });

  it("no modifica el objeto original", () => {
    const original = { alumno_nombre: "Mateo" };
    datosConExpediente(original, paciente);
    expect(original).toEqual({ alumno_nombre: "Mateo" });
  });

  it("el informe sale con la edad y la ficha del paciente correcto", () => {
    const datos = datosConExpediente(
      { alumno_nombre: "Mateo Pérez", alumno_nacimiento: "2010-05-05", emb_planeado: "Sí" },
      paciente,
    );
    const ident = generarBorrador(datos, {
      nombre: "Lucía Prueba Ramos",
      sexo: "femenino",
      hoyISO: "2026-12-10",
    }).find((s) => s.id === "identificacion")!;
    const filas = Object.fromEntries(ident.tabla!.filas);
    expect(filas["Nombre"]).toBe("Lucía Prueba Ramos");
    expect(filas["Fecha de nacimiento"]).toBe("29 de noviembre de 2016");
    expect(filas["Edad"]).toBe("10 años");
    expect(JSON.stringify(ident)).not.toContain("Mateo");
  });
});

describe("estadoOrigen", () => {
  const entrevista = { id: "e1", updated_at: "2026-10-20T15:00:00.123456+00:00" };

  it("informe sin sello (anterior a la migración 050)", () => {
    expect(estadoOrigen({}, entrevista)).toBe("sin_sello");
    expect(estadoOrigen({ entrevista_id: null, entrevista_actualizada_at: null }, entrevista)).toBe("sin_sello");
  });

  it("vigente cuando se generó con la entrevista actual y no ha cambiado", () => {
    expect(
      estadoOrigen({ entrevista_id: "e1", entrevista_actualizada_at: "2026-10-20T15:00:00.123456+00:00" }, entrevista),
    ).toBe("vigente");
  });

  it("vigente aunque la fecha venga con otro formato equivalente", () => {
    expect(
      estadoOrigen({ entrevista_id: "e1", entrevista_actualizada_at: "2026-10-20T15:00:00.123Z" }, entrevista),
    ).toBe("vigente");
  });

  it("desactualizado si la entrevista se modificó después", () => {
    expect(
      estadoOrigen(
        { entrevista_id: "e1", entrevista_actualizada_at: "2026-10-20T15:00:00.123456+00:00" },
        { id: "e1", updated_at: "2026-10-22T09:30:00+00:00" },
      ),
    ).toBe("desactualizado");
  });

  it("otra entrevista si el informe salió de una distinta", () => {
    expect(
      estadoOrigen({ entrevista_id: "e0", entrevista_actualizada_at: "2026-10-20T15:00:00.123456+00:00" }, entrevista),
    ).toBe("otra_entrevista");
  });

  it("sin entrevista si ya no existe (o se borró y quedó solo la fecha)", () => {
    expect(estadoOrigen({ entrevista_id: "e1", entrevista_actualizada_at: "2026-10-20T15:00:00Z" }, null)).toBe(
      "sin_entrevista",
    );
    expect(estadoOrigen({ entrevista_id: null, entrevista_actualizada_at: "2026-10-20T15:00:00Z" }, entrevista)).not.toBe(
      "sin_sello",
    );
  });

  it("pide confirmar solo cuando hay riesgo de que esté desactualizado", () => {
    expect(origenRequiereConfirmar("vigente")).toBe(false);
    expect(origenRequiereConfirmar("sin_sello")).toBe(false);
    expect(origenRequiereConfirmar("desactualizado")).toBe(true);
    expect(origenRequiereConfirmar("otra_entrevista")).toBe(true);
    expect(origenRequiereConfirmar("sin_entrevista")).toBe(true);
  });
});

describe("pieInforme", () => {
  it("lleva el nombre y el número de expediente en cada hoja", () => {
    expect(pieInforme("Lucía Prueba Ramos", "LDM-2026-0011")).toBe(
      "Documento confidencial · Lucía Prueba Ramos · Exp. LDM-2026-0011",
    );
  });
  it("sin expediente solo lleva el nombre", () => {
    expect(pieInforme("Lucía Prueba Ramos", null)).toBe("Documento confidencial · Lucía Prueba Ramos");
    expect(pieInforme("Lucía Prueba Ramos", "  ")).toBe("Documento confidencial · Lucía Prueba Ramos");
  });
});
