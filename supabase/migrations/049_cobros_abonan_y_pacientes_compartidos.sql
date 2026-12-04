-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 049 Cobros que abonan a su paquete y niños compartidos
--
--   A) Un cobro ligado a un paquete y marcado como pagado genera su
--      abono, así baja el saldo del paquete. El abono es un espejo del
--      cobro (abonos.pago_id): se actualiza o borra junto con él y NO
--      se suma otra vez como ingreso.
--
--   B) Un paciente puede compartirse entre varios terapeutas: además
--      del asignado, `terapeutas_compartidos`.
--
--   Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════

alter table pagos
  add column if not exists paquete_paciente_id uuid
    references paquetes_paciente(id) on delete set null;

alter table abonos
  add column if not exists pago_id uuid references pagos(id) on delete cascade;

create unique index if not exists idx_abonos_pago on abonos(pago_id);
create index if not exists idx_pagos_paquete on pagos(paquete_paciente_id);

create or replace function public.fn_sincronizar_abono_de_pago()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.estatus = 'pagado'
     and new.paquete_paciente_id is not null
     and new.monto_final > 0 then
    insert into abonos (
      paquete_paciente_id, pago_id, monto, metodo_pago, fecha, referencia, created_by
    )
    values (
      new.paquete_paciente_id, new.id, new.monto_final, new.metodo_pago,
      coalesce(new.fecha_pago, now()), new.referencia, new.created_by
    )
    on conflict (pago_id) do update set
      paquete_paciente_id = excluded.paquete_paciente_id,
      monto       = excluded.monto,
      metodo_pago = excluded.metodo_pago,
      fecha       = excluded.fecha,
      referencia  = excluded.referencia;
  else
    delete from abonos where pago_id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_abono_de_pago on pagos;
create trigger trg_abono_de_pago after insert or update on pagos
  for each row execute function public.fn_sincronizar_abono_de_pago();

alter table pacientes
  add column if not exists terapeutas_compartidos uuid[] not null default '{}';
