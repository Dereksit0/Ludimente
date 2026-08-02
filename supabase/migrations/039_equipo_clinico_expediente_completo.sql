-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 039 Expediente compartido + panel de usuarios funcional
--
--   A) `fn_proteger_columnas_profiles` (036) bloqueaba también al
--      service_role: dentro de las server actions de administración
--      `auth.uid()` es null, así que `is_admin()` daba false y el
--      trigger abortaba con "Solo un administrador puede cambiar…".
--      Por eso los botones de Desactivar / Cambiar rol del panel de
--      Configuración → Usuarios no surtían efecto en `profiles`.
--      Ahora el trigger deja pasar el contexto administrativo
--      (service_role / sin sesión), que solo alcanzan las server
--      actions ya protegidas por `requiereAdmin()`.
--
--   B) Todo el equipo clínico (admin + terapeutas activos) ve el
--      expediente completo de CUALQUIER paciente, no solo el de los
--      que tiene asignados. La autoría se conserva: crear/editar/
--      borrar notas clínicas, planes y reportes sigue limitado a su
--      autor o a un administrador.
-- ════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────
-- A. Trigger de columnas protegidas de profiles
-- ─────────────────────────────────────────
create or replace function public.fn_proteger_columnas_profiles()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Contexto administrativo (service_role desde las server actions, o
  -- mantenimiento directo en la BD): no hay `auth.uid()` que consultar.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.activo is distinct from old.activo
     or new.cupo_maximo is distinct from old.cupo_maximo
     or new.especialidad is distinct from old.especialidad
     or new.usuario is distinct from old.usuario
     or new.cedula_prof is distinct from old.cedula_prof then
    raise exception 'Solo un administrador puede cambiar rol, estado, cupo, especialidad, usuario o cédula.';
  end if;

  return new;
end;
$$;

-- ─────────────────────────────────────────
-- B1. PACIENTES — lectura y edición para todo el equipo clínico.
--     El borrado sigue siendo exclusivo de admin (pacientes_admin_all).
-- ─────────────────────────────────────────
drop policy if exists pacientes_psicologo_rw on pacientes;
drop policy if exists pacientes_clinico_lectura on pacientes;
drop policy if exists pacientes_clinico_creacion on pacientes;
drop policy if exists pacientes_clinico_actualizacion on pacientes;

create policy pacientes_clinico_lectura on pacientes
  for select to authenticated using (public.is_clinico());
create policy pacientes_clinico_creacion on pacientes
  for insert to authenticated with check (public.is_clinico());
create policy pacientes_clinico_actualizacion on pacientes
  for update to authenticated
  using (public.is_clinico()) with check (public.is_clinico());

-- ─────────────────────────────────────────
-- B2. TUTORES — siguen el acceso al paciente.
-- ─────────────────────────────────────────
drop policy if exists tutores_acceso on tutores;
create policy tutores_acceso on tutores
  for all to authenticated
  using (public.is_clinico() or public.auth_role() = 'recepcionista')
  with check (public.is_clinico() or public.auth_role() = 'recepcionista');

-- ─────────────────────────────────────────
-- B3. DOCUMENTOS (tabla y storage) — clínicos sí, recepción no (ver 012).
-- ─────────────────────────────────────────
drop policy if exists documentos_acceso on documentos;
create policy documentos_acceso on documentos
  for all to authenticated
  using (public.is_clinico()) with check (public.is_clinico());

drop policy if exists "documentos por paciente - select" on storage.objects;
drop policy if exists "documentos por paciente - insert" on storage.objects;
drop policy if exists "documentos por paciente - update" on storage.objects;
drop policy if exists "documentos por paciente - delete" on storage.objects;
drop policy if exists "documentos equipo clinico - select" on storage.objects;
drop policy if exists "documentos equipo clinico - insert" on storage.objects;
drop policy if exists "documentos equipo clinico - update" on storage.objects;
drop policy if exists "documentos equipo clinico - delete" on storage.objects;

create policy "documentos equipo clinico - select" on storage.objects
  for select to authenticated
  using (bucket_id = 'documentos' and public.is_clinico());
