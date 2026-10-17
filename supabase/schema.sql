-- ============================================================================
-- ESQUEMA SUPABASE - DIELSA - RENTEC 2026
-- Versión: 1.0.0 | Última actualización: 2026-10-14
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- Extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE user_role AS ENUM ('supervisor', 'operador', 'finanzas', 'coordinador');
CREATE TYPE tienda_estado AS ENUM ('no_empezada', 'en_proceso', 'incidencia', 'terminada');
CREATE TYPE plaza_estado AS ENUM ('pendiente', 'en_progreso', 'terminada', 'facturada');
CREATE TYPE cuadrilla_estado AS ENUM ('activa', 'pausada', 'inactiva');
CREATE TYPE responsable_puesto AS ENUM ('jefe', 'tecnico', 'ayudante');

-- ============================================================================
-- TABLAS PRINCIPALES
-- ============================================================================

-- Plazas (multi-plaza)
CREATE TABLE plazas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL UNIQUE,
    region VARCHAR(100) NOT NULL,
    estado plaza_estado DEFAULT 'pendiente',
    fecha_inicio DATE,
    fecha_fin_estimada DATE,
    fecha_fin_real DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cuadrillas
CREATE TABLE cuadrillas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    estado cuadrilla_estado DEFAULT 'activa',
    capacidad_maxima INTEGER DEFAULT 20,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Responsables de cuadrilla
CREATE TABLE responsables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    puesto responsable_puesto NOT NULL,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    telefono VARCHAR(20),
    email VARCHAR(150),
    estado cuadrilla_estado DEFAULT 'activa',
    fecha_ingreso DATE DEFAULT CURRENT_DATE,
    fecha_baja DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Historial de asignaciones responsable-cuadrilla
CREATE TABLE responsable_cuadrilla_historial (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    responsable_id UUID REFERENCES responsables(id) ON DELETE CASCADE,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE CASCADE,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    motivo_cambio VARCHAR(200),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tiendas
CREATE TABLE tiendas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    responsable_id UUID REFERENCES responsables(id) ON DELETE SET NULL,
    
    -- Info general
    numero_orden INTEGER NOT NULL,
    cr VARCHAR(20) NOT NULL,
    nombre_tienda VARCHAR(150) NOT NULL,
    energia VARCHAR(20) CHECK (energia IN ('APLICA', 'NO APLICA')),
    
    -- Estado
    estado tienda_estado DEFAULT 'no_empezada',
    fecha_instalacion DATE,
    observaciones TEXT,
    
    -- Facturación
    factura_emitida_pagada BOOLEAN DEFAULT FALSE,
    fecha_factura DATE,
    folio_factura VARCHAR(50),
    monto_factura DECIMAL(12,2),
    
    -- Equipos instalados - UPS
    ups_descripcion VARCHAR(100),
    ups_serie VARCHAR(50),
    ups_placa_activo VARCHAR(50),
    ups_observaciones TEXT,
    
    -- Equipos instalados - Regulador
    regulador_descripcion VARCHAR(100),
    regulador_serie VARCHAR(50),
    regulador_placa_activo VARCHAR(50),
    regulador_observaciones TEXT,
    
    -- Equipos retirados (hasta 4 UPS + 2 Reguladores)
    retirados JSONB DEFAULT '{}',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(plaza_id, numero_orden)
);

-- Usuarios del sistema (auth personalizado + Supabase Auth)
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supabase_auth_id UUID UNIQUE, -- referencia a auth.users
    email VARCHAR(150) NOT NULL UNIQUE,
    nombre_completo VARCHAR(200) NOT NULL,
    role user_role NOT NULL DEFAULT 'operador',
    plaza_id UUID REFERENCES plazas(id) ON DELETE SET NULL, -- null = ve todas
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    activo BOOLEAN DEFAULT TRUE,
    ultimo_acceso TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- ÍNDICES
-- ============================================================================

CREATE INDEX idx_tiendas_plaza ON tiendas(plaza_id);
CREATE INDEX idx_tiendas_cuadrilla ON tiendas(cuadrilla_id);
CREATE INDEX idx_tiendas_responsable ON tiendas(responsable_id);
CREATE INDEX idx_tiendas_estado ON tiendas(estado);
CREATE INDEX idx_tiendas_factura ON tiendas(factura_emitida_pagada);
CREATE INDEX idx_cuadrillas_plaza ON cuadrillas(plaza_id);
CREATE INDEX idx_responsables_cuadrilla ON responsables(cuadrilla_id);
CREATE INDEX idx_usuarios_plaza ON usuarios(plaza_id);
CREATE INDEX idx_usuarios_role ON usuarios(role);

