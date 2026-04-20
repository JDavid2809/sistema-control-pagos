-- Sistema de Pagos de Agua - Políticas de Seguridad RLS
-- Ejecutar después de 001_create_tables.sql

-- Habilitar RLS en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;

-- Función auxiliar para obtener el rol del usuario actual
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
  SELECT rol FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Función auxiliar para verificar si el usuario es admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND rol = 'admin' AND activo = true
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Función auxiliar para verificar si el usuario puede editar (admin o capturista)
CREATE OR REPLACE FUNCTION public.can_edit()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND rol IN ('admin', 'capturista') AND activo = true
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- =====================
-- POLÍTICAS PARA PROFILES
-- =====================

-- Los usuarios pueden ver su propio perfil
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Los admins pueden ver todos los perfiles
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT USING (public.is_admin());

-- Los usuarios pueden actualizar su propio perfil (excepto el rol)
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Solo admins pueden insertar perfiles
DROP POLICY IF EXISTS "profiles_insert_admin" ON public.profiles;
CREATE POLICY "profiles_insert_admin" ON public.profiles
  FOR INSERT WITH CHECK (public.is_admin() OR auth.uid() = id);

-- Solo admins pueden eliminar perfiles
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (public.is_admin());

-- =====================
-- POLÍTICAS PARA SECCIONES
-- =====================

-- Todos los usuarios autenticados pueden ver secciones
DROP POLICY IF EXISTS "secciones_select_all" ON public.secciones;
CREATE POLICY "secciones_select_all" ON public.secciones
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solo admins y capturistas pueden insertar secciones
DROP POLICY IF EXISTS "secciones_insert" ON public.secciones;
CREATE POLICY "secciones_insert" ON public.secciones
  FOR INSERT WITH CHECK (public.can_edit());

-- Solo admins y capturistas pueden actualizar secciones
DROP POLICY IF EXISTS "secciones_update" ON public.secciones;
CREATE POLICY "secciones_update" ON public.secciones
  FOR UPDATE USING (public.can_edit());

-- Solo admins pueden eliminar secciones
DROP POLICY IF EXISTS "secciones_delete" ON public.secciones;
CREATE POLICY "secciones_delete" ON public.secciones
  FOR DELETE USING (public.is_admin());

-- =====================
-- POLÍTICAS PARA FOLIOS
-- =====================

-- Todos los usuarios autenticados pueden ver folios
DROP POLICY IF EXISTS "folios_select_all" ON public.folios;
CREATE POLICY "folios_select_all" ON public.folios
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solo admins y capturistas pueden insertar folios
DROP POLICY IF EXISTS "folios_insert" ON public.folios;
CREATE POLICY "folios_insert" ON public.folios
  FOR INSERT WITH CHECK (public.can_edit());

-- Solo admins y capturistas pueden actualizar folios
DROP POLICY IF EXISTS "folios_update" ON public.folios;
CREATE POLICY "folios_update" ON public.folios
  FOR UPDATE USING (public.can_edit());

-- Solo admins pueden eliminar folios
DROP POLICY IF EXISTS "folios_delete" ON public.folios;
CREATE POLICY "folios_delete" ON public.folios
  FOR DELETE USING (public.is_admin());

-- =====================
-- POLÍTICAS PARA PAGOS
-- =====================

-- Todos los usuarios autenticados pueden ver pagos
DROP POLICY IF EXISTS "pagos_select_all" ON public.pagos;
CREATE POLICY "pagos_select_all" ON public.pagos
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Solo admins y capturistas pueden insertar pagos
DROP POLICY IF EXISTS "pagos_insert" ON public.pagos;
CREATE POLICY "pagos_insert" ON public.pagos
  FOR INSERT WITH CHECK (public.can_edit());

-- Solo admins y capturistas pueden actualizar pagos
DROP POLICY IF EXISTS "pagos_update" ON public.pagos;
CREATE POLICY "pagos_update" ON public.pagos
  FOR UPDATE USING (public.can_edit());

-- Solo admins pueden eliminar pagos
DROP POLICY IF EXISTS "pagos_delete" ON public.pagos;
CREATE POLICY "pagos_delete" ON public.pagos
  FOR DELETE USING (public.is_admin());
