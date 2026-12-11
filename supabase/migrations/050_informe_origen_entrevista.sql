-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 050 Sello de origen del informe psicopedagógico
--
--   El informe se genera a partir de la entrevista inicial del paciente.
--   Para poder comprobar que salió de la entrevista correcta, y avisar si
--   esa entrevista cambió después, el informe guarda de cuál se generó:
--
--   • entrevista_id             : entrevista usada para generar el borrador
--   • entrevista_actualizada_at : `updated_at` de esa entrevista en ese momento
--
--   Si la entrevista se modifica después, su `updated_at` ya no coincide
--   con el sello y el sistema avisa que el informe puede estar desactualizado.
--   Los informes anteriores quedan sin sello (null) y siguen funcionando.
--   Si se borra la entrevista, el informe se conserva (on delete set null).
-- ════════════════════════════════════════════════════════════

alter table informes_psicopedagogicos
  add column if not exists entrevista_id uuid
    references entrevistas_iniciales(id) on delete set null,
  add column if not exists entrevista_actualizada_at timestamptz;
