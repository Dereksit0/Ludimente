-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 048 Renovación mensual de paquetes
--
--   El paquete se renueva solo cada mes: al terminar su periodo (30 días)
--   se crea el siguiente con las sesiones completas y el mismo precio y
--   forma de pago (mensual o quincenal), así que los pagos se regeneran
--   mes con mes. Las sesiones sin usar NO se acumulan.
--
--   • renovacion_automatica : la tiene el periodo más reciente de la cadena.
--                             Se apaga para dejar de renovar.
--   • renovado_de           : periodo anterior (historial y trazabilidad).
--
--   `renovar_paquetes()` es idempotente: crea los periodos que faltan hasta
--   cubrir hoy y no vuelve a crear los que ya existen. La app la llama al
--   abrir el panel, el expediente y el portal. No renueva pacientes dados
--   de alta o inactivos.
--
--   Los paquetes que ya existían quedan SIN renovación automática: se
--   activa desde el expediente, paquete por paquete.
-- ════════════════════════════════════════════════════════════

alter table paquetes_paciente
  add column if not exists renovacion_automatica boolean not null default false,
  add column if not exists renovado_de uuid references paquetes_paciente(id) on delete set null;

create index if not exists idx_paqpac_renovado_de on paquetes_paciente(renovado_de);

create or replace function public.renovar_paquetes()
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_creados integer := 0;
  v_ronda   integer := 0;
  v_filas   integer;
begin
  -- Con sesión: solo admin o equipo clínico. Sin sesión (servidor del portal
  -- o una tarea programada) se permite, porque la función solo crea periodos.
  if auth.uid() is not null and not (public.is_admin() or public.is_clinico()) then
    raise exception 'No autorizado para renovar paquetes';
  end if;

  -- Cada ronda crea el periodo siguiente de cada paquete vencido; se repite
  -- por si pasó más de un mes sin abrir el sistema (tope: un año).
  loop
    v_ronda := v_ronda + 1;
    exit when v_ronda > 12;

    with vencidos as (
      select p.*
        from paquetes_paciente p
        join pacientes pa on pa.id = p.paciente_id
       where p.renovacion_automatica
         and p.fecha_corte is not null
         and p.fecha_corte < current_date
         and pa.estatus not in ('alta', 'inactivo')
         and not exists (select 1 from paquetes_paciente c where c.renovado_de = p.id)
         for update of p
    ),
    nuevos as (
      insert into paquetes_paciente (
        paciente_id, paquete_id, nombre, sesiones_totales, sesiones_usadas,
        precio_total, modalidad, fecha, fecha_inicio, fecha_corte,
        renovacion_automatica, renovado_de, created_by
      )
      select
        v.paciente_id, v.paquete_id, v.nombre, v.sesiones_totales, 0,
        v.precio_total, v.modalidad,
        v.fecha_corte + 1, v.fecha_corte + 1, v.fecha_corte + 30,
        true, v.id, v.created_by
        from vencidos v
      returning renovado_de
    )
    -- La renovación automática pasa al periodo nuevo.
    update paquetes_paciente p
       set renovacion_automatica = false
     where p.id in (select renovado_de from nuevos);

    get diagnostics v_filas = row_count;
    exit when v_filas = 0;
    v_creados := v_creados + v_filas;
  end loop;

  return v_creados;
end;
$$;

revoke all on function public.renovar_paquetes() from public, anon;
grant execute on function public.renovar_paquetes() to authenticated;
