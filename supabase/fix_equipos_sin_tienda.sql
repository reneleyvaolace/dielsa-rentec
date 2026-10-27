-- ============================================================================
-- CORRECCIÓN: Equipos sin tienda asociada -> sitio_id = NULL (en blanco)
-- DIELSA RENTEC 2026
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Diagnosticar cuántos equipos tienen sitio_id que NO existe en tiendas
SELECT 
    (SELECT count(*) FROM equipos_instalados e WHERE e.sitio_id IS NOT NULL 
     AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id)) 
    AS instalados_sin_tienda_valida,
    (SELECT count(*) FROM equipos_retirados e WHERE e.sitio_id IS NOT NULL 
     AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = e.sitio_id)) 
    AS retirados_sin_tienda_valida,
    (SELECT count(*) FROM equipos_instalados WHERE sitio_id IS NULL) AS instalados_ya_nulos,
    (SELECT count(*) FROM equipos_retirados WHERE sitio_id IS NULL) AS retirados_ya_nulos;

-- 2. Poner sitio_id = NULL en equipos instalados cuyo sitio_id no exista en tiendas
UPDATE equipos_instalados
SET sitio_id = NULL
WHERE sitio_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = equipos_instalados.sitio_id);

-- 3. Poner sitio_id = NULL en equipos retirados cuyo sitio_id no exista en tiendas
UPDATE equipos_retirados
SET sitio_id = NULL
WHERE sitio_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM tiendas t WHERE t.id = equipos_retirados.sitio_id);

-- 4. Verificación final
SELECT 
    (SELECT count(*) FROM equipos_instalados) AS total_instalados,
    (SELECT count(sitio_id) FROM equipos_instalados) AS instalados_con_sitio,
    (SELECT count(*) FROM equipos_instalados WHERE sitio_id IS NULL) AS instalados_sin_sitio,
    (SELECT count(*) FROM equipos_retirados) AS total_retirados,
    (SELECT count(sitio_id) FROM equipos_retirados) AS retirados_con_sitio,
    (SELECT count(*) FROM equipos_retirados WHERE sitio_id IS NULL) AS retirados_sin_sitio;

SELECT 'CORRECCIÓN COMPLETADA: equipos sin tienda válida quedan en blanco (NULL)' AS resultado;
