-- Sistema de Pagos de Agua - Creación de Tablas
-- Ejecutar este script primero

-- Crear tipo ENUM para roles
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'capturista', 'lectura');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Crear tipo ENUM para estados de folio
DO $$ BEGIN
  CREATE TYPE folio_estado AS ENUM ('activo', 'suspendido', 'cancelado');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Crear tipo ENUM para estados de pago
DO $$ BEGIN
  CREATE TYPE pago_estado AS ENUM ('pagado', 'pendiente', 'vencido');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Crear tipo ENUM para métodos de pago
DO $$ BEGIN
  CREATE TYPE metodo_pago AS ENUM ('efectivo', 'transferencia', 'tarjeta');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Tabla: profiles (extiende auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  apellidos TEXT,
  telefono TEXT,
  rol user_role NOT NULL DEFAULT 'lectura',
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla: secciones (manzanas o secciones de la comunidad)
CREATE TABLE IF NOT EXISTS public.secciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL UNIQUE,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla: folios (tomas de agua / contratos)
CREATE TABLE IF NOT EXISTS public.folios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_folio TEXT NOT NULL UNIQUE,
  titular TEXT NOT NULL,
  direccion TEXT,
  seccion_id UUID REFERENCES public.secciones(id) ON DELETE SET NULL,
  telefono TEXT,
  email TEXT,
  estado folio_estado NOT NULL DEFAULT 'activo',
  fecha_alta DATE NOT NULL DEFAULT CURRENT_DATE,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla: pagos
CREATE TABLE IF NOT EXISTS public.pagos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folio_id UUID NOT NULL REFERENCES public.folios(id) ON DELETE CASCADE,
  monto DECIMAL(10,2) NOT NULL,
  fecha_pago DATE,
  fecha_vencimiento DATE NOT NULL,
  concepto TEXT NOT NULL,
  estado pago_estado NOT NULL DEFAULT 'pendiente',
  metodo_pago metodo_pago,
  referencia TEXT,
  recibido_por UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Crear índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_folios_seccion ON public.folios(seccion_id);
CREATE INDEX IF NOT EXISTS idx_folios_estado ON public.folios(estado);
CREATE INDEX IF NOT EXISTS idx_folios_numero ON public.folios(numero_folio);
CREATE INDEX IF NOT EXISTS idx_pagos_folio ON public.pagos(folio_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON public.pagos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_fecha_vencimiento ON public.pagos(fecha_vencimiento);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_secciones_updated_at ON public.secciones;
CREATE TRIGGER update_secciones_updated_at
  BEFORE UPDATE ON public.secciones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_folios_updated_at ON public.folios;
CREATE TRIGGER update_folios_updated_at
  BEFORE UPDATE ON public.folios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_pagos_updated_at ON public.pagos;
CREATE TRIGGER update_pagos_updated_at
  BEFORE UPDATE ON public.pagos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
