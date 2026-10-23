-- ============================================================================
-- MARCAR TIENDAS CON EQUIPOS PROBLEMÁTICOS COMO INCIDENCIA (AMARILLO)
-- DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- 0. Mejorar la función calcular_color_semaforo para detectar 'INCIDENCIA' en observaciones
CREATE OR REPLACE FUNCTION calcular_color_semaforo(sitio_id_param UUID)
RETURNS TEXT AS $$
DECLARE
    v_fecha_instalacion DATE;
    v_estatus TEXT;
    v_observaciones TEXT;
    v_ups_serie VARCHAR(50);
    v_regulador_serie VARCHAR(50);
    v_factura_pagada BOOLEAN;
BEGIN
    SELECT fecha_instalacion, estado, observaciones, ups_serie, regulador_serie, factura_emitida_pagada
    INTO v_fecha_instalacion, v_estatus, v_observaciones, v_ups_serie, v_regulador_serie, v_factura_pagada
    FROM tiendas WHERE id = sitio_id_param;

    -- Prioridad máxima: observaciones con INCIDENCIA (datos cruzados, sin serie, etc.)
    IF v_observaciones ILIKE '%incidencia%' THEN
        RETURN 'Amarillo';
    -- Factura pagada = Verde
    ELSIF v_factura_pagada THEN
        RETURN 'Verde';
    -- Fecha + equipos completos = Verde
    ELSIF v_fecha_instalacion IS NOT NULL AND v_ups_serie IS NOT NULL AND v_regulador_serie IS NOT NULL THEN
        RETURN 'Verde';
    -- Fecha pero faltan equipos = Naranja
    ELSIF v_fecha_instalacion IS NOT NULL THEN
        RETURN 'Naranja';
    -- Estatus u observaciones con problema = Amarillo
    ELSIF v_estatus = 'INCIDENCIA / GARANTÍA' 
          OR v_observaciones ILIKE '%dañado%' 
          OR v_observaciones ILIKE '%sin placa%' 
          OR v_observaciones ILIKE '%falta de placa%' THEN
        RETURN 'Amarillo';
    -- Por defecto = Rojo
    ELSE
        RETURN 'Rojo';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 1. Marcar tiendas con equipos_instalados sin número de serie como incidencia
UPDATE tiendas
SET estado = 'incidencia',
    observaciones = COALESCE(observaciones, '') || 
                   CASE WHEN observaciones IS NULL OR observaciones = '' 
                        THEN 'INCIDENCIA: Equipo instalado sin número de serie válido'
                        ELSE ' | INCIDENCIA: Equipo instalado sin número de serie válido'
                   END,
    updated_at = NOW()
WHERE id IN (
    SELECT DISTINCT t.id
    FROM tiendas t
    JOIN equipos_instalados e ON e.sitio_id = t.id
    WHERE e.numero_serie IS NULL OR e.numero_serie = ''
);

-- 2. Marcar tiendas con equipos_retirados con datos cruzados como incidencia
UPDATE tiendas
SET estado = 'incidencia',
    observaciones = COALESCE(observaciones, '') || 
                   CASE WHEN observaciones IS NULL OR observaciones = '' 
                        THEN 'INCIDENCIA: Equipo retirado con datos cruzados (serie/placa invertidos)'
                        ELSE ' | INCIDENCIA: Equipo retirado con datos cruzados (serie/placa invertidos)'
                   END,
    updated_at = NOW()
WHERE id IN (
    SELECT DISTINCT t.id
    FROM tiendas t
    JOIN equipos_retirados e ON e.sitio_id = t.id
    WHERE e.numero_serie ~ '[A-Za-z]{3,}'
      AND e.placa_activo_fijo ~ '^[0-9A-Z]{6,}$'
);

-- 3. Forzar recálculo de semáforo en todas las tiendas afectadas
UPDATE tiendas
SET color_semaforo = calcular_color_semaforo(id)
WHERE estado = 'incidencia';

-- 4. Verificación: tiendas marcadas como incidencia
SELECT 
    t.cr,
    t.nombre_tienda,
    t.estado,
    t.color_semaforo,
    t.observaciones
FROM tiendas t
WHERE t.estado = 'incidencia'
ORDER BY t.cr;

-- 5. Conteo total por color de semáforo
SELECT 
    color_semaforo,
    count(*) AS cantidad
FROM tiendas
GROUP BY color_semaforo
ORDER BY color_semaforo;

-- 6. Conteo de tiendas en incidencia
SELECT 
    (SELECT count(*) FROM tiendas WHERE estado = 'incidencia') AS tiendas_incidencia,
    (SELECT count(*) FROM tiendas WHERE color_semaforo = 'Amarillo') AS tiendas_semaforo_amarillo;

SELECT 'TIENDAS PROBLEMÁTICAS MARCADAS COMO INCIDENCIA (AMARILLO)' AS resultado;
