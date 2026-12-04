-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 043 Cobro por paquete y periodo (adiós al cobro por sesión)
--
--   El consultorio NO cobra por sesión: cobra un paquete mensual que
--   el paciente puede pagar completo o en dos partes iguales (quincenal).
--
--   A) `paquetes_paciente` guarda la modalidad de pago, el inicio del
--      periodo y su corte (inicio + 29 días: del 1 al 30). Los pagos de
--      cada periodo se calculan a partir del precio y de los `abonos`.
--   B) Se siembran los 4 planes mensuales en el catálogo.
--   C) `completar_cita` cierra la cita y descuenta 1 sesión del paquete
--      vigente. Ya NO genera ningún cobro; `generar_cobro_cita` se elimina.
--      Las entrevistas no descuentan (siguen siendo gratis).
--
--   Los cobros viejos de $150 por sesión se quedan en `pagos` como
--   historial: no se borra nada.
-- ════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────
-- A. Modalidad y periodo del paquete
-- ─────────────────────────────────────────
alter table paquetes_paciente
  add column if not exists modalidad text not null default 'mensual'
    check (modalidad in ('mensual', 'quincenal')),
  add column if not exists fecha_inicio date,
  add column if not exists fecha_corte date;

-- Paquetes que ya existían: el periodo arranca en su fecha y dura 30 días.
update paquetes_paciente
   set fecha_inicio = coalesce(fecha, created_at::date)
 where fecha_inicio is null;

update paquetes_paciente
   set fecha_corte = fecha_inicio + 29
 where fecha_corte is null;

-- ─────────────────────────────────────────
-- B. Catálogo: los 4 planes mensuales
-- ─────────────────────────────────────────
insert into paquetes (nombre, num_sesiones, precio)
select v.nombre, v.num_sesiones, v.precio
from (values
  ('Mensual · 4 sesiones',   4,   600),
  ('Mensual · 8 sesiones',   8,  1120),
  ('Mensual · 12 sesiones', 12,  1500),
  ('Mensual · 25 sesiones', 25,  3000)
) as v(nombre, num_sesiones, precio)
where not exists (select 1 from paquetes p where p.nombre = v.nombre);

-- ─────────────────────────────────────────
-- C. Completar cita = descontar sesión (sin cobro)
-- ─────────────────────────────────────────
drop function if exists public.generar_cobro_cita(uuid, uuid, text);

-- Devuelve qué pasó con el paquete:
--   descontada      → se descontó 1 sesión del paquete vigente
--   ya_completada   → la cita ya estaba completada (no se descuenta dos veces)
--   no_aplica       → entrevista o cita sin paciente: no descuenta
--   sin_paquete     → el paciente no tiene paquete vigente
--   paquete_agotado → el paquete vigente ya no tiene sesiones disponibles
create or replace function public.completar_cita(p_cita_id uuid)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_paciente uuid;
  v_tipo     text;
  v_paquete  uuid;
begin
  -- Solo admin o el terapeuta dueño de la cita.
  if not (
    public.is_admin()
    or exists (
      select 1 from citas c
      where c.id = p_cita_id and c.psicologo_id = auth.uid()
    )
  ) then
    raise exception 'No autorizado para completar esta cita';
  end if;

  update citas
     set estatus = 'completada'
   where id = p_cita_id and estatus <> 'completada'
  returning paciente_id, tipo into v_paciente, v_tipo;

  if not found then
    return 'ya_completada';
  end if;

  if v_paciente is null
     or v_tipo in ('evaluacion_inicial', 'entrevista_adultos', 'entrevista_padres') then
    return 'no_aplica';
  end if;

  -- Paquete vigente: con sesiones disponibles y dentro de su periodo.
  select id into v_paquete
    from paquetes_paciente
   where paciente_id = v_paciente
     and sesiones_usadas < sesiones_totales
     and (fecha_corte is null or fecha_corte >= current_date)
   order by created_at desc
   limit 1
   for update;

  if v_paquete is null then
    if exists (
      select 1 from paquetes_paciente
       where paciente_id = v_paciente
         and (fecha_corte is null or fecha_corte >= current_date)
    ) then
      return 'paquete_agotado';
    end if;
    return 'sin_paquete';
  end if;

  update paquetes_paciente
     set sesiones_usadas = sesiones_usadas + 1
   where id = v_paquete;

  return 'descontada';
end;
$$;

revoke all on function public.completar_cita(uuid) from public, anon;
grant execute on function public.completar_cita(uuid) to authenticated;
