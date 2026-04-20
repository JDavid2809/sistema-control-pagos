-- ============================================================
-- Fix #3: RLS Profiles — Restringir actualización del rol propio
-- El problema original: profiles_update_own permite que un usuario
-- actualice CUALQUIER campo de su propio perfil, incluyendo `rol`.
-- 
-- Solución: dividir en dos políticas con check de columnas.
-- En PostgreSQL las políticas RLS no soportan restricción de columnas
-- directamente, pero podemos usar una función que valide los datos.
-- La mejor solución es crear una función SECURITY DEFINER que 
-- solo permita actualizar los campos permitidos.
-- ============================================================

-- Eliminar política permisiva anterior
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;

-- También eliminar la de admin update si existe para recrearla
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;

-- Política: usuario solo puede actualizar su propio perfil
-- PERO solo los campos no sensibles (nombre, apellidos, telefono)
-- Se implementa como: el usuario no puede cambiar rol ni activo
-- (si los valores cambian respecto a los actuales, se rechaza)
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    -- El rol no puede cambiar (debe mantenerse igual al valor actual)
    AND rol = (SELECT rol FROM public.profiles WHERE id = auth.uid())
    -- El campo activo no puede cambiar
    AND activo = (SELECT activo FROM public.profiles WHERE id = auth.uid())
  );

-- Política: solo admins pueden actualizar CUALQUIER campo de CUALQUIER perfil
-- (incluyendo rol y activo)
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE
  USING (public.is_admin());

-- ============================================================
-- Verificar que las políticas están correctas
-- ============================================================
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE tablename = 'profiles';
