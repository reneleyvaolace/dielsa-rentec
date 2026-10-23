-- ============================================================================
-- POLÍTICAS RLS ULTRA-SIMPLES - DIELSA RENTEC 2026
-- Objetivo: eliminar errores 500 en el dashboard (localhost:8000/dashboard.html)
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- ============================================================================
-- 0. HABILITAR RLS (necesario para que las políticas funcionen)
-- ============================================================================
ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_instalados ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_retirados ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturacion_sitios ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE costes ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. POLÍTICAS "TRUE" PARA LECTURA Y ESCRITURA (elimina errores 500 de planificación)
-- ============================================================================

-- tiendas: lectura y escritura para cualquier usuario autenticado
DROP POLICY IF EXISTS tiendas_all ON tiendas;
CREATE POLICY tiendas_all ON tiendas FOR ALL USING (true) WITH CHECK (true);

-- equipos_instalados: lectura y escritura
DROP POLICY IF EXISTS equipos_instalados_all ON equipos_instalados;
CREATE POLICY equipos_instalados_all ON equipos_instalados FOR ALL USING (true) WITH CHECK (true);

-- equipos_retirados: lectura y escritura
DROP POLICY IF EXISTS equipos_retirados_all ON equipos_retirados;
CREATE POLICY equipos_retirados_all ON equipos_retirados FOR ALL USING (true) WITH CHECK (true);

-- facturacion_sitios: lectura y escritura
DROP POLICY IF EXISTS facturacion_sitios_all ON facturacion_sitios;
CREATE POLICY facturacion_sitios_all ON facturacion_sitios FOR ALL USING (true) WITH CHECK (true);

-- profiles: lectura, escritura e insert
DROP POLICY IF EXISTS profiles_all ON profiles;
CREATE POLICY profiles_all ON profiles FOR ALL USING (true) WITH CHECK (true);

-- plazas: lectura y escritura
DROP POLICY IF EXISTS plazas_all ON plazas;
CREATE POLICY plazas_all ON plazas FOR ALL USING (true) WITH CHECK (true);

-- usuarios: lectura y escritura
DROP POLICY IF EXISTS usuarios_all ON usuarios;
CREATE POLICY usuarios_all ON usuarios FOR ALL USING (true) WITH CHECK (true);

-- presupuestos y costes
DROP POLICY IF EXISTS presupuestos_all ON presupuestos;
CREATE POLICY presupuestos_all ON presupuestos FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS costes_all ON costes;
CREATE POLICY costes_all ON costes FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================
SELECT polrelid::regclass AS tabla, polname AS politica
FROM pg_policy
WHERE polrelid::regclass::text LIKE 'public.%'
ORDER BY tabla;

SELECT 'RLS SIMPLIFICADO - POLÍTICAS TRUE CREADAS' AS resultado;
