-- ============================================================
-- Fix #6: Función + Cron para auto-marcar pagos vencidos
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================

-- Función que marca como 'vencido' todos los pagos pendientes cuya
-- fecha_vencimiento ya pasó
CREATE OR REPLACE FUNCTION public.marcar_pagos_vencidos()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  filas_actualizadas INTEGER;
BEGIN
  UPDATE public.pagos
  SET estado = 'vencido'
  WHERE estado = 'pendiente'
    AND fecha_vencimiento < CURRENT_DATE;
  
  GET DIAGNOSTICS filas_actualizadas = ROW_COUNT;
  RETURN filas_actualizadas;
END;
$$;

-- ============================================================
-- OPCIÓN A: Usar pg_cron (si está habilitado en Supabase)
-- Ir a: Supabase Dashboard → Database → Extensions → habilitar pg_cron
-- Luego ejecutar:
-- ============================================================

-- Ejecutar todos los días a las 00:05 AM UTC
SELECT cron.schedule(
  'marcar-pagos-vencidos-diario',
  '5 0 * * *',
  $$SELECT public.marcar_pagos_vencidos();$$
);

-- Para verificar el job:
-- SELECT * FROM cron.job;

-- Para eliminar el job si necesitas recrearlo:
-- SELECT cron.unschedule('marcar-pagos-vencidos-diario');

-- ============================================================
-- OPCIÓN B: Sin pg_cron — Trigger por fecha (alternativa)
-- Esto crea un trigger que verifica automáticamente al consultar pagos
-- NOTA: Los triggers solo disparan en INSERT/UPDATE/DELETE, no en SELECT.
-- Por eso la mejor opción es el cron job de arriba.
-- ============================================================

-- Ejecución manual (útil para sincronizar estados al iniciar):
-- SELECT public.marcar_pagos_vencidos();

-- ============================================================
-- OPCIÓN C: Edge Function con Schedule (recomendada para Supabase)
-- Crear en: Supabase Dashboard → Edge Functions → New Function
-- Con schedule: "5 0 * * *"
-- Código de la función:
-- ============================================================
/*
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (_req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { data, error } = await supabase.rpc('marcar_pagos_vencidos')
  
  if (error) {
    return new Response(JSON.stringify({ error }), { status: 500 })
  }
  
  return new Response(
    JSON.stringify({ actualizados: data }),
    { headers: { 'Content-Type': 'application/json' } }
  )
})
*/
