-- ============================================================================
-- MIGRACIÓN: Agregar campos del Excel Cronograma TiendasEnergía2026_DIELSA.xlsx
-- a la tabla tiendas (puntos 2 y 3 del plan de integración)
-- ============================================================================

-- 2. Campos del Excel no mapeados previamente en la tabla tiendas
ALTER TABLE tiendas
    ADD COLUMN IF NOT EXISTS latitud NUMERIC(10, 7),
    ADD COLUMN IF NOT EXISTS longitud NUMERIC(10, 7),
    ADD COLUMN IF NOT EXISTS calle VARCHAR(200),
    ADD COLUMN IF NOT EXISTS numero_exterior VARCHAR(50),
    ADD COLUMN IF NOT EXISTS entre_callas VARCHAR(200),
    ADD COLUMN IF NOT EXISTS colonia VARCHAR(150),
    ADD COLUMN IF NOT EXISTS cp VARCHAR(10),
    ADD COLUMN IF NOT EXISTS scouting VARCHAR(200),
    ADD COLUMN IF NOT EXISTS fecha_cronograma DATE,
    ADD COLUMN IF NOT EXISTS comentarios_cronograma TEXT,
    ADD COLUMN IF NOT EXISTS historico_estado VARCHAR(50),
    ADD COLUMN IF NOT EXISTS my_maps_url TEXT;

-- Índices para consultas frecuentes por campos del cronograma
CREATE INDEX IF NOT EXISTS idx_tiendas_historico_estado ON tiendas(historico_estado);
CREATE INDEX IF NOT EXISTS idx_tiendas_scouting ON tiendas(scouting);
CREATE INDEX IF NOT EXISTS idx_tiendas_cp ON tiendas(cp);

-- Comentarios de columnas para documentación
COMMENT ON COLUMN tiendas.latitud IS 'Latitud GPS del cronograma Excel';
COMMENT ON COLUMN tiendas.longitud IS 'Longitud GPS del cronograma Excel';
COMMENT ON COLUMN tiendas.calle IS 'Calle del cronograma Excel';
COMMENT ON COLUMN tiendas.numero_exterior IS 'Número exterior del cronograma Excel';
COMMENT ON COLUMN tiendas.entre_callas IS 'Entre calles del cronograma Excel';
COMMENT ON COLUMN tiendas.colonia IS 'Colonia del cronograma Excel';
COMMENT ON COLUMN tiendas.cp IS 'Código Postal del cronograma Excel';
COMMENT ON COLUMN tiendas.scouting IS 'Responsable de scouting del cronograma Excel';
COMMENT ON COLUMN tiendas.fecha_cronograma IS 'Fecha del cronograma Excel';
COMMENT ON COLUMN tiendas.comentarios_cronograma IS 'Comentarios del cronograma Excel';
COMMENT ON COLUMN tiendas.historico_estado IS 'Estado histórico del cronograma (VIGENTE, SOBRANTE, REEMPLAZADA, REEMPLAZO TÉCNICO, SIN ACCESO, etc.)';
COMMENT ON COLUMN tiendas.my_maps_url IS 'Enlace a Google Maps del cronograma Excel';

-- 3. El campo historico_estado mapea el campo "Historico" del Excel como estado
-- del cronograma, separado del estado operativo del proyecto (estado: no_empezada,
-- en_proceso, incidencia, terminada) que se calcula por trigger en la BD.

-- 4. Validación de CR duplicado en Excel: el CR '5038A' aparece 2 veces en el
-- archivo Cronograma TiendasEnergía2026_DIELSA.xlsx (hoja DIELSA).
-- La restricción UNIQUE(plaza_id, numero_orden) ya previene duplicados de orden
-- por plaza. Se recomienda revisar manualmente el duplicado 5038A antes de
-- importar datos masivamente.

-- 5. Escalabilidad: el schema ya soporta múltiples plazas (plazas.nombre UNIQUE).
-- Actualmente solo hay 2 plazas (Poza Rica, Coatzacoalcos) pero la estructura
-- permite agregar las 10 plazas restantes de Veracruz (Boca del Río, Córdoba,
-- Xalapa) y las 12 regiones del Excel sin cambios al esquema.