create policy "documentos equipo clinico - insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documentos' and public.is_clinico());
create policy "documentos equipo clinico - update" on storage.objects
  for update to authenticated
  using (bucket_id = 'documentos' and public.is_clinico());
create policy "documentos equipo clinico - delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documentos' and public.is_clinico());

-- ─────────────────────────────────────────
-- B4. SESIONES — lectura de todas; escritura solo del autor o admin.
-- ─────────────────────────────────────────
drop policy if exists sesiones_no_recepcion on sesiones;
drop policy if exists sesiones_clinico_lectura on sesiones;
drop policy if exists sesiones_clinico_creacion on sesiones;
drop policy if exists sesiones_clinico_actualizacion on sesiones;
drop policy if exists sesiones_clinico_borrado on sesiones;

create policy sesiones_clinico_lectura on sesiones
  for select to authenticated using (public.is_clinico());
create policy sesiones_clinico_creacion on sesiones
  for insert to authenticated
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));
create policy sesiones_clinico_actualizacion on sesiones
  for update to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()))
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));
create policy sesiones_clinico_borrado on sesiones
  for delete to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));

-- ─────────────────────────────────────────
-- B5. EVALUACIONES y sus subpruebas — mismo criterio.
-- ─────────────────────────────────────────
drop policy if exists evaluaciones_no_recepcion on evaluaciones;
drop policy if exists evaluaciones_clinico_lectura on evaluaciones;
drop policy if exists evaluaciones_clinico_creacion on evaluaciones;
drop policy if exists evaluaciones_clinico_actualizacion on evaluaciones;
drop policy if exists evaluaciones_clinico_borrado on evaluaciones;

create policy evaluaciones_clinico_lectura on evaluaciones
  for select to authenticated using (public.is_clinico());
create policy evaluaciones_clinico_creacion on evaluaciones
  for insert to authenticated
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));
create policy evaluaciones_clinico_actualizacion on evaluaciones
  for update to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()))
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));
create policy evaluaciones_clinico_borrado on evaluaciones
  for delete to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));

drop policy if exists subpruebas_no_recepcion on evaluacion_subpruebas;
drop policy if exists subpruebas_clinico_lectura on evaluacion_subpruebas;
drop policy if exists subpruebas_clinico_escritura on evaluacion_subpruebas;

create policy subpruebas_clinico_lectura on evaluacion_subpruebas
  for select to authenticated using (public.is_clinico());
create policy subpruebas_clinico_escritura on evaluacion_subpruebas
  for all to authenticated
  using (exists (
    select 1 from evaluaciones e
    where e.id = evaluacion_subpruebas.evaluacion_id
      and public.is_clinico()
      and (public.is_admin() or e.psicologo_id = auth.uid())))
  with check (exists (
    select 1 from evaluaciones e
    where e.id = evaluacion_subpruebas.evaluacion_id
      and public.is_clinico()
      and (public.is_admin() or e.psicologo_id = auth.uid())));

-- ─────────────────────────────────────────
-- B6. PAGOS — el terapeuta lee el estado de cuenta de cualquier paciente
--     (sigue sin poder cobrar ni editar: eso es de admin/recepción).
-- ─────────────────────────────────────────
drop policy if exists pagos_psicologo_read on pagos;
create policy pagos_psicologo_read on pagos
  for select to authenticated using (public.is_clinico());

-- ─────────────────────────────────────────
-- B7. CITAS — la agenda es compartida: el equipo clínico la ve completa y
--     puede agendar/mover citas de cualquier terapeuta (recepción ya podía).
-- ─────────────────────────────────────────
drop policy if exists citas_clinico_lectura on citas;
drop policy if exists citas_clinico_gestion on citas;
create policy citas_clinico_gestion on citas
  for all to authenticated
  using (public.is_clinico()) with check (public.is_clinico());

