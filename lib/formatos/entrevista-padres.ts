import type { Formato } from "@/lib/formatos/plantillas-formato";

/**
 * ENTREVISTA A PADRES DE FAMILIA — formato oficial de Ludimente.
 * Transcripción del formato impreso del consultorio, apartado por apartado,
 * para llenarlo en el sistema o imprimirlo en blanco sobre la hoja membretada.
 */
export const ENTREVISTA_PADRES: Formato = {
  id: "entrevista-padres",
  titulo: "Entrevista a padres de familia",
  categoria: "Entrevista",
  descripcion:
    "Entrevista inicial oficial de Ludimente: ficha de identificación, antecedentes del desarrollo, ambiente familiar, historia médica y escolar.",
  instrucciones:
    "Se aplica en la primera cita con la madre, el padre o el tutor. Lo que no se conozca se deja en blanco.",
  secciones: [
    {
      titulo: "I. Ficha de identificación",
      campos: [
        { tipo: "texto", label: "Nombre del alumno", ancho: "completo" },
        { tipo: "texto", label: "Edad" },
        { tipo: "texto", label: "Fecha de nacimiento" },
        { tipo: "texto", label: "Sexo" },
        { tipo: "texto", label: "Domicilio", ancho: "completo" },
        { tipo: "texto", label: "Nombre de la escuela", ancho: "completo" },
        { tipo: "texto", label: "Grado" },
        { tipo: "texto", label: "Grupo" },
        { tipo: "texto", label: "Turno" },
        { tipo: "texto", label: "Ciclo escolar pronto a cursar" },
        { tipo: "texto", label: "Fecha de la entrevista" },
      ],
    },
    {
      titulo: "Datos de la madre",
      campos: [
        { tipo: "texto", label: "Nombre de la madre", ancho: "completo" },
        { tipo: "texto", label: "Edad" },
        { tipo: "texto", label: "Escolaridad" },
        { tipo: "texto", label: "Ocupación" },
        { tipo: "texto", label: "Teléfono" },
      ],
    },
    {
      titulo: "Datos del padre",
      campos: [
        { tipo: "texto", label: "Nombre del padre", ancho: "completo" },
        { tipo: "texto", label: "Edad" },
        { tipo: "texto", label: "Escolaridad" },
        { tipo: "texto", label: "Ocupación" },
        { tipo: "texto", label: "Teléfono" },
      ],
    },
    {
      titulo: "II. Antecedentes del desarrollo · Embarazo",
      campos: [
        { tipo: "texto", label: "No. de embarazo de la madre" },
        { tipo: "texto", label: "No. de gesta" },
        { tipo: "texto", label: "Abortos" },
        { tipo: "texto", label: "Causa del aborto" },
        {
          tipo: "checklist",
          label: "¿Embarazo planeado?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        {
          tipo: "lineas",
          label: "Actitud de la familia ante el embarazo",
          n: 2,
        },
        {
          tipo: "checklist",
          label: "Evolución del embarazo",
          opciones: [
            "Caídas",
            "Infecciones",
            "Problemas emocionales",
            "Intoxicaciones",
            "Amenaza de aborto",
            "Otros",
          ],
          columnas: 2,
        },
        {
          tipo: "checklist",
          label: "¿Tomó algún medicamento durante el embarazo?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        {
          tipo: "checklist",
          label: "¿Bajo prescripción médica?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "texto", label: "¿Cuál?", ancho: "completo" },
        {
          tipo: "lineas",
          label: "¿Qué alimentos comía durante el embarazo?",
          n: 2,
        },
      ],
    },
    {
      titulo: "Parto",
      campos: [
        { tipo: "texto", label: "Término del embarazo (semanas)" },
        { tipo: "texto", label: "Lugar del parto" },
        {
          tipo: "checklist",
          label: "Tipo de parto",
          opciones: ["Normal", "Cesárea"],
          columnas: 2,
        },
        {
          tipo: "checklist",
          label: "Método de anestesia",
          opciones: ["General", "Bloqueo", "Ninguna"],
          columnas: 3,
        },
        { tipo: "lineas", label: "Complicaciones durante el parto", n: 2 },
        { tipo: "texto", label: "Peso al nacer (kg)" },
        { tipo: "texto", label: "Talla al nacer (cm)" },
        { tipo: "texto", label: "Apgar" },
        { tipo: "texto", label: "Coloración" },
      ],
    },
    {
      titulo: "Desarrollo perinatal · Alimentación",
      campos: [
        {
          tipo: "checklist",
          label: "Alimentación al pecho",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "texto", label: "Pecho: hasta qué edad" },
        {
          tipo: "checklist",
          label: "Suplemento (fórmula)",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "texto", label: "Suplemento: hasta qué edad" },
        {
          tipo: "checklist",
          label: "¿Problemas de alimentación?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "lineas", label: "¿Cuáles?", n: 2 },
      ],
    },
    {
      titulo: "Motricidad y control de esfínteres · Edad en la que",
      campos: [
        { tipo: "texto", label: "Sostuvo la cabeza" },
        { tipo: "texto", label: "Se sentó" },
        { tipo: "texto", label: "Gateó" },
        { tipo: "texto", label: "Caminó solo" },
        { tipo: "texto", label: "Controló esfínteres" },
      ],
    },
    {
      titulo: "Lenguaje · Edad en la que",
      campos: [
        { tipo: "texto", label: "Emitió sus primeros balbuceos" },
        { tipo: "texto", label: "Pronunció sus primeras palabras" },
        { tipo: "texto", label: "Pronunció sus primeras frases" },
        {
          tipo: "lineas",
          label: "Describa el lenguaje del niño actualmente",
          n: 3,
        },
        {
          tipo: "checklist",
          label:
            "¿Su hijo se da a entender cuando habla con las demás personas?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
      ],
    },
    {
      titulo: "Ambiente familiar",
      campos: [
        {
          tipo: "checklist",
          label: "A) Estructura de la pareja",
          opciones: [
            "Casados",
            "Separados",
            "Divorciados",
            "Madre soltera",
            "Viuda",
            "Unión libre",
          ],
          columnas: 2,
        },
        {
          tipo: "texto",
          label: "B) Con quién vive el niño",
          ancho: "completo",
        },
        {
          tipo: "tabla",
          columnas: ["Hijos (nombre)", "Sexo", "Edad", "Escolaridad"],
          filas: 5,
        },
      ],
    },
    {
      titulo: "Relaciones familiares",
      campos: [
        { tipo: "lineas", label: "Describa la relación madre-hijo(a)", n: 2 },
        { tipo: "lineas", label: "Describa la relación padre-hijo(a)", n: 2 },
        { tipo: "lineas", label: "Describa la relación entre hermanos", n: 2 },
        {
          tipo: "lineas",
          label:
            "Describa la relación que establece con personas ajenas a la familia",
          n: 2,
        },
        {
          tipo: "texto",
          label: "¿Quién se hace cargo del niño el tiempo que permanece en casa?",
          ancho: "completo",
        },
        {
          tipo: "lineas",
          label:
            "Hechos significativos que hayan afectado el desarrollo emocional del niño (muerte, accidente, enfermedades, cambios de casa o de actividad)",
          n: 3,
        },
        {
          tipo: "lineas",
          label: "Actividades más frecuentes y tiempo que conviven juntos",
          n: 2,
        },
      ],
    },
    {
      titulo: "Situación económica y vivienda",
      campos: [
        {
          tipo: "texto",
          label: "¿Quién sostiene económicamente a la familia?",
          ancho: "completo",
        },
        { tipo: "texto", label: "Ingreso mensual aproximado" },
        {
          tipo: "checklist",
          label: "Casa",
          opciones: ["Propia", "Renta", "Prestada"],
          columnas: 3,
        },
        {
          tipo: "checklist",
          label: "Servicios con los que cuenta",
          opciones: ["Agua", "Luz", "Drenaje", "Calle pavimentada"],
          columnas: 2,
        },
        {
          tipo: "lineas",
          label:
            "Estructura de la casa (1 piso o más, fachada, habitaciones, etc.)",
          n: 2,
        },
      ],
    },
    {
      titulo: "Vida diaria y sueño",
      campos: [
        {
          tipo: "lineas",
          label: "¿Qué actividades realiza el niño en sus tiempos libres?",
          n: 2,
        },
        { tipo: "texto", label: "¿Qué le gusta?", ancho: "completo" },
        { tipo: "texto", label: "¿Qué le desagrada?", ancho: "completo" },
        { tipo: "texto", label: "Sueño diurno (hora)" },
        { tipo: "texto", label: "Sueño nocturno (hora)" },
        {
          tipo: "checklist",
          label: "El niño duerme en",
          opciones: ["Cama independiente", "Cama compartida"],
          columnas: 2,
        },
        { tipo: "texto", label: "¿Con quién?" },
        {
          tipo: "checklist",
          label: "¿Duerme tranquilo?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        {
          tipo: "checklist",
          label: "¿Cómo duerme?",
          opciones: [
            "Precisa la luz para dormir",
            "Sonambulismo",
            "Rechina los dientes",
            "Pesadillas",
          ],
          columnas: 2,
        },
        {
          tipo: "lineas",
          label:
            "¿Qué actividades logra realizar de manera independiente? (bañarse, vestirse, peinarse, etc.)",
          n: 2,
        },
      ],
    },
    {
      titulo: "Conductas frecuentes",
      campos: [
        {
          tipo: "checklist",
          label:
            "Marque si el niño ha presentado alguna de estas conductas con cierta frecuencia",
          opciones: [
            "Berrinche",
            "Llanto excesivo",
            "Agresividad",
            "Incontinencia intestinal",
            "Masturbación",
            "Rechaza los alimentos",
            "Orinarse en la cama",
            "Succión del pulgar",
            "Otro",
          ],
          columnas: 2,
        },
        { tipo: "texto", label: "Otro, ¿cuál?", ancho: "completo" },
        {
          tipo: "lineas",
          label: "Actitud asumida por los padres en los casos anteriores",
          n: 2,
        },
        {
          tipo: "lineas",
          label: "¿Qué actividades del hogar realiza su hijo?",
          n: 2,
        },
        { tipo: "lineas", label: "Describa a su hijo", n: 3 },
      ],
    },
    {
      titulo: "Antecedentes heredo-familiares",
      campos: [
        {
          tipo: "tabla-fija",
          etiquetaColumna: "Antecedente",
          filas: [
            "Alcoholismo",
            "Fármaco dependencia",
            "Epilepsia",
            "Condición mental",
            "Diabetes",
            "Enfermedades venéreas",
            "Hipoacusia",
            "Hipertensión",
            "Enfermedades emocionales",
            "Problemas de lenguaje",
            "Otros",
          ],
          columnas: ["¿Quién lo presenta? / Observaciones"],
        },
      ],
    },
    {
      titulo: "Historia médica",
      campos: [
        {
          tipo: "checklist",
          label: "¿El niño tiene todas las vacunas?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        {
          tipo: "checklist",
          label: "¿Se le ha realizado alguna operación?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "texto", label: "¿Cuál?" },
        { tipo: "texto", label: "¿A qué edad?" },
      ],
    },
    {
      titulo: "Padecimientos que ha sufrido el niño",
      campos: [
        {
          tipo: "tabla-fija",
          etiquetaColumna: "Padecimiento",
          filas: [
            "Convulsiones",
            "Problemas de audición",
            "Dolores de cabeza",
            "Problemas de ojo y oído",
            "Problemas de garganta",
            "Fiebres altas",
            "Problemas del corazón",
            "Deficiencias pulmonares",
            "Bronquitis",
            "Hernias",
            "Diarreas",
            "Alergia a los alimentos",
            "Problemas de obesidad",
            "Bajo peso",
            "Anemia",
            "Otros",
          ],
          columnas: ["¿Lo presentó? (Sí / No)", "Edad"],
        },
      ],
    },
    {
      titulo: "Historia escolar",
      campos: [
        { tipo: "texto", label: "Edad en que inició su vida escolar" },
        { tipo: "texto", label: "Años cursados en preescolar" },
        { tipo: "lineas", label: "Dificultades en preescolar", n: 2 },
        { tipo: "lineas", label: "Logros en preescolar", n: 2 },
        {
          tipo: "texto",
          label: "Relación con los maestros de preescolar",
          ancho: "completo",
        },
        {
          tipo: "texto",
          label: "Relación con sus compañeros de preescolar",
          ancho: "completo",
        },
        { tipo: "texto", label: "Años cursados en primaria" },
        { tipo: "lineas", label: "Dificultades en primaria", n: 2 },
        { tipo: "lineas", label: "Logros en primaria", n: 2 },
        {
          tipo: "texto",
          label: "Relación con los maestros de primaria",
          ancho: "completo",
        },
        {
          tipo: "texto",
          label: "Relación con sus compañeros de grupo",
          ancho: "completo",
        },
        {
          tipo: "checklist",
          label: "¿Falta con frecuencia a clases?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "texto", label: "¿Por qué?", ancho: "completo" },
        {
          tipo: "checklist",
          label: "¿Muestra interés por la escuela?",
          opciones: ["Sí", "No"],
          columnas: 2,
        },
        { tipo: "lineas", label: "Explique", n: 2 },
        {
          tipo: "lineas",
          label: "¿Ha reprobado algún grado? ¿Cuál y por qué?",
          n: 2,
        },
      ],
    },
    {
      titulo: "Apoyo en casa y aprovechamiento",
      campos: [
        {
          tipo: "lineas",
          label:
            "¿Cómo considera usted el nivel de aprovechamiento de su hijo en la escuela?",
          n: 2,
        },
        {
          tipo: "lineas",
          label:
            "¿Qué intentos de solución ha llevado a cabo para atender las dificultades de su hijo?",
          n: 2,
        },
        {
          tipo: "lineas",
          label: "¿Cómo motiva a su hijo para que aprenda?",
          n: 2,
        },
        {
          tipo: "texto",
          label: "¿Quién ayuda a su hijo a resolver sus tareas?",
          ancho: "completo",
        },
      ],
    },
    {
      titulo: "Observaciones generales",
      campos: [
        { tipo: "lineas", n: 6 },
        {
          tipo: "firmas",
          roles: ["Aplicado por", "Aplicado por", "Madre, padre o tutor"],
        },
      ],
    },
  ],
};
