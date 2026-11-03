-- ============================================================================
-- MIGRACIÓN: Agregar columna 'puesto' a cuadrillas_trabajo
-- Puestos operacionales de cuadrilla (NO son roles del sistema)
-- ============================================================================
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- Agregar columna puesto a cuadrillas_trabajo
ALTER TABLE cuadrillas_trabajo
ADD COLUMN IF NOT EXISTS puesto VARCHAR(50);

-- Agregar constraint de valores válidos para puestos operacionales
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_cuadrillas_trabajo_puesto'
    ) THEN
        ALTER TABLE cuadrillas_trabajo
        ADD CONSTRAINT chk_cuadrillas_trabajo_puesto
        CHECK (puesto IS NULL OR puesto IN (
            'Supervisor de Cuadrilla',
            'Oficial de Cuadrilla',
            'Ayudante de Cuadrilla',
            'Eléctrico de Cuadrilla'
        ));
    END IF;
END $$;

-- Índice para filtrar por puesto
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_puesto ON cuadrillas_trabajo(puesto);

-- Comentario
COMMENT ON COLUMN cuadrillas_trabajo.puesto IS 'Puesto operacional del responsable: Supervisor de Cuadrilla, Oficial de Cuadrilla, Ayudante de Cuadrilla, Eléctrico de Cuadrilla';

SELECT 'COLUMNA PUESTO AGREGADA A CUADRILLAS_TRABAJO' AS resultado;
