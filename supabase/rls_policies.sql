-- ============================================================================
-- POLÍTICAS RLS - DIELSA RENTEC 2026 (VERSIÓN FINAL)
-- Sincronizado con la BD real de Supabase
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- Idempotente: elimina TODAS las políticas existentes antes de crear las nuevas
-- ============================================================================

-- ============================================================================
-- 0. HABILITAR RLS en todas las tablas
-- ============================================================================
ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE estados ENABLE ROW LEVEL SECURITY;
ALTER TABLE localidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuadrillas_trabajo ENABLE ROW LEVEL SECURITY;
ALTER TABLE elementos_cuadrilla ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_turno ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_validaciones ENABLE ROW LEVEL SECURITY;

-- Nota: tabla `cuadrillas` (legacy) NO se toca por recursión infinita conocida (42P17).

-- ============================================================================
-- 1. TABLA: profiles (verificar rol por id = auth.uid(), sin recursión)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.profiles'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.polname);
    END LOOP;
END $$;

CREATE POLICY profiles_own_read ON profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY profiles_own_insert ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY profiles_own_update ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ============================================================================
-- 2. TABLA: usuarios (verificar rol en profiles, no recursión a usuarios)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.usuarios'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.usuarios', pol.polname);
    END LOOP;
END $$;

CREATE POLICY usuarios_own_select ON usuarios FOR SELECT
  USING (supabase_auth_id = auth.uid());

CREATE POLICY usuarios_own_insert ON usuarios FOR INSERT
  WITH CHECK (supabase_auth_id = auth.uid());

CREATE POLICY usuarios_own_update ON usuarios FOR UPDATE
  USING (supabase_auth_id = auth.uid())
  WITH CHECK (supabase_auth_id = auth.uid());

CREATE POLICY usuarios_supervisor_all ON usuarios FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'SUPERVISOR'
  ));

-- ============================================================================
-- 3. TABLA: plazas
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.plazas'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.plazas', pol.polname);
    END LOOP;
END $$;

CREATE POLICY plazas_supervisor_all ON plazas FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY plazas_operador_select ON plazas FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR' AND plaza_id = plazas.id
  ));

CREATE POLICY plazas_finanzas_select ON plazas FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'FINANZAS' AND plaza_id = plazas.id
  ));

-- ============================================================================
-- 4. TABLA: tiendas
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.tiendas'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.tiendas', pol.polname);
    END LOOP;
END $$;

CREATE POLICY tiendas_supervisor_all ON tiendas FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY tiendas_operador_all ON tiendas FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR' AND plaza_id = tiendas.plaza_id
  ));

CREATE POLICY tiendas_finanzas_select ON tiendas FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'FINANZAS' AND plaza_id = tiendas.plaza_id
  ));

-- ============================================================================
-- 5. TABLA: equipos_instalados (join a tiendas via sitio_id)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.equipos_instalados'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.equipos_instalados', pol.polname);
    END LOOP;
END $$;

CREATE POLICY equipos_instalados_supervisor_all ON equipos_instalados FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY equipos_instalados_operador_all ON equipos_instalados FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles p
    JOIN tiendas t ON t.id = equipos_instalados.sitio_id
    WHERE p.id = auth.uid() AND p.rol = 'OPERADOR' AND p.plaza_id = t.plaza_id
  ));

-- ============================================================================
-- 6. TABLA: equipos_retirados (join a tiendas via sitio_id)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.equipos_retirados'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.equipos_retirados', pol.polname);
    END LOOP;
END $$;

CREATE POLICY equipos_retirados_supervisor_all ON equipos_retirados FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY equipos_retirados_operador_all ON equipos_retirados FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles p
    JOIN tiendas t ON t.id = equipos_retirados.sitio_id
    WHERE p.id = auth.uid() AND p.rol = 'OPERADOR' AND p.plaza_id = t.plaza_id
  ));

-- ============================================================================
-- 7. TABLA: facturacion_sitios (join a tiendas via sitio_id)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.facturacion_sitios'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.facturacion_sitios', pol.polname);
    END LOOP;
END $$;

CREATE POLICY facturacion_sitios_supervisor_all ON facturacion_sitios FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY facturacion_sitios_finanzas_all ON facturacion_sitios FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles p
    JOIN tiendas t ON t.id = facturacion_sitios.sitio_id
    WHERE p.id = auth.uid() AND p.rol = 'FINANZAS' AND p.plaza_id = t.plaza_id
  ));

-- ============================================================================
-- 8. TABLA: presupuestos y costes (solo supervisor)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.presupuestos'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.presupuestos', pol.polname);
    END LOOP;
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.costes'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.costes', pol.polname);
    END LOOP;