-- Cerrar una cita genera su cobro. Como la agenda ya es compartida, quien
-- la completa puede no ser el terapeuta titular: basta con ser del equipo
-- clínico (la función sigue siendo el único camino a `pagos`, que es
-- solo-admin por RLS).
create or replace function public.generar_cobro_cita(
  p_cita_id     uuid,
  p_paciente_id uuid,
  p_concepto    text
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_precio numeric;
  v_tipo   text;
begin
  if not (public.is_clinico() or public.auth_role() = 'recepcionista') then
    raise exception 'No autorizado para generar el cobro de esta cita';
  end if;

  if p_paciente_id is null then
    return; -- cita sin paciente registrado (p. ej. entrevista sin registrar)
  end if;

  if exists (select 1 from pagos where cita_id = p_cita_id) then
    return;
  end if;

  select tipo into v_tipo from citas where id = p_cita_id;

  select precio into v_precio from precios_citas where tipo = v_tipo;
  if v_precio is null then
    select precio_sesion_default into v_precio from configuracion limit 1;
  end if;

  if coalesce(v_precio, 0) <= 0 then
    return;
  end if;

  insert into pagos (paciente_id, cita_id, concepto, monto, metodo_pago, estatus)
  values (p_paciente_id, p_cita_id, p_concepto, v_precio, 'efectivo', 'pendiente');
end;
$$;

-- ─────────────────────────────────────────
-- B8. PLANES DE INTERVENCIÓN, objetivos y seguimientos.
-- ─────────────────────────────────────────
drop policy if exists planes_clinico on planes_intervencion;
drop policy if exists planes_clinico_lectura on planes_intervencion;
drop policy if exists planes_clinico_escritura on planes_intervencion;

create policy planes_clinico_lectura on planes_intervencion
  for select to authenticated using (public.is_clinico());
create policy planes_clinico_escritura on planes_intervencion
  for all to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()))
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));

drop policy if exists objetivos_clinico on objetivos_intervencion;
drop policy if exists objetivos_clinico_lectura on objetivos_intervencion;
drop policy if exists objetivos_clinico_escritura on objetivos_intervencion;

create policy objetivos_clinico_lectura on objetivos_intervencion
  for select to authenticated using (public.is_clinico());
create policy objetivos_clinico_escritura on objetivos_intervencion
  for all to authenticated
  using (exists (
    select 1 from planes_intervencion p
    where p.id = plan_id
      and public.is_clinico()
      and (public.is_admin() or p.psicologo_id = auth.uid())))
  with check (exists (
    select 1 from planes_intervencion p
    where p.id = plan_id
      and public.is_clinico()
      and (public.is_admin() or p.psicologo_id = auth.uid())));

drop policy if exists seguimientos_clinico on objetivo_seguimientos;
drop policy if exists seguimientos_clinico_lectura on objetivo_seguimientos;
drop policy if exists seguimientos_clinico_escritura on objetivo_seguimientos;

create policy seguimientos_clinico_lectura on objetivo_seguimientos
  for select to authenticated using (public.is_clinico());
create policy seguimientos_clinico_escritura on objetivo_seguimientos
  for all to authenticated
  using (exists (
    select 1 from objetivos_intervencion o
    join planes_intervencion p on p.id = o.plan_id
    where o.id = objetivo_id
      and public.is_clinico()
      and (public.is_admin() or p.psicologo_id = auth.uid())))
  with check (exists (
    select 1 from objetivos_intervencion o
    join planes_intervencion p on p.id = o.plan_id
    where o.id = objetivo_id
      and public.is_clinico()
      and (public.is_admin() or p.psicologo_id = auth.uid())));

-- ─────────────────────────────────────────
-- B9. REPORTES DE PROGRESO.
-- ─────────────────────────────────────────
drop policy if exists reprog_clinico on reportes_progreso;
drop policy if exists reprog_clinico_lectura on reportes_progreso;
drop policy if exists reprog_clinico_escritura on reportes_progreso;

create policy reprog_clinico_lectura on reportes_progreso
  for select to authenticated using (public.is_clinico());
create policy reprog_clinico_escritura on reportes_progreso
  for all to authenticated
  using (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()))
  with check (public.is_clinico() and (public.is_admin() or psicologo_id = auth.uid()));
