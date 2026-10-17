-- ============================================================================
-- DIELSA RENTEC MÉXICO 2026 - ESQUEMA OPERATIVO SUPABASE (VERSIÓN CORREGIDA)
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. AGREGAR COLUMNA color_semaforo a tiendas (si no existe)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'tiendas' AND column_name = 'color_semaforo'
    ) THEN
        ALTER TABLE tiendas ADD COLUMN color_semaforo TEXT DEFAULT 'Rojo';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. CATÁLOGOS DINÁMICOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS catalogo_equipos (
    id BIGSERIAL PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('UPS', 'REGULADOR')),
    marca_modelo TEXT NOT NULL,
    capacidad TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. MÓDULO DE FACTURACIÓN (1:1 con tiendas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS facturacion_sitios (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE UNIQUE,
    estado_factura TEXT DEFAULT 'Pendiente' CHECK (estado_factura IN ('Pendiente', 'Emitida', 'Pagada')),
    monto_factura NUMERIC(12, 2) DEFAULT 0.00,
    numero_factura TEXT,
    fecha_emision DATE,
    fecha_pago DATE,
    notas_finanzas TEXT,
    updated_by UUID REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. EQUIPOS INSTALADOS Y RETIRADOS (1:N)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipos_instalados (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    tipo_equipo TEXT NOT NULL CHECK (tipo_equipo IN ('UPS', 'REGULADOR')),
    descripcion TEXT NOT NULL,
    numero_serie TEXT NOT NULL,
    placa_activo_fijo TEXT NOT NULL,
    observaciones TEXT,
    capturado_por UUID REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipos_retirados (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    tipo_equipo TEXT NOT NULL CHECK (tipo_equipo IN ('UPS', 'REGULADOR')),
    descripcion TEXT NOT NULL,
    numero_serie TEXT,
    placa_activo_fijo TEXT,
    condicion TEXT NOT NULL,
    capturado_por UUID REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_facturacion_sitios_sitio_id ON facturacion_sitios(sitio_id);
CREATE INDEX IF NOT EXISTS idx_equipos_instalados_sitio_id ON equipos_instalados(sitio_id);
CREATE INDEX IF NOT EXISTS idx_equipos_retirados_sitio_id ON equipos_retirados(sitio_id);

-- ----------------------------------------------------------------------------
-- 4. FUNCIONES AUXILIARES (declaradas ANTES de los triggers)
-- ----------------------------------------------------------------------------

-- Función que calcula el color del semáforo para un sitio dado
CREATE OR REPLACE FUNCTION calcular_color_semaforo(sitio_id_param UUID)
RETURNS TEXT AS $$
DECLARE
    v_fecha_instalacion DATE;
    v_estatus TEXT;
    v_observaciones TEXT;
    v_equipos_count INTEGER;
    v_equipos_completos INTEGER;
    v_factura_pagada BOOLEAN;
BEGIN
    -- Obtener datos de la tienda
    SELECT fecha_instalacion, estado, observaciones
    INTO v_fecha_instalacion, v_estatus, v_observaciones
    FROM tiendas WHERE id = sitio_id_param;

    -- Verificar si factura está pagada
    SELECT factura_emitida_pagada INTO v_factura_pagada
    FROM tiendas WHERE id = sitio_id_param;

    -- Contar equipos instalados y completos
    SELECT COUNT(*), COUNT(*) FILTER (
        WHERE numero_serie IS NOT NULL AND placa_activo_fijo IS NOT NULL
    ) INTO v_equipos_count, v_equipos_completos
    FROM equipos_instalados
    WHERE sitio_id = sitio_id_param;

    -- Reglas de negocio del semáforo
    IF v_factura_pagada THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND v_equipos_count > 0 AND v_equipos_completos = v_equipos_count THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND (v_equipos_count = 0 OR v_equipos_completos < v_equipos_count) THEN
        RETURN 'Naranja';
    ELSIF v_estatus = 'INCIDENCIA / GARANTÍA' OR v_observaciones ILIKE '%dañado%' OR v_observaciones ILIKE '%sin placa%' OR v_observaciones ILIKE '%falta de placa%' THEN
        RETURN 'Amarillo';
    ELSE
        RETURN 'Rojo';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Función para actualizar semáforo cuando cambian equipos
CREATE OR REPLACE FUNCTION actualizar_semaforo_por_equipos()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE tiendas
    SET color_semaforo = calcular_color_semaforo(COALESCE(NEW.sitio_id, OLD.sitio_id))
    WHERE id = COALESCE(NEW.sitio_id, OLD.sitio_id);
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 5. TRIGGER PRINCIPAL DE SEMÁFORO EN TIENDAS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION calcular_semaforo_sitio()
RETURNS TRIGGER AS $$
BEGIN
    NEW.color_semaforo := calcular_color_semaforo(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_semaforo_tienda ON tiendas;
CREATE TRIGGER trigger_semaforo_tienda
    BEFORE INSERT OR UPDATE ON tiendas
    FOR EACH ROW
    EXECUTE FUNCTION calcular_semaforo_sitio();

-- Trigger para actualizar semáforo cuando cambian equipos instalados
DROP TRIGGER IF EXISTS trigger_semaforo_equipos_instalados ON equipos_instalados;
CREATE TRIGGER trigger_semaforo_equipos_instalados
    AFTER INSERT OR UPDATE OR DELETE ON equipos_instalados
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_semaforo_por_equipos();

-- ----------------------------------------------------------------------------
-- 6. VISTA CONSOLIDADA PARA DASHBOARD
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_dashboard_renting AS
SELECT
    t.id AS sitio_id,
    t.cr,
    t.nombre_tienda AS tienda,
    t.energia,
    t.estado AS estatus_servicio,
    t.fecha_instalacion,
    t.observaciones,
    t.color_semaforo,
    p.nombre AS plaza_nombre,
    p.region,
    c.nombre AS cuadrilla_nombre,
    u.nombre_completo AS operador_nombre,
    u.role AS operador_rol,
    COALESCE(ei.total_instalados, 0) AS equipos_instalados_total,
    COALESCE(ei.ups_count, 0) AS ups_instalados,
    COALESCE(ei.regulador_count, 0) AS reguladores_instalados,
    COALESCE(er.total_retirados, 0) AS equipos_retirados_total,
    f.estado_factura,
    f.monto_factura,
    f.numero_factura,
    f.fecha_emision,
    f.fecha_pago
FROM tiendas t
LEFT JOIN plazas p ON t.plaza_id = p.id
LEFT JOIN cuadrillas c ON t.cuadrilla_id = c.id
LEFT JOIN usuarios u ON t.responsable_id = u.id
LEFT JOIN (
    SELECT sitio_id,
           COUNT(*) AS total_instalados,
           COUNT(*) FILTER (WHERE tipo_equipo = 'UPS') AS ups_count,
           COUNT(*) FILTER (WHERE tipo_equipo = 'REGULADOR') AS regulador_count
    FROM equipos_instalados
    GROUP BY sitio_id
) ei ON ei.sitio_id = t.id
LEFT JOIN (
    SELECT sitio_id, COUNT(*) AS total_retirados
    FROM equipos_retirados
    GROUP BY sitio_id
) er ON er.sitio_id = t.id
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id;

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuadrillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsables ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalogo_equipos ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturacion_sitios ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_instalados ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_retirados ENABLE ROW LEVEL SECURITY;

-- SUPERVISOR: acceso completo
DROP POLICY IF EXISTS "supervisor_all_plazas" ON plazas;
CREATE POLICY supervisor_all_plazas ON plazas FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_cuadrillas" ON cuadrillas;
CREATE POLICY supervisor_all_cuadrillas ON cuadrillas FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_responsables" ON responsables;
CREATE POLICY supervisor_all_responsables ON responsables FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_tiendas" ON tiendas;
CREATE POLICY supervisor_all_tiendas ON tiendas FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_usuarios" ON usuarios;
CREATE POLICY supervisor_all_usuarios ON usuarios FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_catalogo_equipos" ON catalogo_equipos;
CREATE POLICY supervisor_all_catalogo_equipos ON catalogo_equipos FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_facturacion_sitios" ON facturacion_sitios;
CREATE POLICY supervisor_all_facturacion_sitios ON facturacion_sitios FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_equipos_instalados" ON equipos_instalados;
CREATE POLICY supervisor_all_equipos_instalados ON equipos_instalados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));
DROP POLICY IF EXISTS "supervisor_all_equipos_retirados" ON equipos_retirados;
CREATE POLICY supervisor_all_equipos_retirados ON equipos_retirados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor'));

-- OPERADOR: solo su plaza
DROP POLICY IF EXISTS "operador_own_plazas" ON plazas;
CREATE POLICY operador_own_plazas ON plazas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND plazas.id = usuarios.plaza_id));
DROP POLICY IF EXISTS "operador_own_cuadrillas" ON cuadrillas;
CREATE POLICY operador_own_cuadrillas ON cuadrillas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND cuadrillas.plaza_id = usuarios.plaza_id));
DROP POLICY IF EXISTS "operador_own_responsables" ON responsables;
CREATE POLICY operador_own_responsables ON responsables FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM usuarios u
        JOIN cuadrillas c ON c.id = u.cuadrilla_id
        WHERE u.supabase_auth_id = auth.uid()
          AND u.role = 'operador'
          AND responsables.cuadrilla_id = c.id
    ));
