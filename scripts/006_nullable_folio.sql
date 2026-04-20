-- ============================================================
-- Fix: Permitir que numero_folio sea NULL
-- Actualmente es NOT NULL UNIQUE, lo que impide dejar el campo vacío.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

-- Eliminar constraint NOT NULL de numero_folio
ALTER TABLE public.folios ALTER COLUMN numero_folio DROP NOT NULL;

-- Eliminar el UNIQUE constraint actual
ALTER TABLE public.folios DROP CONSTRAINT IF EXISTS folios_numero_folio_key;

-- Crear un UNIQUE parcial: solo aplica cuando el folio NO es null ni vacío
CREATE UNIQUE INDEX IF NOT EXISTS idx_folios_numero_folio_unique 
  ON public.folios(numero_folio) 
  WHERE numero_folio IS NOT NULL AND numero_folio != '';
