-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 047 Portal de padres: entrevista e informe
--
--   A) La familia puede llenar la entrevista inicial desde el portal.
--      Al enviarla queda en `por_revisar` hasta que la terapeuta la
--      revisa y la marca como `completa`.
--   B) El informe psicopedagógico llega al portal solo si la terapeuta
--      lo comparte a propósito (`compartido_portal`) y está en `final`.
-- ════════════════════════════════════════════════════════════

alter table entrevistas_iniciales
  drop constraint if exists entrevistas_iniciales_estatus_check;
alter table entrevistas_iniciales
  add constraint entrevistas_iniciales_estatus_check
  check (estatus in ('borrador', 'por_revisar', 'completa'));

alter table informes_psicopedagogicos
  add column if not exists compartido_portal boolean not null default false;