-- ============================================================================
-- TRIGGERS PARA updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_plazas_updated_at BEFORE UPDATE ON plazas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_cuadrillas_updated_at BEFORE UPDATE ON cuadrillas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_responsables_updated_at BEFORE UPDATE ON responsables FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tiendas_updated_at BEFORE UPDATE ON tiendas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuadrillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsables ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsable_cuadrilla_historial ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Políticas: Supervisor ve todo
CREATE POLICY "supervisor_all_plazas" ON plazas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_cuadrillas" ON cuadrillas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_responsables" ON responsables FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_historial" ON responsable_cuadrilla_historial FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_tiendas" ON tiendas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "usuarios_own_read" ON usuarios FOR SELECT USING (
    supabase_auth_id = auth.uid()
);
CREATE POLICY "usuarios_own_insert" ON usuarios FOR INSERT WITH CHECK (
    supabase_auth_id = auth.uid()
);
CREATE POLICY "usuarios_own_update" ON usuarios FOR UPDATE USING (
    supabase_auth_id = auth.uid()
) WITH CHECK (
    supabase_auth_id = auth.uid()
);

-- Políticas: Operador ve solo su plaza/cuadrilla
CREATE POLICY "operador_own_plaza" ON plazas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND plaza_id = plazas.id)
);
CREATE POLICY "operador_own_cuadrilla" ON cuadrillas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND cuadrilla_id = cuadrillas.id)
);
CREATE POLICY "operador_own_responsables" ON responsables FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND cuadrilla_id = responsables.cuadrilla_id)
);
CREATE POLICY "operador_own_tiendas" ON tiendas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND plaza_id = tiendas.plaza_id)
);

-- Políticas: Finanzas ve plazas asignadas + facturación
CREATE POLICY "finanzas_assigned_plazas" ON plazas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = plazas.id)
);
CREATE POLICY "finanzas_assigned_tiendas" ON tiendas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
);
CREATE POLICY "finanzas_update_factura" ON tiendas FOR UPDATE USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
) WITH CHECK (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
);

-- ============================================================================
-- VISTAS PARA KPIs
-- ============================================================================

-- Vista: KPIs por plaza
CREATE OR REPLACE VIEW v_kpis_plaza AS
SELECT
    p.id as plaza_id,
    p.nombre as plaza_nombre,
    p.region,
    p.estado as plaza_estado,
    COUNT(t.id) as total_tiendas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'en_proceso') as tiendas_en_proceso,
    COUNT(t.id) FILTER (WHERE t.estado = 'incidencia') as tiendas_incidencia,
    COUNT(t.id) FILTER (WHERE t.estado = 'no_empezada') as tiendas_no_empezadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as pct_avance,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as pct_facturacion
FROM plazas p
LEFT JOIN tiendas t ON t.plaza_id = p.id
GROUP BY p.id, p.nombre, p.region, p.estado;

-- Vista: KPIs por cuadrilla
CREATE OR REPLACE VIEW v_kpis_cuadrilla AS
SELECT
    c.id as cuadrilla_id,
    c.nombre as cuadrilla_nombre,
    c.plaza_id,
    p.nombre as plaza_nombre,
    c.estado as cuadrilla_estado,
    c.capacidad_maxima,
    COUNT(t.id) as tiendas_asignadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'en_proceso') as tiendas_en_proceso,
    COUNT(t.id) FILTER (WHERE t.estado = 'incidencia') as tiendas_incidencia,
    COUNT(t.id) FILTER (WHERE t.estado = 'no_empezada') as tiendas_no_empezadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as eficiencia_terminadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as eficiencia_facturadas
FROM cuadrillas c
JOIN plazas p ON p.id = c.plaza_id
LEFT JOIN tiendas t ON t.cuadrilla_id = c.id
GROUP BY c.id, c.nombre, c.plaza_id, p.nombre, c.estado, c.capacidad_maxima;

