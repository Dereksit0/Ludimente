-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 044 Reiniciar el dinero en cero
--
--   Deja todo lo relacionado a dinero en 0: se quitan los cobros
--   (pendientes y los demás de `pagos`), los abonos de los paquetes y
--   los gastos. Con esto desaparecen los cobros viejos de $150 por
--   sesión y Cobranza, Finanzas y el dashboard arrancan limpios.
--
--   NO se toca: el catálogo de planes y su precio, los paquetes
--   asignados a cada paciente (sesiones, modalidad y periodo) ni las
--   citas.
--
--   Antes de borrar, todo se copia al esquema `respaldo_dinero` para
--   poder recuperarlo. Para restaurar, por ejemplo los pagos:
--     insert into public.pagos select * from respaldo_dinero.pagos;
--   (`monto_final` es una columna generada: si falla, excluirla.)
--   Cuando ya no haga falta: drop schema respaldo_dinero cascade;
-- ════════════════════════════════════════════════════════════

create schema if not exists respaldo_dinero;
revoke all on schema respaldo_dinero from public, anon, authenticated;

create table if not exists respaldo_dinero.pagos  as table public.pagos;
create table if not exists respaldo_dinero.abonos as table public.abonos;
create table if not exists respaldo_dinero.gastos as table public.gastos;

delete from public.abonos;
delete from public.pagos;
delete from public.gastos;
