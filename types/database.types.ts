// ════════════════════════════════════════════════════════════
// Tipos de la base de datos Ludimente.
// Escritos a mano según supabase/migrations/*. Cuando exista un
// proyecto Supabase, regenerar con: npm run db:types
// ════════════════════════════════════════════════════════════

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Rol = "admin" | "psicologo" | "recepcionista";

export type EstatusPaciente =
  | "lista_espera"
  | "activo"
  | "en_evaluacion"
  | "en_intervencion"
  | "seguimiento"
  | "alta"
  | "inactivo";

export type TipoCita =
  | "evaluacion_inicial"
  | "entrevista_adultos"
  | "sesion_intervencion"
  | "terapia_lenguaje"
  | "terapia_ocupacional"
  | "terapia_conductual"
  | "terapia_psicologica_adultos"
  | "terapia_familiar"
  | "valoracion_neuropsicologica"
  | "devolucion_resultados"
  | "seguimiento"
  | "entrevista_padres"
  | "asesoria_escolar"
  | "taller"
  | "urgencia"
  | "otro";

export type ModalidadCita = "presencial" | "videollamada";

export type EstatusCita =
  | "programada"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "no_asistio"
  | "reagendada";

export type AreaTrabajo =
  | "lectura"
  | "escritura"
  | "matematicas"
  | "atencion"
  | "memoria"
  | "lenguaje"
  | "socio_emocional"
  | "motor"
  | "otro";

export type HumorPaciente =
  | "muy_bien"
  | "bien"
  | "regular"
  | "mal"
  | "muy_mal"
  | "feliz"
  | "contento"
  | "tranquilo"
  | "neutral"
  | "ansioso"
  | "nervioso"
  | "irritable"
  | "enojado"
  | "triste"
  | "frustrado"
  | "cansado"
  | "desregulado"
  | "euforico";

export type TipoPrueba =
  | "WISC-V"
  | "WPPSI-IV"
  | "BENDER-II"
  | "PROLEC-R"
  | "PROESC"
  | "TALE"
  | "ENFEN"
  | "CONNERS-3"
  | "BASC-3"
  | "VINELAND-3"
  | "BAYLEY-4"
  | "BEERY-VMI"
  | "STROOP"
  | "TOUR"
  | "OTRO";

export type EstatusEvaluacion =
  | "pendiente"
  | "en_proceso"
  | "calificada"
  | "entregada"
  | "archivada";

export type TipoDocumento =
  | "reporte_evaluacion"
  | "nota_sesion"
  | "consentimiento_informado"
  | "carta_referencia"
  | "estudio_medico"
  | "credencial"
  | "otro";

export type MetodoPago =
  | "efectivo"
  | "transferencia"
  | "tarjeta_debito"
  | "tarjeta_credito"
  | "otro";

export type EstatusPago = "pendiente" | "pagado" | "cancelado" | "reembolsado";

export type EstatusPlan = "activo" | "pausado" | "completado" | "cancelado";

export type AreaObjetivo =
  | "lenguaje"
  | "aprendizaje"
  | "conducta"
  | "motriz"
  | "socioemocional"
  | "atencion"
  | "autonomia"
  | "otro";

export type PrioridadObjetivo = "alta" | "media" | "baja";

export type EstatusObjetivo =
  | "pendiente"
  | "en_progreso"
  | "logrado"
  | "no_logrado";

export type CategoriaGasto =
  | "renta"
  | "servicios"
  | "nomina"
  | "material"
  | "equipo"
  | "marketing"
  | "impuestos"
  | "mantenimiento"
  | "otro";

