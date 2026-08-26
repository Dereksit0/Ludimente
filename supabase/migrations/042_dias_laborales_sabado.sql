-- ════════════════════════════════════════════════════════════
-- LUDIMENTE — 042 Sábados laborales
--
--   `configuracion.dias_laborales` traía de fábrica solo lunes a viernes,
--   y no había forma de cambiarlo desde el sistema: por eso al agendar en
--   sábado salía "Ese día no es laboral según la configuración".
--   El consultorio sí atiende sábados, así que se agrega el día a la
--   configuración actual. A partir de ahora los días se eligen desde
--   Configuración → Consultorio, sin tocar la base.
-- ════════════════════════════════════════════════════════════

update configuracion
   set dias_laborales = (
         select array_agg(distinct d order by d)
           from unnest(coalesce(dias_laborales, array[]::text[]) || array['sabado']) as d
       )
 where not (coalesce(dias_laborales, array[]::text[]) @> array['sabado']);
