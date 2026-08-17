-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 040 Hoja membretada oficial y portadas de informe
--
--   A) `configuracion` gana los datos que aparecen en el pie de la
--      hoja membretada (Instagram / Facebook) y la ruta opcional de
--      una imagen de hoja membretada subida por el consultorio, que
--      sustituye al membrete dibujado cuando existe.
--
--   B) Bucket público `marca`: ahí vive esa hoja membretada (PNG/JPG)
--      para que las ventanas de impresión puedan cargarla por URL.
--
--   C) `portadas_informe`: la portada del informe psicopedagógico.
--      Las terapeutas capturan aquí nombre del paciente, edad, grado,
--      evaluadores, fecha y número de expediente (más los campos
--      extra que necesiten) y esa portada se imprime sola o como
--      primera página de cualquier formato.
-- ════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────
-- A. Datos de marca en la configuración
-- ─────────────────────────────────────────
alter table configuracion add column if not exists instagram    text;
alter table configuracion add column if not exists facebook     text;
alter table configuracion add column if not exists membrete_url text;

-- Semilla con los datos de la papelería real (editables en Configuración).
update configuracion
   set instagram = coalesce(nullif(instagram, ''), '@ludimente.puebla'),
       facebook  = coalesce(nullif(facebook, ''), 'ludimente.puebla'),
       email     = coalesce(nullif(email, ''), 'ludimente.consultorio@gmail.com'),
       telefono  = coalesce(nullif(telefono, ''), '22 24 81 16 79'),
       slogan    = coalesce(nullif(slogan, ''), 'Donde aprender es jugar');

-- ─────────────────────────────────────────
-- B. Bucket de marca (hoja membretada)
-- ─────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('marca', 'marca', true)
on conflict (id) do nothing;

drop policy if exists marca_select on storage.objects;
drop policy if exists marca_insert on storage.objects;
drop policy if exists marca_update on storage.objects;
drop policy if exists marca_delete on storage.objects;

-- Lectura pública: la ventana de impresión carga la imagen sin sesión.
create policy marca_select on storage.objects
  for select to public using (bucket_id = 'marca');
-- Solo administración cambia la papelería del consultorio.
create policy marca_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'marca' and public.is_admin());
create policy marca_update on storage.objects
  for update to authenticated using (bucket_id = 'marca' and public.is_admin());
create policy marca_delete on storage.objects
  for delete to authenticated using (bucket_id = 'marca' and public.is_admin());

-- ─────────────────────────────────────────
-- C. Portadas de informe
-- ─────────────────────────────────────────
create table if not exists portadas_informe (
  id                uuid primary key default gen_random_uuid(),
  -- Opcional: la portada puede llenarse a mano sin paciente en sistema.
  paciente_id       uuid references pacientes(id) on delete set null,
  titulo            text not null default 'INFORME PSICOPEDAGÓGICO',
  subtitulo         text,
  nombre_paciente   text not null,
  edad              text,
  grado             text,
  escuela           text,
  evaluadores       text[] not null default '{}',
  fecha_informe     date,
  numero_expediente text,
  -- Filas adicionales de la portada: [{"etiqueta":"…","valor":"…"}]
  campos_extra      jsonb not null default '[]'::jsonb,
  notas             text,
  created_by        uuid references profiles(id),
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);
create index if not exists idx_portada_paciente on portadas_informe(paciente_id);

drop trigger if exists trg_updated_at on portadas_informe;
create trigger trg_updated_at before update on portadas_informe
  for each row execute function public.set_updated_at();

alter table portadas_informe enable row level security;

drop policy if exists portada_lectura on portadas_informe;
create policy portada_lectura on portadas_informe
  for select to authenticated using (true);

drop policy if exists portada_gestion on portadas_informe;
create policy portada_gestion on portadas_informe
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

do $$
begin
  execute 'drop trigger if exists trg_audit on portadas_informe';
  execute 'create trigger trg_audit after insert or update or delete on portadas_informe '
       || 'for each row execute function public.fn_audit()';
end$$;
