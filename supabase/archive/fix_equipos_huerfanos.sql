-- ============================================================================
-- DIAGNÓSTICO Y CORRECCIÓN: Equipos huérfanos (sitio_id sin tienda válida)
-- DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

DO $$
DECLARE
    v_tienda_sin_asignar UUID;
    v_total_instalados INTEGER := 0;
    v_total_retirados INTEGER := 0;
    v_huerfanos_instalados INTEGER := 0;
    v_huerfanos_retirados INTEGER := 0;
    v_nulos_instalados INTEGER := 0;
    v_nulos_retirados INTEGER := 0;
BEGIN
    -- 1. Obtener tienda "Sin Asignar" de la plaza Coatzacoalcos (fallback para huérfanos)
    SELECT t.id INTO v_tienda_sin_asignar
    FROM tiendas t
    JOIN plazas p ON p.id = t.plaza_id
    WHERE p.nombre = 'Coatzacoalcos' AND t.nombre_tienda ILIKE '%sin asignar%'
    LIMIT 1;

    -- Si no existe "Sin Asignar", usar la primera tienda de la plaza
    IF v_tienda_sin_asignar IS NULL THEN
        SELECT t.id INTO v_tienda_sin_asignar
        FROM tiendas t
        JOIN plazas p ON p.id = t.plaza_id
        WHERE p.nombre = 'Coatzacoalcos'
        ORDER BY t.cr
        LIMIT 1;
    END IF;

    RAISE NOTICE 'Tienda fallback para huérfanos: %', v_tienda_sin_asignar;

    -- 2. Contar equipos instalados
    SELECT count(*) INTO v_total_instalados FROM equipos_instalados;
    SELECT count(*) INTO v_nulos_instalados FROM equipos_instalados WHERE sitio_id IS NULL;
    SELECT count(*) INTO v_huerfanos_instalados
    FROM equipos_instalados e
    WHERE e.sitio_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id);

    -- 3. Contar equipos retirados
    SELECT count(*) INTO v_total_retirados FROM equipos_retirados;
    SELECT count(*) INTO v_nulos_retirados FROM equipos_retirados WHERE sitio_id IS NULL;
    SELECT count(*) INTO v_huerfanos_retirados
    FROM equipos_retirados e
    WHERE e.sitio_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id);

    RAISE NOTICE '=== EQUIPOS INSTALADOS ===';
    RAISE NOTICE 'Total: %, Nulos (sitio_id IS NULL): %, Huérfanos (sitio_id no existe en tiendas): %',
        v_total_instalados, v_nulos_instalados, v_huerfanos_instalados;

    RAISE NOTICE '=== EQUIPOS RETIRADOS ===';
    RAISE NOTICE 'Total: %, Nulos (sitio_id IS NULL): %, Huérfanos (sitio_id no existe en tiendas): %',
        v_total_retirados, v_nulos_retirados, v_huerfanos_retirados;

    -- 4. Corregir equipos instalados huérfanos o nulos -> asignar tienda fallback
    UPDATE equipos_instalados
    SET sitio_id = v_tienda_sin_asignar
    WHERE sitio_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = equipos_instalados.sitio_id);

    -- 5. Corregir equipos retirados huérfanos o nulos -> asignar tienda fallback
    UPDATE equipos_retirados
    SET sitio_id = v_tienda_sin_asignar
    WHERE sitio_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = equipos_retirados.sitio_id);

    RAISE NOTICE '=== CORRECCIÓN APLICADA ===';
    RAISE NOTICE 'Equipos instalados actualizados: %', v_nulos_instalados + v_huerfanos_instalados;
    RAISE NOTICE 'Equipos retirados actualizados: %', v_nulos_retirados + v_huerfanos_retirados;
    RAISE NOTICE 'Todos los equipos ahora tienen sitio_id válido en tiendas.';
END $$;

-- ============================================================================
-- VERIFICACIÓN POST-CORRECCIÓN
-- ============================================================================

-- Equipos instalados por tienda (sitio)
SELECT
    t.cr,
    t.nombre_tienda,
    count(e.id) AS equipos_instalados
FROM tiendas t
LEFT JOIN equipos_instalados e ON e.sitio_id = t.id
GROUP BY t.id, t.cr, t.nombre_tienda
ORDER BY equipos_instalados DESC, t.cr
LIMIT 20;

-- Equipos retirados por tienda (sitio)
SELECT
    t.cr,
    t.nombre_tienda,
    count(e.id) AS equipos_retirados
FROM tiendas t
LEFT JOIN equipos_retirados e ON e.sitio_id = t.id
GROUP BY t.id, t.cr, t.nombre_tienda
ORDER BY equipos_retirados DESC, t.cr
LIMIT 20;

-- Verificar que no queden huérfanos ni nulos
SELECT
    (SELECT count(*) FROM equipos_instalados WHERE sitio_id IS NULL) AS instalados_sin_sitio,
    (SELECT count(*) FROM equipos_retirados WHERE sitio_id IS NULL) AS retirados_sin_sitio,
    (SELECT count(*) FROM equipos_instalados e WHERE NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id)) AS instalados_huerfanos,
    (SELECT count(*) FROM equipos_retirados e WHERE NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id)) AS retirados_huerfanos;

SELECT 'SCRIPT DE CORRECCIÓN COMPLETADO' AS resultado;