type Timestamps = {
  created_at: string;
  updated_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          usuario: string;
          full_name: string;
          email: string | null;
          phone: string | null;
          avatar_url: string | null;
          role: Rol;
          especialidad: string | null;
          cedula_prof: string | null;
          color_agenda: string;
          activo: boolean;
          cupo_maximo: number;
        } & Timestamps;
        Insert: {
          id: string;
          usuario: string;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          role: Rol;
          especialidad?: string | null;
          cedula_prof?: string | null;
          color_agenda?: string;
          activo?: boolean;
          cupo_maximo?: number;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      pacientes: {
        Row: {
          id: string;
          numero_expediente: string;
          nombre: string;
          apellido_paterno: string;
          apellido_materno: string | null;
          fecha_nacimiento: string;
          sexo: "masculino" | "femenino" | "otro" | null;
          foto_url: string | null;
          escuela: string | null;
          grado_escolar: string | null;
          turno_escolar: "matutino" | "vespertino" | "otro" | null;
          motivo_consulta: string;
          diagnostico_principal: string | null;
          diagnosticos_secundarios: string[] | null;
          psicologo_asignado_id: string | null;
          estatus: EstatusPaciente;
          fecha_ingreso: string;
          fecha_alta: string | null;
          notas_generales: string | null;
          alergias: string | null;
          medicamentos: string | null;
          informacion_medica: string | null;
          antecedentes: string | null;
          terapeutas_compartidos: string[];
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          numero_expediente?: string;
          nombre: string;
          apellido_paterno: string;
          apellido_materno?: string | null;
          fecha_nacimiento: string;
          sexo?: "masculino" | "femenino" | "otro" | null;
          foto_url?: string | null;
          escuela?: string | null;
          grado_escolar?: string | null;
          turno_escolar?: "matutino" | "vespertino" | "otro" | null;
          motivo_consulta: string;
          diagnostico_principal?: string | null;
          diagnosticos_secundarios?: string[] | null;
          psicologo_asignado_id?: string | null;
          estatus?: EstatusPaciente;
          fecha_ingreso?: string;
          fecha_alta?: string | null;
          notas_generales?: string | null;
          alergias?: string | null;
          medicamentos?: string | null;
          informacion_medica?: string | null;
          antecedentes?: string | null;
          terapeutas_compartidos?: string[];
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pacientes"]["Insert"]>;
        Relationships: [];
      };
      planeaciones: {
        Row: {
          id: string;
          paciente_id: string;
          terapeuta_id: string | null;
          dia_semana: number;
          horario: string | null;
          objetivos: string | null;
          inicio: string | null;
          desarrollo: string | null;
          cierre: string | null;
          materiales: string | null;
          notas: string | null;
          activo: boolean;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          terapeuta_id?: string | null;
          dia_semana?: number;
          horario?: string | null;
          objetivos?: string | null;
          inicio?: string | null;
          desarrollo?: string | null;
          cierre?: string | null;
          materiales?: string | null;
          notas?: string | null;
          activo?: boolean;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["planeaciones"]["Insert"]>;
        Relationships: [];
      };
      tamizajes: {
        Row: {
          id: string;
          paciente_id: string;
          evaluador_id: string | null;
          fecha: string;
          areas: Json;
          observaciones: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          evaluador_id?: string | null;
          fecha?: string;
          areas?: Json;
          observaciones?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["tamizajes"]["Insert"]>;
        Relationships: [];
      };
      formatos_llenados: {
        Row: {
          id: string;
          paciente_id: string;
          formato_id: string;
          titulo: string;
          respuestas: Json;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          formato_id: string;
          titulo: string;
          respuestas?: Json;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["formatos_llenados"]["Insert"]>;
        Relationships: [];
      };
      entrevistas_iniciales: {
        Row: {
          id: string;
          /** null = entrevista aún sin asignar a un expediente (migración 051). */
          paciente_id: string | null;
          datos: Json;
          estatus: "borrador" | "por_revisar" | "completa";
          firma_informante: string | null;
          asignada_at: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id?: string | null;
          datos?: Json;
          estatus?: "borrador" | "por_revisar" | "completa";
          firma_informante?: string | null;
          asignada_at?: string | null;
          created_by?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["entrevistas_iniciales"]["Insert"]
        >;
        Relationships: [];
      };
      pruebas_aplicadas: {
        Row: {
          id: string;
          paciente_id: string;
          prueba: "plon_r";
          fecha_aplicacion: string;
          aplicador: string | null;
          datos: Json;
          observaciones: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          prueba: "plon_r";
          fecha_aplicacion?: string;
          aplicador?: string | null;
          datos?: Json;
          observaciones?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pruebas_aplicadas"]["Insert"]>;
        Relationships: [];
      };
      pruebas_baremos: {
        Row: {
          prueba: "plon_r";
          edad: number;
          area: "fonologia" | "morfologia_sintaxis" | "contenido" | "uso" | "total";
          max_puntos: number | null;
          corte_retraso: number | null;
          corte_mejorar: number | null;
          updated_at: string | null;
        };
        Insert: {
          prueba: "plon_r";
          edad: number;
          area: "fonologia" | "morfologia_sintaxis" | "contenido" | "uso" | "total";
          max_puntos?: number | null;
          corte_retraso?: number | null;
          corte_mejorar?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["pruebas_baremos"]["Insert"]>;
        Relationships: [];
      };
      informes_psicopedagogicos: {
        Row: {
          id: string;
          paciente_id: string;
          secciones: Json;
          evaluadoras: string[];
          compartido_portal: boolean;
          estatus: "borrador" | "final";
          /** Entrevista de la que se generó el borrador (migración 050). */
          entrevista_id: string | null;
          /** `updated_at` de esa entrevista al generar el borrador. */
          entrevista_actualizada_at: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          secciones?: Json;
          evaluadoras?: string[];
          compartido_portal?: boolean;
          estatus?: "borrador" | "final";
          entrevista_id?: string | null;
          entrevista_actualizada_at?: string | null;
          created_by?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["informes_psicopedagogicos"]["Insert"]
        >;
        Relationships: [];
      };
      portadas_informe: {
        Row: {
          id: string;
          paciente_id: string | null;
          titulo: string;
          subtitulo: string | null;
          nombre_paciente: string;
          edad: string | null;
          grado: string | null;
          escuela: string | null;
          evaluadores: string[];
          fecha_informe: string | null;
          numero_expediente: string | null;
          /** Filas extra: [{ etiqueta, valor }] */
          campos_extra: Json;
          notas: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id?: string | null;
          titulo?: string;
          subtitulo?: string | null;
          nombre_paciente: string;
          edad?: string | null;
          grado?: string | null;
          escuela?: string | null;
          evaluadores?: string[];
          fecha_informe?: string | null;
          numero_expediente?: string | null;
          campos_extra?: Json;
          notas?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["portadas_informe"]["Insert"]>;
        Relationships: [];
      };
      tutores: {
        Row: {
          id: string;
          paciente_id: string;
          nombre_completo: string;
          parentesco: string;
          telefono_principal: string;
          telefono_alternativo: string | null;
          email: string | null;
          ocupacion: string | null;
          nivel_estudios: string | null;
          es_contacto_principal: boolean;
          vive_con_paciente: boolean;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          nombre_completo: string;
          parentesco: string;
          telefono_principal: string;
          telefono_alternativo?: string | null;
          email?: string | null;
          ocupacion?: string | null;
          nivel_estudios?: string | null;
          es_contacto_principal?: boolean;
          vive_con_paciente?: boolean;
          notas?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["tutores"]["Insert"]>;
        Relationships: [];
      };
      citas: {
        Row: {
          id: string;
          paciente_id: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          psicologo_id: string;
          fecha_inicio: string;
          fecha_fin: string;
          tipo: TipoCita;
          modalidad: ModalidadCita;
          estatus: EstatusCita;
          motivo_cancelacion: string | null;
          notas_previas: string | null;
          recordatorio_whatsapp_generado: boolean;
          recordatorio_whatsapp_enviado: boolean;
          fecha_recordatorio_enviado: string | null;
          recordatorio_enviado_por: string | null;
          cita_original_id: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id?: string | null;
          contacto_nombre?: string | null;
          contacto_telefono?: string | null;
          psicologo_id: string;
          fecha_inicio: string;
          fecha_fin: string;
          tipo: TipoCita;
          modalidad?: ModalidadCita;
          estatus?: EstatusCita;
          motivo_cancelacion?: string | null;
          notas_previas?: string | null;
          recordatorio_whatsapp_generado?: boolean;
          recordatorio_whatsapp_enviado?: boolean;
          fecha_recordatorio_enviado?: string | null;
          recordatorio_enviado_por?: string | null;
          cita_original_id?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["citas"]["Insert"]>;
        Relationships: [];
      };
      sesiones: {
        Row: {
          id: string;
          cita_id: string | null;
          paciente_id: string;
          psicologo_id: string;
          fecha_sesion: string;
          numero_sesion: number;
          area_trabajo: AreaTrabajo | null;
          objetivos_sesion: string;
          desarrollo_sesion: string;
          tecnicas_utilizadas: string[] | null;
          materiales_usados: string[] | null;
          observaciones_conducta: string | null;
          logros_sesion: string | null;
          dificultades_encontradas: string | null;
          humor_paciente: HumorPaciente | null;
          tuvo_desborde: boolean;
          desborde_notas: string | null;
          nivel_participacion: number | null;
          plan_siguiente_sesion: string | null;
          recomendaciones_casa: string | null;
          borrador: boolean;
          auto_guardado_at: string | null;
          finalizada_at: string | null;
          deleted_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          cita_id?: string | null;
          paciente_id: string;
          psicologo_id: string;
          fecha_sesion: string;
          numero_sesion?: number;
          area_trabajo?: AreaTrabajo | null;
          objetivos_sesion: string;
          desarrollo_sesion: string;
          tecnicas_utilizadas?: string[] | null;
          materiales_usados?: string[] | null;
          observaciones_conducta?: string | null;
          logros_sesion?: string | null;
          dificultades_encontradas?: string | null;
          humor_paciente?: HumorPaciente | null;
          tuvo_desborde?: boolean;
          desborde_notas?: string | null;
          nivel_participacion?: number | null;
          plan_siguiente_sesion?: string | null;
          recomendaciones_casa?: string | null;
          borrador?: boolean;
          auto_guardado_at?: string | null;
          finalizada_at?: string | null;
          deleted_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["sesiones"]["Insert"]>;
        Relationships: [];
      };
      evaluaciones: {
        Row: {
          id: string;
          paciente_id: string;
          psicologo_id: string;
          tipo_prueba: TipoPrueba;
          nombre_personalizado: string | null;
          fecha_aplicacion: string;
          fecha_calificacion: string | null;
          fecha_entrega: string | null;
          resultados_raw: Json | null;
          resultados_escalares: Json | null;
          resultados_indices: Json | null;
          ci_total: number | null;
          interpretacion_cualitativa: string | null;
          fortalezas: string[] | null;
          areas_oportunidad: string[] | null;
          recomendaciones: string | null;
          estatus: EstatusEvaluacion;
          deleted_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          psicologo_id: string;
          tipo_prueba: TipoPrueba;
          nombre_personalizado?: string | null;
          fecha_aplicacion: string;
          fecha_calificacion?: string | null;
          fecha_entrega?: string | null;
          resultados_raw?: Json | null;
          resultados_escalares?: Json | null;
          resultados_indices?: Json | null;
          ci_total?: number | null;
          interpretacion_cualitativa?: string | null;
          fortalezas?: string[] | null;
          areas_oportunidad?: string[] | null;
          recomendaciones?: string | null;
          estatus?: EstatusEvaluacion;
          deleted_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["evaluaciones"]["Insert"]>;
        Relationships: [];
      };
      evaluacion_subpruebas: {
        Row: {
          id: string;
          evaluacion_id: string;
          nombre_subprueba: string;
          puntuacion_directa: number | null;
          puntuacion_escalar: number | null;
          percentil: number | null;
          categoria: string | null;
          notas: string | null;
        };
        Insert: {
          id?: string;
          evaluacion_id: string;
          nombre_subprueba: string;
          puntuacion_directa?: number | null;
          puntuacion_escalar?: number | null;
          percentil?: number | null;
          categoria?: string | null;
          notas?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["evaluacion_subpruebas"]["Insert"]
        >;
        Relationships: [];
      };
      documentos: {
        Row: {
          id: string;
          paciente_id: string;
          evaluacion_id: string | null;
          sesion_id: string | null;
          nombre_display: string;
          nombre_archivo: string;
          tipo: TipoDocumento;
          storage_path: string;
          mime_type: string | null;
          tamanio_bytes: number | null;
          version: number;
          visible_portal_padres: boolean;
          subido_por: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          evaluacion_id?: string | null;
          sesion_id?: string | null;
          nombre_display: string;
          nombre_archivo: string;
          tipo: TipoDocumento;
          storage_path: string;
          mime_type?: string | null;
          tamanio_bytes?: number | null;
          version?: number;
          visible_portal_padres?: boolean;
          subido_por?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["documentos"]["Insert"]>;
        Relationships: [];
      };
      pagos: {
        Row: {
          id: string;
          paciente_id: string;
          cita_id: string | null;
          concepto: string;
          monto: number;
          descuento: number;
          monto_final: number;
          metodo_pago: MetodoPago;
          estatus: EstatusPago;
          fecha_pago: string | null;
          referencia: string | null;
          notas: string | null;
          paquete_paciente_id: string | null;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          paciente_id: string;
          cita_id?: string | null;
          concepto: string;
          monto: number;
          descuento?: number;
          metodo_pago: MetodoPago;
          estatus?: EstatusPago;
          fecha_pago?: string | null;
          referencia?: string | null;
          notas?: string | null;
          paquete_paciente_id?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pagos"]["Insert"]>;
        Relationships: [];
      };
      audit_log: {
        Row: {
          id: string;
          tabla: string;
          registro_id: string;
          accion: "INSERT" | "UPDATE" | "DELETE" | "VIEW";
          usuario_id: string | null;
          datos_antes: Json | null;
          datos_despues: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tabla: string;
          registro_id: string;
          accion: "INSERT" | "UPDATE" | "DELETE" | "VIEW";
          usuario_id?: string | null;
          datos_antes?: Json | null;
          datos_despues?: Json | null;
          ip_address?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["audit_log"]["Insert"]>;
        Relationships: [];
      };
      portal_accesos: {
        Row: {
          id: string;
          tutor_id: string;
          paciente_id: string;
          codigo_acceso: string;
          pin_hash: string | null;
          activo: boolean;
          ultimo_acceso: string | null;
          created_at: string;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          paciente_id: string;
          codigo_acceso: string;
          pin_hash?: string | null;
          activo?: boolean;
          ultimo_acceso?: string | null;
          expires_at?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["portal_accesos"]["Insert"]
        >;
        Relationships: [];
      };
      configuracion: {
        Row: {
          id: string;
          nombre_consultorio: string;
          slogan: string;
          logo_url: string | null;
          direccion: string | null;
          telefono: string | null;
          email: string | null;
          sitio_web: string | null;
          instagram: string | null;
          facebook: string | null;
          /** Imagen de hoja membretada subida al bucket `marca` (opcional). */
          membrete_url: string | null;
          horario_inicio: string;
          horario_fin: string;
          dias_laborales: string[];
          duracion_sesion_mins: number;
          precio_sesion_default: number;
          moneda: string;
          plantilla_recordatorio: string;
          plantilla_confirmacion: string;
          plantilla_bienvenida: string;
        } & Timestamps;
        Insert: Partial<Database["public"]["Tables"]["configuracion"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["configuracion"]["Row"]>;
        Relationships: [];
      };
      precios_citas: {
        Row: {
          id: string;
          tipo: TipoCita;
          precio: number;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          tipo: TipoCita;
          precio?: number;
          updated_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["precios_citas"]["Insert"]>;
        Relationships: [];
      };
      paquetes: {
        Row: {
          id: string;
          nombre: string;
          num_sesiones: number;
          precio: number;
          activo: boolean;
        } & Timestamps;
        Insert: {
          id?: string;
          nombre: string;
          num_sesiones: number;
          precio: number;
          activo?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["paquetes"]["Insert"]>;
        Relationships: [];
      };
      paquetes_paciente: {
        Row: {
          id: string;
          paciente_id: string;
          paquete_id: string | null;
          nombre: string;
          sesiones_totales: number;
          sesiones_usadas: number;
          precio_total: number;
          fecha: string | null;
          notas: string | null;
          modalidad: "mensual" | "quincenal";
          fecha_inicio: string | null;
          fecha_corte: string | null;
          renovacion_automatica: boolean;
          renovado_de: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          paquete_id?: string | null;
          nombre: string;
          sesiones_totales: number;
          sesiones_usadas?: number;
          precio_total: number;
          fecha?: string | null;
          notas?: string | null;
          modalidad?: "mensual" | "quincenal";
          fecha_inicio?: string | null;
          fecha_corte?: string | null;
          renovacion_automatica?: boolean;
          renovado_de?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["paquetes_paciente"]["Insert"]
        >;
        Relationships: [];
      };
      abonos: {
        Row: {
          id: string;
          pago_id: string | null;
          paquete_paciente_id: string;
          monto: number;
          metodo_pago: string;
          fecha: string;
          referencia: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pago_id?: string | null;
          paquete_paciente_id: string;
          monto: number;
          metodo_pago?: string;
          fecha?: string;
          referencia?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["abonos"]["Insert"]>;
        Relationships: [];
      };
      solicitudes_cita: {
        Row: {
          id: string;
          paciente_id: string;
          tutor_id: string | null;
          fecha_preferida: string | null;
          nota: string | null;
          estatus: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          tutor_id?: string | null;
          fecha_preferida?: string | null;
          nota?: string | null;
          estatus?: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["solicitudes_cita"]["Insert"]
        >;
        Relationships: [];
      };
      notificaciones: {
        Row: {
          id: string;
          user_id: string | null;
          rol: string | null;
          titulo: string;
          mensaje: string | null;
          tipo: string;
          enlace: string | null;
          leida: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          rol?: string | null;
          titulo: string;
          mensaje?: string | null;
          tipo?: string;
          enlace?: string | null;
          leida?: boolean;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["notificaciones"]["Insert"]
        >;
        Relationships: [];
      };
      planes_intervencion: {
        Row: {
          id: string;
          paciente_id: string;
          psicologo_id: string | null;
          titulo: string;
          diagnostico_base: string | null;
          descripcion: string | null;
          fecha_inicio: string;
          fecha_fin_estimada: string | null;
          estatus: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          psicologo_id?: string | null;
          titulo: string;
          diagnostico_base?: string | null;
          descripcion?: string | null;
          fecha_inicio?: string;
          fecha_fin_estimada?: string | null;
          estatus?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["planes_intervencion"]["Insert"]
        >;
        Relationships: [];
      };
      objetivos_intervencion: {
        Row: {
          id: string;
          plan_id: string;
          descripcion: string;
          area: string;
          prioridad: string;
          estatus: string;
          progreso: number;
          fecha_meta: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          plan_id: string;
          descripcion: string;
          area?: string;
          prioridad?: string;
          estatus?: string;
          progreso?: number;
          fecha_meta?: string | null;
          orden?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["objetivos_intervencion"]["Insert"]
        >;
        Relationships: [];
      };
      recursos: {
        Row: {
          id: string;
          titulo: string;
          descripcion: string | null;
          categoria: string;
          url: string | null;
          contenido: string | null;
          etiquetas: string[];
          edad_min: number | null;
          edad_max: number | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          titulo: string;
          descripcion?: string | null;
          categoria?: string;
          url?: string | null;
          contenido?: string | null;
          etiquetas?: string[];
          edad_min?: number | null;
          edad_max?: number | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["recursos"]["Insert"]>;
        Relationships: [];
      };
      inventario_items: {
        Row: {
          id: string;
          nombre: string;
          categoria: string;
          cantidad: number;
          ubicacion: string | null;
          estado: string;
          prestado_a: string | null;
          fecha_prestamo: string | null;
          notas: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          categoria?: string;
          cantidad?: number;
          ubicacion?: string | null;
          estado?: string;
          prestado_a?: string | null;
          fecha_prestamo?: string | null;
          notas?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["inventario_items"]["Insert"]
        >;
        Relationships: [];
      };
      consentimientos: {
        Row: {
          id: string;
          paciente_id: string;
          tipo: string;
          titulo: string;
          contenido: string | null;
          firmado: boolean;
          firmante_nombre: string | null;
          firmante_parentesco: string | null;
          firma_data: string | null;
          firmado_at: string | null;
          requiere_decision: boolean;
          decision: "acepta" | "no_acepta" | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          tipo?: string;
          titulo: string;
          contenido?: string | null;
          firmado?: boolean;
          firmante_nombre?: string | null;
          firmante_parentesco?: string | null;
          firma_data?: string | null;
          firmado_at?: string | null;
          requiere_decision?: boolean;
          decision?: "acepta" | "no_acepta" | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["consentimientos"]["Insert"]
        >;
        Relationships: [];
      };
      reportes_progreso: {
        Row: {
          id: string;
          paciente_id: string;
          plan_id: string | null;
          psicologo_id: string | null;
          titulo: string;
          periodo_inicio: string | null;
          periodo_fin: string | null;
          resumen: string | null;
          logros: string | null;
          recomendaciones: string | null;
          objetivos_snapshot: Json;
          compartido: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          paciente_id: string;
          plan_id?: string | null;
          psicologo_id?: string | null;
          titulo: string;
          periodo_inicio?: string | null;
          periodo_fin?: string | null;
          resumen?: string | null;
          logros?: string | null;
          recomendaciones?: string | null;
          objetivos_snapshot?: Json;
          compartido?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["reportes_progreso"]["Insert"]
        >;
        Relationships: [];
      };
      gastos: {
        Row: {
          id: string;
          categoria: string;
          concepto: string;
          monto: number;
          fecha: string;
          metodo_pago: string;
          proveedor: string | null;
          notas: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          categoria?: string;
          concepto: string;
          monto: number;
          fecha?: string;
          metodo_pago?: string;
          proveedor?: string | null;
          notas?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["gastos"]["Insert"]>;
        Relationships: [];
      };
      objetivo_seguimientos: {
        Row: {
          id: string;
          objetivo_id: string;
          fecha: string;
          progreso: number;
          nota: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          objetivo_id: string;
          fecha?: string;
          progreso: number;
          nota?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["objetivo_seguimientos"]["Insert"]
        >;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      generar_numero_expediente: {
        Args: Record<string, never>;
        Returns: string;
      };
      crear_paciente_con_tutores: {
        Args: { p_paciente: Json; p_tutores: Json };
        Returns: string;
      };
      auth_role: { Args: Record<string, never>; Returns: string };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_clinico: { Args: Record<string, never>; Returns: boolean };
      portal_gen_codigo: { Args: Record<string, never>; Returns: string };
      portal_generar_acceso: {
        Args: { p_tutor_id: string; p_paciente_id: string; p_pin: string };
        Returns: string;
      };
      portal_login: {
        Args: { p_codigo: string; p_pin: string };
        Returns: {
          acceso_id: string;
          pac_id: string;
          pac_nombre: string;
          tut_nombre: string;
        }[];
      };
      registrar_vista_expediente: {
        Args: { p_paciente_id: string };
        Returns: undefined;
      };
      renovar_paquetes: {
        Args: Record<string, never>;
        Returns: number;
      };
      completar_cita: {
        Args: { p_cita_id: string };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

// ── Helpers de conveniencia ──
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