DROP POLICY IF EXISTS "operador_own_tiendas" ON tiendas;
CREATE POLICY operador_own_tiendas ON tiendas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND (tiendas.plaza_id = usuarios.plaza_id OR tiendas.responsable_id = usuarios.id)));
DROP POLICY IF EXISTS "operador_own_tiendas_update" ON tiendas;
CREATE POLICY operador_own_tiendas_update ON tiendas FOR UPDATE
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND (tiendas.plaza_id = usuarios.plaza_id OR tiendas.responsable_id = usuarios.id)))
    WITH CHECK (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND (tiendas.plaza_id = usuarios.plaza_id OR tiendas.responsable_id = usuarios.id)));
DROP POLICY IF EXISTS "operador_equipos_instalados" ON equipos_instalados;
CREATE POLICY operador_equipos_instalados ON equipos_instalados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios u JOIN tiendas t ON t.id = equipos_instalados.sitio_id WHERE u.supabase_auth_id = auth.uid() AND u.role = 'operador' AND (t.plaza_id = u.plaza_id OR t.responsable_id = u.id)));
DROP POLICY IF EXISTS "operador_equipos_retirados" ON equipos_retirados;
CREATE POLICY operador_equipos_retirados ON equipos_retirados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios u JOIN tiendas t ON t.id = equipos_retirados.sitio_id WHERE u.supabase_auth_id = auth.uid() AND u.role = 'operador' AND (t.plaza_id = u.plaza_id OR t.responsable_id = u.id)));

