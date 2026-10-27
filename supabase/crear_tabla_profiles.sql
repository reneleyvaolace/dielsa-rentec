-- ============================================================================
-- Crear tabla public.profiles para Gestión de Usuarios
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- 1. Crear tabla si no existe
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre_completo TEXT NOT NULL,
    email TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('SUPERVISOR', 'COORDINADOR', 'FINANZAS', 'OPERADOR')) DEFAULT 'OPERADOR',
    plaza_id UUID REFERENCES public.plazas(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Habilitar RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Políticas RLS (recrear limpiamente)
DROP POLICY IF EXISTS "supervisor_all_profiles" ON public.profiles;
DROP POLICY IF EXISTS "users_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "users_update_own_profile" ON public.profiles;

-- Supervisor ve todo
CREATE POLICY "supervisor_all_profiles" ON public.profiles
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
    );

-- Usuarios ven su propio perfil
CREATE POLICY "users_own_profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

-- Usuarios actualizan su propio perfil
CREATE POLICY "users_update_own_profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- 4. Insertar/actualizar perfil para el usuario supervisor actual
-- ID: 81acb173-dbf2-47e5-9178-e373589cd684 (según el error de consola)
INSERT INTO public.profiles (id, nombre_completo, email, rol, plaza_id)
VALUES (
    '81acb173-dbf2-47e5-9178-e373589cd684',
    'Usuario Supervisor',
    'supervisor@local.test',
    'SUPERVISOR',
    (SELECT id FROM public.plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
)
ON CONFLICT (id) DO UPDATE SET
    rol = 'SUPERVISOR',
    nombre_completo = EXCLUDED.nombre_completo,
    email = EXCLUDED.email,
    updated_at = NOW();

-- 5. Verificación
SELECT 'TABLA PROFILES CONFIGURADA CORRECTAMENTE' AS resultado;
SELECT id, nombre_completo, email, rol FROM public.profiles;
