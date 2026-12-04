-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 045 Entrevista inicial estructurada
--
--   La entrevista a padres deja de ser un formato de texto libre y pasa
--   a guardarse por campo (casillas, opciones, edades), una por paciente.
--   Así el informe psicopedagógico puede leerla de forma confiable.
--
--   • datos            : respuestas por campo (jsonb)
--   • estatus          : borrador → completa
--   • firma_informante : firma de la madre, padre o tutor (PNG base64)
--
--   RLS igual que `formatos_llenados`: lectura para el equipo y gestión
--   solo para admin y equipo clínico. Todo cambio queda en auditoría.
-- ════════════════════════════════════════════════════════════

create table if not exists entrevistas_iniciales (
  id               uuid primary key default gen_random_uuid(),
  paciente_id      uuid not null unique references pacientes(id) on delete cascade,
  datos            jsonb not null default '{}'::jsonb,
  estatus          text not null default 'borrador'
                     check (estatus in ('borrador', 'completa')),
  firma_informante text,
  created_by       uuid references profiles(id),
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

drop trigger if exists trg_updated_at on entrevistas_iniciales;
create trigger trg_updated_at before update on entrevistas_iniciales
  for each row execute function public.set_updated_at();

alter table entrevistas_iniciales enable row level security;

drop policy if exists entrevista_lectura on entrevistas_iniciales;
create policy entrevista_lectura on entrevistas_iniciales
  for select to authenticated using (true);

drop policy if exists entrevista_gestion on entrevistas_iniciales;
create policy entrevista_gestion on entrevistas_iniciales
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

do $$
begin
  execute 'drop trigger if exists trg_audit on entrevistas_iniciales';
  execute 'create trigger trg_audit after insert or update or delete on entrevistas_iniciales '
       || 'for each row execute function public.fn_audit()';
end$$;
