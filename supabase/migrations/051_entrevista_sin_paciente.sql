-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 051 Entrevista inicial sin paciente
--
--   La entrevista inicial se hace ANTES de registrar al niño en el
--   sistema. Por eso `paciente_id` pasa a ser opcional: la entrevista
--   se captura suelta y, cuando el niño ya tiene expediente, se asigna.
--
--   • paciente_id  : ahora puede ser null (entrevista sin asignar)
--   • asignada_at  : cuándo se ligó a un expediente
--
--   La restricción `unique (paciente_id)` se conserva: un paciente sigue
--   teniendo una sola entrevista, y Postgres permite varios null.
--   Las políticas RLS no cambian (lectura equipo, gestión admin/clínico).
-- ════════════════════════════════════════════════════════════

alter table entrevistas_iniciales
  alter column paciente_id drop not null;

alter table entrevistas_iniciales
  add column if not exists asignada_at timestamptz;

create index if not exists idx_entrevistas_sin_paciente
  on entrevistas_iniciales (updated_at desc)
  where paciente_id is null;