END $$;

CREATE POLICY presupuestos_supervisor_all ON presupuestos FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY costes_supervisor_all ON costes FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

-- ============================================================================
-- 9. TABLA: estados y localidades (lectura pública para catálogos)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.estados'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.estados', pol.polname);
    END LOOP;
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.localidades'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.localidades', pol.polname);
    END LOOP;
END $$;

CREATE POLICY estados_read_all ON estados FOR SELECT USING (true);
CREATE POLICY localidades_read_all ON localidades FOR SELECT USING (true);

-- ============================================================================
-- 10. TABLA: cuadrillas_trabajo (asignación real usada por index.html)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.cuadrillas_trabajo'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.cuadrillas_trabajo', pol.polname);
    END LOOP;
END $$;

CREATE POLICY cuadrillas_trabajo_supervisor_all ON cuadrillas_trabajo FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY cuadrillas_trabajo_operador_select ON cuadrillas_trabajo FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR' AND plaza = (
      SELECT nombre FROM plazas WHERE id = profiles.plaza_id LIMIT 1
    )
  ));

-- ============================================================================
-- 11. TABLA: elementos_cuadrilla (miembros de cuadrilla)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.elementos_cuadrilla'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.elementos_cuadrilla', pol.polname);
    END LOOP;
END $$;

CREATE POLICY elementos_cuadrilla_supervisor_all ON elementos_cuadrilla FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY elementos_cuadrilla_operador_select ON elementos_cuadrilla FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR'
  ));

-- ============================================================================
-- 12. TABLA: responsables
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.responsables'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.responsables', pol.polname);
    END LOOP;
END $$;

CREATE POLICY responsables_supervisor_all ON responsables FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY responsables_operador_select ON responsables FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM cuadrillas c
    WHERE c.id = responsables.cuadrilla_id
      AND c.plaza_id = (SELECT plaza_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  ));

-- ============================================================================
-- 13. TABLA: sitios_tiendas (sin join a tiendas.id porque tienda es text, no uuid)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.sitios_tiendas'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.sitios_tiendas', pol.polname);
    END LOOP;
END $$;

CREATE POLICY sitios_tiendas_supervisor_all ON sitios_tiendas FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY sitios_tiendas_operador_select ON sitios_tiendas FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR'
  ));

-- ============================================================================
-- 14. TABLA: catalogo_equipos (lectura pública para catálogo)
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.catalogo_equipos'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.catalogo_equipos', pol.polname);
    END LOOP;
END $$;

CREATE POLICY catalogo_equipos_read_all ON catalogo_equipos FOR SELECT USING (true);

-- ============================================================================
-- 15. TABLA: balance_turno
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.balance_turno'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.balance_turno', pol.polname);
    END LOOP;
END $$;

CREATE POLICY balance_turno_supervisor_all ON balance_turno FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY balance_turno_operador_select ON balance_turno FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR'
  ));

-- ============================================================================
-- 16. TABLA: historial_validaciones
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.historial_validaciones'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.historial_validaciones', pol.polname);
    END LOOP;
END $$;

CREATE POLICY historial_validaciones_supervisor_all ON historial_validaciones FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY historial_validaciones_operador_select ON historial_validaciones FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR'
  ));

-- ============================================================================
-- 17. TABLA: responsable_cuadrilla_historial
-- ============================================================================
DO $$
DECLARE pol record;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.responsable_cuadrilla_historial'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.responsable_cuadrilla_historial', pol.polname);
    END LOOP;
END $$;

CREATE POLICY responsable_cuadrilla_historial_supervisor_all ON responsable_cuadrilla_historial FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND rol = 'SUPERVISOR'));

CREATE POLICY responsable_cuadrilla_historial_operador_select ON responsable_cuadrilla_historial FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND rol = 'OPERADOR'
  ));

-- ============================================================================
-- VERIFICACIÓN
-- ============================================================================
SELECT polrelid::regclass AS tabla, polname AS politica,
       CASE polcmd
           WHEN 'r' THEN 'SELECT'
           WHEN 'a' THEN 'INSERT'
           WHEN 'w' THEN 'UPDATE'
           WHEN 'd' THEN 'DELETE'
           WHEN '*' THEN 'TODOS'
       END AS operacion
FROM pg_policy
WHERE polrelid::regclass::text LIKE 'public.%'
ORDER BY tabla, polname;

SELECT 'RLS POLICIES CREADAS (VERSIÓN FINAL)' AS resultado;
