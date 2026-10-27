-- ============================================================================
-- RECALCULAR color_semaforo en todas las tiendas de Coatzacoalcos
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- Forza el disparo del trigger trigger_semaforo_tienda (BEFORE UPDATE)
-- ============================================================================

UPDATE tiendas
SET color_semaforo = calcular_color_semaforo(id)
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1);

-- Verificación
SELECT color_semaforo, count(*) as cantidad
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
GROUP BY color_semaforo
ORDER BY color_semaforo;

-- Muestra de tiendas con fecha (deberían ser Naranja o Verde, no Rojo)
SELECT cr, nombre_tienda, fecha_instalacion, estado, color_semaforo
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
  AND fecha_instalacion IS NOT NULL
ORDER BY cr
LIMIT 10;