-- Vista: KPIs por responsable (semana/mes)
CREATE OR REPLACE VIEW v_kpis_responsable AS
SELECT
    r.id as responsable_id,
    r.nombre || ' ' || r.apellido as responsable_nombre,
    r.puesto,
    r.cuadrilla_id,
    c.nombre as cuadrilla_nombre,
    c.plaza_id,
    p.nombre as plaza_nombre,
    COUNT(t.id) as tiendas_asignadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as productividad
FROM responsables r
LEFT JOIN cuadrillas c ON c.id = r.cuadrilla_id
LEFT JOIN plazas p ON p.id = c.plaza_id
LEFT JOIN tiendas t ON t.responsable_id = r.id
WHERE r.estado = 'activa'
GROUP BY r.id, r.nombre, r.apellido, r.puesto, r.cuadrilla_id, c.nombre, c.plaza_id, p.nombre;

-- ============================================================================
-- FUNCIONES AUXILIARES
-- ============================================================================

-- Función para calcular estado de tienda automáticamente
CREATE OR REPLACE FUNCTION calcular_estado_tienda(t tienda_row)
RETURNS tienda_estado AS $$
BEGIN
    IF t.factura_emitida_pagada THEN
        RETURN 'terminada';
    ELSIF t.fecha_instalacion IS NOT NULL 
        AND t.ups_descripcion IS NOT NULL 
        AND t.ups_serie IS NOT NULL 
        AND t.regulador_descripcion IS NOT NULL 
        AND t.regulador_serie IS NOT NULL THEN
        RETURN 'terminada';
    ELSIF t.fecha_instalacion IS NOT NULL THEN
        RETURN 'en_proceso';
    ELSIF t.observaciones ILIKE '%incidencia%' OR t.observaciones ILIKE '%dañado%' OR t.observaciones ILIKE '%no coincide%' THEN
        RETURN 'incidencia';
    ELSE
        RETURN 'no_empezada';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Trigger para auto-calcular estado
CREATE OR REPLACE FUNCTION trigger_calcular_estado_tienda()
RETURNS TRIGGER AS $$
BEGIN
    NEW.estado := calcular_estado_tienda(NEW);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_tienda_estado
BEFORE INSERT OR UPDATE ON tiendas
FOR EACH ROW EXECUTE FUNCTION trigger_calcular_estado_tienda();

-- ============================================================================
-- DATOS SEMILLA - PLAZA POZA RICA
-- ============================================================================

INSERT INTO plazas (nombre, region, estado, fecha_inicio) VALUES
('Poza Rica', 'Veracruz', 'en_progreso', '2026-01-15')
ON CONFLICT (nombre) DO NOTHING;

-- Obtener ID de plaza para seed
DO $$
DECLARE
    v_plaza_id UUID;
BEGIN
    SELECT id INTO v_plaza_id FROM plazas WHERE nombre = 'Poza Rica';
    
    IF v_plaza_id IS NOT NULL THEN
        -- Cuadrillas
        INSERT INTO cuadrillas (nombre, plaza_id, capacidad_maxima) VALUES
        ('Cuadrilla Marín', v_plaza_id, 25),
        ('Cuadrilla Javier', v_plaza_id, 25),
        ('Cuadrilla Carlos', v_plaza_id, 25),
        ('Cuadrilla Raúl', v_plaza_id, 25),
        ('Cuadrilla Paco', v_plaza_id, 25),
        ('Sin Asignar', v_plaza_id, 50)
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================

COMMENT ON TABLE plazas IS 'Catálogo de plazas (multi-plaza futuro)';
COMMENT ON TABLE cuadrillas IS 'Cuadrillas de trabajo por plaza';
COMMENT ON TABLE responsables IS 'Personal asignado a cuadrillas con puesto y estado';
COMMENT ON TABLE responsable_cuadrilla_historial IS 'Historial de movimientos entre cuadrillas';
COMMENT ON TABLE tiendas IS 'Tiendas/CR con estado, equipos, facturación y responsable';
COMMENT ON TABLE usuarios IS 'Usuarios del sistema con roles y asignación plaza/cuadrilla';
COMMENT ON VIEW v_kpis_plaza IS 'KPIs agregados por plaza para dashboard supervisor';
COMMENT ON VIEW v_kpis_cuadrilla IS 'KPIs de eficiencia por cuadrilla';
COMMENT ON VIEW v_kpis_responsable IS 'Productividad individual por responsable';