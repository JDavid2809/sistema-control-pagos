-- Sistema de Pagos de Agua - Trigger para crear perfil automáticamente
-- Ejecutar después de 002_rls_policies.sql

-- Función para crear perfil automáticamente al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nombre, apellidos, telefono, rol)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data ->> 'nombre', new.email),
    COALESCE(new.raw_user_meta_data ->> 'apellidos', ''),
    COALESCE(new.raw_user_meta_data ->> 'telefono', ''),
    COALESCE((new.raw_user_meta_data ->> 'rol')::user_role, 'lectura')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN new;
END;
$$;

-- Eliminar trigger existente si existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Crear trigger para nuevos usuarios
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
