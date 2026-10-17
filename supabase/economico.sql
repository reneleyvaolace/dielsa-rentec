-- ============================================================================
-- MODULO ECONOMICO - DIELSA - RENTEC 2026
-- Tablas: presupuestos, costes
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- Tabla: Presupuestos por plaza y periodo
CREATE TABLE IF NOT EXISTS presupuestos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    monto DECIMAL(12,2) NOT NULL DEFAULT 0,
    periodo VARCHAR(20) NOT NULL, -- formato: 'YYYY-MM' o 'YYYY'
    fecha_inicio DATE,
    fecha_fin DATE,
    creado_por UUID REFERENCES auth.users(id),
    creado_en TIMESTAMPTZ DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla: Costes registrados
CREATE TABLE IF NOT EXISTS costes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    concepto VARCHAR(200) NOT NULL,
    monto DECIMAL(12,2) NOT NULL DEFAULT 0,
    categoria VARCHAR(50) NOT NULL, -- 'equipos', 'instalacion', 'mantenimiento', 'otro'
    fecha DATE NOT NULL,
    factura_ref VARCHAR(100), -- referencia a factura si aplica
    creado_por UUID REFERENCES auth.users(id),
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE costes ENABLE ROW LEVEL SECURITY;

-- Supervisor: acceso total
CREATE POLICY "supervisor_all_presupuestos" ON presupuestos FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_costes" ON costes FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);

-- Operador y Finanzas: solo su plaza
CREATE POLICY "plaza_own_presupuestos" ON presupuestos FOR ALL USING (
    EXISTS (
        SELECT 1 FROM usuarios
        WHERE supabase_auth_id = auth.uid()
        AND role IN ('operador', 'finanzas')
        AND plaza_id = presupuestos.plaza_id
    )
);
CREATE POLICY "plaza_own_costes" ON costes FOR ALL USING (
    EXISTS (
        SELECT 1 FROM usuarios
        WHERE supabase_auth_id = auth.uid()
        AND role IN ('operador', 'finanzas')
        AND plaza_id = costes.plaza_id
    )
);

-- ============================================================================
-- VISTA KPI ECONOMICO
-- ============================================================================
CREATE OR REPLACE VIEW v_kpis_economico AS
SELECT
    p.id as plaza_id,
    p.nombre as plaza_nombre,
    COALESCE(SUM(pres.monto), 0) as presupuesto_total,
    COALESCE(SUM(cos.monto), 0) as gasto_total,
    COALESCE(SUM(pres.monto), 0) - COALESCE(SUM(cos.monto), 0) as variacion,
    CASE
        WHEN COALESCE(SUM(pres.monto), 0) > 0
        THEN ROUND((COALESCE(SUM(pres.monto), 0) - COALESCE(SUM(cos.monto), 0)) * 100.0 / COALESCE(SUM(pres.monto), 0), 2)
        ELSE 0
    END as margen_porcentaje
FROM plazas p
LEFT JOIN presupuestos pres ON pres.plaza_id = p.id
LEFT JOIN costes cos ON cos.plaza_id = p.id
GROUP BY p.id, p.nombre;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================
COMMENT ON TABLE presupuestos IS 'Presupuestos asignados por plaza y periodo';
COMMENT ON TABLE costes IS 'Costes registrados por plaza';
COMMENT ON VIEW v_kpis_economico IS 'KPIs economicos por plaza (presupuesto vs gasto)';
