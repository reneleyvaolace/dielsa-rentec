-- ============================================================================
-- TABLA: CUADRILLAS DE TRABAJO - DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

CREATE TABLE IF NOT EXISTS cuadrillas_trabajo (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre_cuadrilla VARCHAR(100) NOT NULL,
    responsable_nombre VARCHAR(200) NOT NULL,
    region VARCHAR(100),
    plaza VARCHAR(100),
    tienda_cr VARCHAR(20),
    tienda_nombre VARCHAR(150),
    activo BOOLEAN DEFAULT TRUE,
    fecha_asignacion TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cuadrillas_trabajo ENABLE ROW LEVEL SECURITY;

-- Políticas: acceso total (RLS deshabilitado temporalmente para desarrollo)
CREATE POLICY cuadrillas_trabajo_all ON cuadrillas_trabajo FOR ALL USING (true);
CREATE POLICY cuadrillas_trabajo_insert ON cuadrillas_trabajo FOR INSERT WITH CHECK (true);

-- Índices
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_responsable ON cuadrillas_trabajo(responsable_nombre);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_plaza ON cuadrillas_trabajo(plaza);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_cr ON cuadrillas_trabajo(tienda_cr);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_activo ON cuadrillas_trabajo(activo);

-- Comentarios
COMMENT ON TABLE cuadrillas_trabajo IS 'Asignación de cuadrillas de trabajo a plazas/tiendas/CR';
COMMENT ON COLUMN cuadrillas_trabajo.nombre_cuadrilla IS 'Nombre de la cuadrilla (ej: Cuadrilla Marín, Cuadrilla Alfa)';
COMMENT ON COLUMN cuadrillas_trabajo.responsable_nombre IS 'Nombre del oficial responsable';
COMMENT ON COLUMN cuadrillas_trabajo.tienda_cr IS 'CR de la tienda asignada';
COMMENT ON COLUMN cuadrillas_trabajo.tienda_nombre IS 'Nombre de la tienda asignada';

-- Datos de ejemplo (opcional, descomentar si se desea poblar)
/*
INSERT INTO cuadrillas_trabajo (nombre_cuadrilla, responsable_nombre, region, plaza, tienda_cr, tienda_nombre, activo) VALUES
('Cuadrilla Marín', 'Carlos', 'Veracruz', 'Coatzacoalcos', '50R7U', 'Vicente Guerrero PAZ', true),
('Cuadrilla Javier', 'Javier', 'Veracruz', 'Coatzacoalcos', '50FQT', 'Mecatepec', true),
('Cuadrilla Carlos', 'Carlos', 'Veracruz', 'Coatzacoalcos', '50HXL', 'Trebol', true);
*/

SELECT 'TABLA CUADRILLAS_TRABAJO CREADA' AS resultado;