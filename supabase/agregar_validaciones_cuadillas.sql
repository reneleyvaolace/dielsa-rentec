-- ============================================================================
-- VALIDACIONES DE CUADRILLAS Y CAPTURAS - DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. AGREGAR COLUMNAS DE VALIDACIÓN A TABLA TIENDAS
-- ============================================================================

-- Estado de validación: pendiente, validado_supervisor, validado_coordinador, rechazado
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS estado_validacion VARCHAR(50) DEFAULT 'pendiente';

-- Quién aprobó como supervisor de cuadrilla
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS aprobado_por_supervisor UUID REFERENCES usuarios(id);

-- Fecha de aprobación por supervisor
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS fecha_aprobacion_supervisor TIMESTAMPTZ;

-- Quién aprobó como coordinador
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS aprobado_por_coordinador UUID REFERENCES usuarios(id);

-- Fecha de aprobación por coordinador
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS fecha_aprobacion_coordinador TIMESTAMPTZ;

-- Observaciones de validación (comentarios del supervisor o coordinador)
ALTER TABLE tiendas
ADD COLUMN IF NOT EXISTS observaciones_validacion TEXT;

-- Índice para consultas rápidas por estado de validación
CREATE INDEX IF NOT EXISTS idx_tiendas_estado_validacion ON tiendas(estado_validacion);

-- ============================================================================
-- 2. TABLA DE HISTORIAL DE VALIDACIONES (AUDITORÍA)
-- ============================================================================

CREATE TABLE IF NOT EXISTS historial_validaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tienda_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    tipo_validacion VARCHAR(50) NOT NULL, -- 'aprobacion_supervisor', 'rechazo_supervisor', 'aprobacion_coordinador', 'rechazo_coordinador'
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    observaciones TEXT,
    fecha_validacion TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE historial_validaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY historial_validaciones_all ON historial_validaciones FOR ALL USING (true);
CREATE POLICY historial_validaciones_insert ON historial_validaciones FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_historial_validaciones_tienda ON historial_validaciones(tienda_id);
CREATE INDEX IF NOT EXISTS idx_historial_validaciones_usuario ON historial_validaciones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_historial_validaciones_fecha ON historial_validaciones(fecha_validacion);

-- ============================================================================
-- 3. COMENTARIOS
-- ============================================================================

COMMENT ON COLUMN tiendas.estado_validacion IS 'Estado de validación: pendiente, validado_supervisor, validado_coordinador, rechazado';
COMMENT ON COLUMN tiendas.aprobado_por_supervisor IS 'UUID del usuario supervisor de cuadrilla que aprobó';
COMMENT ON COLUMN tiendas.fecha_aprobacion_supervisor IS 'Fecha y hora de aprobación por supervisor';
COMMENT ON COLUMN tiendas.aprobado_por_coordinador IS 'UUID del usuario coordinador que aprobó';
COMMENT ON COLUMN tiendas.fecha_aprobacion_coordinador IS 'Fecha y hora de aprobación por coordinador';
COMMENT ON COLUMN tiendas.observaciones_validacion IS 'Observaciones de validación (comentarios del supervisor o coordinador)';

COMMENT ON TABLE historial_validaciones IS 'Historial de validaciones y aprobaciones de capturas por cuadrilla';

SELECT 'BASE DE DATOS ACTUALIZADA CON VALIDACIONES DE CUADRILLAS' AS resultado;

-- ============================================================================
-- 4. VERIFICACIÓN
-- ============================================================================

SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'tiendas'
AND column_name IN ('estado_validacion', 'aprobado_por_supervisor', 'fecha_aprobacion_supervisor', 'aprobado_por_coordinador', 'fecha_aprobacion_coordinador', 'observaciones_validacion')
ORDER BY column_name;

SELECT tablename
FROM pg_tables
WHERE tablename = 'historial_validaciones';