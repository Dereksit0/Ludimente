-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 052 Pruebas aplicadas (PLON-R) y sus baremos
--
--   • pruebas_aplicadas : cada aplicación de una prueba a un paciente.
--       `datos` guarda lo capturado (puntuación directa por área, nivel
--       elegido a mano y notas). Los RESULTADOS no se guardan: se calculan
--       al leer, con los baremos vigentes.
--   • pruebas_baremos   : puntos de corte de la prueba por edad y área.
--       Vienen del manual de la prueba y se capturan desde la app; no se
--       inventan valores de fábrica.
--
--   RLS: lectura para el equipo; gestión solo admin y equipo clínico.
--   Todo cambio queda en auditoría.
-- ════════════════════════════════════════════════════════════

create table if not exists pruebas_aplicadas (
  id               uuid primary key default gen_random_uuid(),
  paciente_id      uuid not null references pacientes(id) on delete cascade,
  prueba           text not null check (prueba in ('plon_r')),
  fecha_aplicacion date not null default current_date,
  aplicador        text,
  datos            jsonb not null default '{}'::jsonb,
  observaciones    text,
  created_by       uuid references profiles(id),
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create index if not exists idx_pruebas_aplicadas_paciente
  on pruebas_aplicadas (paciente_id, fecha_aplicacion desc);

create table if not exists pruebas_baremos (
  prueba        text not null check (prueba in ('plon_r')),
  edad          int  not null check (edad between 3 and 5),
  area          text not null
                  check (area in ('fonologia', 'morfologia_sintaxis', 'contenido', 'uso', 'total')),
  max_puntos    int  check (max_puntos is null or max_puntos >= 0),
  -- Hasta esta puntuación (incluida) el nivel es «Retraso».
  corte_retraso int  check (corte_retraso is null or corte_retraso >= 0),
  -- Hasta esta puntuación (incluida) es «Necesita mejorar»; más es «Normal».
  corte_mejorar int  check (corte_mejorar is null or corte_mejorar >= 0),
  updated_at    timestamptz default now(),
  primary key (prueba, edad, area),
  check (corte_retraso is null or corte_mejorar is null or corte_retraso <= corte_mejorar)
);

do $$
declare t text;
begin
  foreach t in array array['pruebas_aplicadas', 'pruebas_baremos'] loop
    execute format('drop trigger if exists trg_updated_at on %I', t);
    execute format(
      'create trigger trg_updated_at before update on %I for each row execute function public.set_updated_at()', t);
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_lectura', t);
    execute format(
      'create policy %I on %I for select to authenticated using (true)', t || '_lectura', t);
    execute format('drop policy if exists %I on %I', t || '_gestion', t);
    execute format(
      'create policy %I on %I for all to authenticated '
      || 'using (public.is_admin() or public.is_clinico()) '
      || 'with check (public.is_admin() or public.is_clinico())', t || '_gestion', t);
  end loop;
end$$;

-- Auditoría solo donde la tabla tiene `id` (pruebas_baremos usa llave compuesta).
do $$
begin
  execute 'drop trigger if exists trg_audit on pruebas_aplicadas';
  execute 'create trigger trg_audit after insert or update or delete on pruebas_aplicadas '
       || 'for each row execute function public.fn_audit()';
end$$;