-- FINANZAS: solo sus plazas asignadas + facturación
DROP POLICY IF EXISTS "finanzas_own_plazas" ON plazas;
CREATE POLICY finanzas_own_plazas ON plazas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plazas.id = usuarios.plaza_id));
DROP POLICY IF EXISTS "finanzas_own_tiendas" ON tiendas;
CREATE POLICY finanzas_own_tiendas ON tiendas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND tiendas.plaza_id = usuarios.plaza_id));
DROP POLICY IF EXISTS "finanzas_facturacion_all" ON facturacion_sitios;
CREATE POLICY finanzas_facturacion_all ON facturacion_sitios FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios u JOIN tiendas t ON t.id = facturacion_sitios.sitio_id WHERE u.supabase_auth_id = auth.uid() AND u.role = 'finanzas' AND t.plaza_id = u.plaza_id));
DROP POLICY IF EXISTS "finanzas_equipos_instalados" ON equipos_instalados;
CREATE POLICY finanzas_equipos_instalados ON equipos_instalados FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios u JOIN tiendas t ON t.id = equipos_instalados.sitio_id WHERE u.supabase_auth_id = auth.uid() AND u.role = 'finanzas' AND t.plaza_id = u.plaza_id));
DROP POLICY IF EXISTS "finanzas_equipos_retirados" ON equipos_retirados;
CREATE POLICY finanzas_equipos_retirados ON equipos_retirados FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios u JOIN tiendas t ON t.id = equipos_retirados.sitio_id WHERE u.supabase_auth_id = auth.uid() AND u.role = 'finanzas' AND t.plaza_id = u.plaza_id));

-- COORDINADOR: ver todo, editar tiendas y cuadrillas
DROP POLICY IF EXISTS "coordinador_own_plazas" ON plazas;
CREATE POLICY coordinador_own_plazas ON plazas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_own_cuadrillas" ON cuadrillas;
CREATE POLICY coordinador_own_cuadrillas ON cuadrillas FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_own_responsables" ON responsables;
CREATE POLICY coordinador_own_responsables ON responsables FOR SELECT
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_own_tiendas" ON tiendas;
CREATE POLICY coordinador_own_tiendas ON tiendas FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'))
    WITH CHECK (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_equipos_instalados" ON equipos_instalados;
CREATE POLICY coordinador_equipos_instalados ON equipos_instalados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_equipos_retirados" ON equipos_retirados;
CREATE POLICY coordinador_equipos_retirados ON equipos_retirados FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));
DROP POLICY IF EXISTS "coordinador_own_catalogo_equipos" ON catalogo_equipos;
CREATE POLICY coordinador_own_catalogo_equipos ON catalogo_equipos FOR ALL
    USING (EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'coordinador'));


-- ----------------------------------------------------------------------------
-- 8. VERIFICACIÓN
-- ----------------------------------------------------------------------------
SELECT polname FROM pg_policy WHERE polrelid = 'tiendas'::regclass ORDER BY polname;
SELECT 'ESQUEMA OPERATIVO CREADO CORRECTAMENTE' AS resultado;
