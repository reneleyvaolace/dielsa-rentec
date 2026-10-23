-- ============================================================================
-- CORRECCIÓN: Todos los equipos en sitio_id = NULL (en blanco)
-- DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Estado antes
SELECT 
    (SELECT count(*) FROM equipos_instalados) AS total_instalados_antes,
    (SELECT count(sitio_id) FROM equipos_instalados) AS instalados_con_sitio_antes,
    (SELECT count(*) FROM equipos_retirados) AS total_retirados_antes,
    (SELECT count(sitio_id) FROM equipos_retirados) AS retirados_con_sitio_antes;

-- 2. Poner TODOS los equipos instalados en NULL (blanco)
UPDATE equipos_instalados
SET sitio_id = NULL;

-- 3. Poner TODOS los equipos retirados en NULL (blanco)
UPDATE equipos_retirados
SET sitio_id = NULL;

-- 4. Estado después
SELECT 
    (SELECT count(*) FROM equipos_instalados) AS total_instalados_despues,
    (SELECT count(sitio_id) FROM equipos_instalados) AS instalados_con_sitio_despues,
    (SELECT count(*) FROM equipos_instalados WHERE sitio_id IS NULL) AS instalados_null,
    (SELECT count(*) FROM equipos_retirados) AS total_retirados_despues,
    (SELECT count(sitio_id) FROM equipos_retirados) AS retirados_con_sitio_despues,
    (SELECT count(*) FROM equipos_retirados WHERE sitio_id IS NULL) AS retirados_null;

SELECT 'CORRECCIÓN COMPLETADA: todos los equipos quedan en sitio_id = NULL (blanco)' AS resultado;
