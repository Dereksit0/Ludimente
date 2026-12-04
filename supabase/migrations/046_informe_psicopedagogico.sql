-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 046 Informe psicopedagógico
--
--   Un informe por paciente, generado como borrador a partir de la
--   entrevista inicial y editable por la terapeuta antes de finalizarlo.
--
--   • secciones   : [{ id, titulo, texto }] en el orden del informe
--   • evaluadoras : nombres que firman (y aparecen en la portada)
--   • estatus     : borrador → final
--
--   RLS igual que la entrevista: lectura para el equipo, gestión solo
--   para admin y equipo clínico. Todo cambio queda en auditoría.
-- ════════════════════════════════════════════════════════════

create table if not exists informes_psicopedagogicos (
  id           uuid primary key default gen_random_uuid(),
  paciente_id  uuid not null unique references pacientes(id) on delete cascade,
  secciones    jsonb not null default '[]'::jsonb,
  evaluadoras  text[] not null default '{}',
  estatus      text not null default 'borrador'
                 check (estatus in ('borrador', 'final')),
  created_by   uuid references profiles(id),
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

drop trigger if exists trg_updated_at on informes_psicopedagogicos;
create trigger trg_updated_at before update on informes_psicopedagogicos
  for each row execute function public.set_updated_at();

alter table informes_psicopedagogicos enable row level security;

drop policy if exists informe_lectura on informes_psicopedagogicos;
create policy informe_lectura on informes_psicopedagogicos
  for select to authenticated using (true);

drop policy if exists informe_gestion on informes_psicopedagogicos;
create policy informe_gestion on informes_psicopedagogicos
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

do $$
begin
  execute 'drop trigger if exists trg_audit on informes_psicopedagogicos';
  execute 'create trigger trg_audit after insert or update or delete on informes_psicopedagogicos '
       || 'for each row execute function public.fn_audit()';
end$$;
