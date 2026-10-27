-- ============================================================================
-- CORRECCIÓN: Función calcular_color_semaforo para usar columnas de tiendas
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- Recrear la función para que use columnas de tiendas directamente
-- y no dependa de equipos_instalados (que puede estar vacío)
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
    -- Obtener datos de la tienda directamente (no de equipos_instalados)
    SELECT fecha_instalacion, estado, observaciones, ups_serie, regulador_serie, factura_emitida_pagada
    INTO v_fecha_instalacion, v_estatus, v_observaciones, v_ups_serie, v_regulador_serie, v_factura_pagada
    FROM tiendas WHERE id = sitio_id_param;

    -- Reglas de negocio del semáforo
    IF v_factura_pagada THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND v_ups_serie IS NOT NULL AND v_regulador_serie IS NOT NULL THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL THEN
        RETURN 'Naranja';
    ELSIF v_estatus = 'INCIDENCIA / GARANTÍA' OR v_observaciones ILIKE '%dañado%' OR v_observaciones ILIKE '%sin placa%' OR v_observaciones ILIKE '%falta de placa%' THEN
        RETURN 'Amarillo';
    ELSE
        RETURN 'Rojo';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Verificación
SELECT 'Función calcular_color_semaforo corregida' AS resultado;