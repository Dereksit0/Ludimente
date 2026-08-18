-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 041 Paquetes editables por el equipo clínico
--
--   A) Las dueñas necesitan corregir un paquete ya asignado
--      (agregar sesiones, cambiar precio, ajustar lo usado,
--      eliminarlo) y no solo asignarlo. Eso ya era posible por
--      SQL, pero `paquetes_paciente` y `abonos` estaban limitados
--      a `is_admin()`, así que la terapeuta no veía ni podía
--      tocar nada. Ahora el equipo clínico (admin + terapeutas
--      activas) administra los paquetes de sus pacientes.
--      La cobranza y las finanzas del consultorio siguen siendo
--      solo de administración (migración 010).
--
--   B) El catálogo de paquetes se puede leer con cualquier sesión
--      del staff (hace falta para asignar); crearlo o cambiarlo
--      sigue siendo del equipo clínico.
--
--   C) `sesiones_usadas` nunca puede pasar de `sesiones_totales`:
--      antes solo se validaba en la app. Ahora lo garantiza la BD.
--
--   Todo cambio queda registrado en auditoría (trigger `trg_audit`
--   de la migración 015), así que siempre se puede ver quién
--   editó o borró un paquete.
-- ════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────
-- A. Paquetes asignados y abonos
-- ─────────────────────────────────────────
drop policy if exists paqpac_admin on paquetes_paciente;
create policy paqpac_clinico on paquetes_paciente
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

drop policy if exists abonos_admin on abonos;
create policy abonos_clinico on abonos
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

-- ─────────────────────────────────────────
-- B. Catálogo de paquetes
-- ─────────────────────────────────────────
drop policy if exists paquetes_admin on paquetes;

create policy paquetes_lectura on paquetes
  for select to authenticated using (true);

create policy paquetes_gestion on paquetes
  for all to authenticated
  using (public.is_admin() or public.is_clinico())
  with check (public.is_admin() or public.is_clinico());

-- ─────────────────────────────────────────
-- C. Sesiones usadas dentro del total
-- ─────────────────────────────────────────
-- Se normaliza cualquier fila que hoy esté fuera de rango antes de
-- añadir la restricción, para que la migración no falle.
update paquetes_paciente
   set sesiones_usadas = sesiones_totales
 where sesiones_usadas > sesiones_totales;

alter table paquetes_paciente
  drop constraint if exists paquetes_paciente_usadas_en_rango;
alter table paquetes_paciente
  add constraint paquetes_paciente_usadas_en_rango
  check (sesiones_usadas <= sesiones_totales);
