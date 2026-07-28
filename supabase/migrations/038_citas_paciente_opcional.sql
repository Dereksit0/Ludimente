-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 038 Citas sin paciente registrado (entrevistas, etc.)
--   Permite agendar una cita sin ligarla todavía a un paciente
--   (p. ej. una entrevista inicial de alguien que aún no se
--   registra en el sistema). Se guarda el nombre de contacto en
--   `contacto_nombre`/`contacto_telefono` y se exige que exista
--   al menos un paciente O un nombre de contacto.
--   `pagos.paciente_id` sigue siendo obligatorio: el cobro
--   automático (`generar_cobro_cita`, 033) ya no se genera para
--   citas sin paciente, igual que ya pasa con las entrevistas.
-- ════════════════════════════════════════════════════════════

alter table citas alter column paciente_id drop not null;
alter table citas add column if not exists contacto_nombre text;
alter table citas add column if not exists contacto_telefono text;

alter table citas drop constraint if exists citas_paciente_o_contacto;
alter table citas add constraint citas_paciente_o_contacto
  check (paciente_id is not null or contacto_nombre is not null);

-- `pagos.paciente_id` es obligatorio: si la cita no tiene paciente
-- ligado, no hay a quién facturarle, así que no se genera el cobro
-- (la UI ya no ofrece "cobrar" en ese caso, esto es el respaldo en BD).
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
  if not (
    public.is_admin()
    or exists (
      select 1 from citas c
      where c.id = p_cita_id and c.psicologo_id = auth.uid()
    )
  ) then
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
