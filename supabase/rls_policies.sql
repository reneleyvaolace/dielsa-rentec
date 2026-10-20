-- ============================================================================
-- POLÍTICAS RLS - DIELSA RENTEC 2026 (VERSIÓN SIMPLIFICADA)
-- Sincronizado con esquema real de Supabase
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- Idempotente: DROP POLICY IF EXISTS + CREATE POLICY
-- ============================================================================

-- ============================================================================
-- 0. HABILITAR RLS en todas las tablas
-- ============================================================================
ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuadrillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsables ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsable_cuadrilla_historial ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_instalados ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_retirados ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturacion_sitios ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE costes ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalogo_equipos ENABLE ROW LEVEL SECURITY;
ALTER TABLE sitios_tiendas ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. TABLA: usuarios
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_usuarios ON usuarios;
CREATE POLICY supervisor_all_usuarios ON usuarios FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios u2 WHERE u2.supabase_auth_id = auth.uid() AND u2.role = 'supervisor'));

DROP POLICY IF EXISTS usuarios_own_read ON usuarios;
CREATE POLICY usuarios_own_read ON usuarios FOR SELECT
  USING (supabase_auth_id = auth.uid());

DROP POLICY IF EXISTS usuarios_own_insert ON usuarios;
CREATE POLICY usuarios_own_insert ON usuarios FOR INSERT
  WITH CHECK (supabase_auth_id = auth.uid());

DROP POLICY IF EXISTS usuarios_own_update ON usuarios;
CREATE POLICY usuarios_own_update ON usuarios FOR UPDATE
  USING (supabase_auth_id = auth.uid())
  WITH CHECK (supabase_auth_id = auth.uid());

-- ============================================================================
-- 2. TABLA: plazas
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_plazas ON plazas;
CREATE POLICY supervisor_all_plazas ON plazas FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_plazas ON plazas;
CREATE POLICY authenticated_read_plazas ON plazas FOR SELECT
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- 3. TABLA: tiendas (plaza_id es la llave de alcance)
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_tiendas ON tiendas;
CREATE POLICY supervisor_all_tiendas ON tiendas FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_tiendas ON tiendas;
CREATE POLICY authenticated_read_tiendas ON tiendas FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS finanzas_update_factura_tiendas ON tiendas;
CREATE POLICY finanzas_update_factura_tiendas ON tiendas FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM usuarios
    WHERE supabase_auth_id = auth.uid()
      AND role = 'finanzas'
      AND plaza_id = tiendas.plaza_id
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM usuarios
    WHERE supabase_auth_id = auth.uid()
      AND role = 'finanzas'
      AND plaza_id = tiendas.plaza_id
  ));

-- ============================================================================
-- 4. TABLA: equipos_instalados (sin JOIN, acceso directo por autenticación)
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_equipos_instalados ON equipos_instalados;
CREATE POLICY supervisor_all_equipos_instalados ON equipos_instalados FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_all_equipos_instalados ON equipos_instalados;
CREATE POLICY authenticated_all_equipos_instalados ON equipos_instalados FOR ALL
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- 5. TABLA: equipos_retirados (sin JOIN, acceso directo por autenticación)
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_equipos_retirados ON equipos_retirados;
CREATE POLICY supervisor_all_equipos_retirados ON equipos_retirados FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_all_equipos_retirados ON equipos_retirados;
CREATE POLICY authenticated_all_equipos_retirados ON equipos_retirados FOR ALL
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- 6. TABLA: facturacion_sitios (sin JOIN, acceso directo por autenticación)
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_facturacion_sitios ON facturacion_sitios;
CREATE POLICY supervisor_all_facturacion_sitios ON facturacion_sitios FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_all_facturacion_sitios ON facturacion_sitios;
CREATE POLICY authenticated_all_facturacion_sitios ON facturacion_sitios FOR ALL
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- 7. TABLA: profiles (rol en MAYÚSCULAS)
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_profiles ON profiles;
CREATE POLICY supervisor_all_profiles ON profiles FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS users_own_profile ON profiles;
CREATE POLICY users_own_profile ON profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS users_own_insert_profile ON profiles;
CREATE POLICY users_own_insert_profile ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS users_update_own_profile ON profiles;
CREATE POLICY users_update_own_profile ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================================================
-- 8. TABLA: presupuestos y costes
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_presupuestos ON presupuestos;
CREATE POLICY supervisor_all_presupuestos ON presupuestos FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_presupuestos ON presupuestos;
CREATE POLICY authenticated_read_presupuestos ON presupuestos FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS supervisor_all_costes ON costes;
CREATE POLICY supervisor_all_costes ON costes FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_costes ON costes;
CREATE POLICY authenticated_read_costes ON costes FOR SELECT
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- 9. TABLAS AUXILIARES
-- ============================================================================
DROP POLICY IF EXISTS supervisor_all_catalogo_equipos ON catalogo_equipos;
CREATE POLICY supervisor_all_catalogo_equipos ON catalogo_equipos FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_catalogo_equipos ON catalogo_equipos;
CREATE POLICY authenticated_read_catalogo_equipos ON catalogo_equipos FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS supervisor_all_sitios_tiendas ON sitios_tiendas;
CREATE POLICY supervisor_all_sitios_tiendas ON sitios_tiendas FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_sitios_tiendas ON sitios_tiendas;
CREATE POLICY authenticated_read_sitios_tiendas ON sitios_tiendas FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS supervisor_all_historial ON responsable_cuadrilla_historial;
CREATE POLICY supervisor_all_historial ON responsable_cuadrilla_historial FOR ALL
  USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

DROP POLICY IF EXISTS authenticated_read_historial ON responsable_cuadrilla_historial;
CREATE POLICY authenticated_read_historial ON responsable_cuadrilla_historial FOR SELECT
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================
SELECT polrelid::regclass AS tabla, polname AS politica, polcmd AS comando
FROM pg_policy
WHERE polrelid::regclass::text LIKE 'public.%'
ORDER BY tabla, polname;

SELECT 'RLS POLICIES CREADAS (VERSIÓN SIMPLIFICADA)' AS resultado;
