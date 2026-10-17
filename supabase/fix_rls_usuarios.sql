-- ============================================================================
-- FIX: RLS recursión infinita en tabla "usuarios" - DIELSA - RENTEC
-- ============================================================================
-- Problema: La política "supervisor_all_usuarios" consulta la misma tabla
-- "usuarios" para verificar el rol, causando recursión infinita (error 42P17).
-- ============================================================================

-- Eliminar todas las políticas existentes de usuarios para empezar limpio
DROP POLICY IF EXISTS "supervisor_all_usuarios" ON usuarios;
DROP POLICY IF EXISTS "usuarios_own_read" ON usuarios;
DROP POLICY IF EXISTS "usuarios_own_insert" ON usuarios;
DROP POLICY IF EXISTS "usuarios_own_update" ON usuarios;

-- Cada usuario puede leer SOLO su propio registro
CREATE POLICY "usuarios_own_read" ON usuarios FOR SELECT USING (
    supabase_auth_id = auth.uid()
);

-- Cada usuario puede insertar su propio registro (registro inicial)
CREATE POLICY "usuarios_own_insert" ON usuarios FOR INSERT WITH CHECK (
    supabase_auth_id = auth.uid()
);

-- Cada usuario puede actualizar SU PROPIO registro
CREATE POLICY "usuarios_own_update" ON usuarios FOR UPDATE USING (
    supabase_auth_id = auth.uid()
)
WITH CHECK (
    supabase_auth_id = auth.uid()
);

-- Nota: Para operaciones de admin (leer todos los usuarios, crear/editar
-- cualquier usuario), las API routes del servidor usan service_role_key
-- que bypass RLS completamente, por lo que no hay restricción ahí.

-- Verificar políticas actuales
SELECT polname, polcmd, polqual::text
FROM pg_policy
WHERE polrelid = 'usuarios'::regclass
ORDER BY polname;

-- Verificar que los usuarios existentes sean legibles por sí mismos
SELECT id, email, role, supabase_auth_id = auth.uid() as es_mi_propio_registro
FROM usuarios;
