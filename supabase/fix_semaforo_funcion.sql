-- ============================================================================
-- FIX: función calcular_color_semaforo + trigger de semáforo
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar → Run
-- Idempotente: se puede ejecutar varias veces sin romper nada
-- ============================================================================

-- 0. Asegurar columna color_semaforo en tiendas (si no existe)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'tiendas' AND column_name = 'color_semaforo'
    ) THEN
        ALTER TABLE tiendas ADD COLUMN color_semaforo TEXT DEFAULT 'Rojo';
    END IF;
END $$;

-- 1. Función corregida: calcular_color_semaforo (COUNT(*) no COUNT())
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

    -- Contar equipos instalados y completos (COUNT(*) corregido)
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

-- 2. Función trigger para actualizar semáforo en tiendas
CREATE OR REPLACE FUNCTION calcular_semaforo_sitio()
RETURNS TRIGGER AS $$
BEGIN
    NEW.color_semaforo := calcular_color_semaforo(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Recrear trigger principal en tiendas (elimina versión vieja si existe)
DROP TRIGGER IF EXISTS trigger_semaforo_tienda ON tiendas;
CREATE TRIGGER trigger_semaforo_tienda
    BEFORE INSERT OR UPDATE ON tiendas
    FOR EACH ROW
    EXECUTE FUNCTION calcular_semaforo_sitio();

-- 4. Función para actualizar semáforo cuando cambian equipos instalados
CREATE OR REPLACE FUNCTION actualizar_semaforo_por_equipos()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE tiendas
    SET color_semaforo = calcular_color_semaforo(COALESCE(NEW.sitio_id, OLD.sitio_id))
    WHERE id = COALESCE(NEW.sitio_id, OLD.sitio_id);
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 5. Trigger en equipos_instalados (actualiza semáforo de la tienda afectada)
DROP TRIGGER IF EXISTS trigger_semaforo_equipos_instalados ON equipos_instalados;
CREATE TRIGGER trigger_semaforo_equipos_instalados
    AFTER INSERT OR UPDATE OR DELETE ON equipos_instalados
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_semaforo_por_equipos();

-- 6. Verificación
SELECT proname FROM pg_proc WHERE proname = 'calcular_color_semaforo';
SELECT tgname FROM pg_trigger WHERE tgname = 'trigger_semaforo_tienda';
SELECT 'FIX SEMÁFORO APLICADO CORRECTAMENTE' AS resultado;
