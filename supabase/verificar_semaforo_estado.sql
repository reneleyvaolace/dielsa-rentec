-- ============================================================================
-- VERIFICACIÓN: estado y color_semaforo de las 90 tiendas sincronizadas
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- 1. Conteos por estado
SELECT estado, count(*) as cantidad
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
GROUP BY estado
ORDER BY estado;

-- 2. Conteos por color_semaforo
SELECT color_semaforo, count(*) as cantidad
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
GROUP BY color_semaforo
ORDER BY color_semaforo;

-- 3. Muestra: tiendas con fecha_instalacion (deberían ser en_proceso o terminada, semáforo Naranja o Verde)
SELECT cr, nombre_tienda, fecha_instalacion, estado, color_semaforo,
       ups_descripcion, ups_serie, regulador_descripcion, regulador_serie,
       observaciones
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
  AND fecha_instalacion IS NOT NULL
ORDER BY cr
LIMIT 20;

-- 4. Tiendas SIN fecha_instalacion (deberían ser no_empezada, semáforo Rojo a menos que observaciones tenga keywords)
SELECT cr, nombre_tienda, fecha_instalacion, estado, color_semaforo, observaciones
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
  AND fecha_instalacion IS NULL
ORDER BY cr
LIMIT 20;

-- 5. Tiendas con estado inesperado (fecha_instalacion + equipos completos pero no terminada)
SELECT cr, nombre_tienda, fecha_instalacion, estado, color_semaforo
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1)
  AND fecha_instalacion IS NOT NULL
  AND ups_descripcion IS NOT NULL AND ups_serie IS NOT NULL
  AND regulador_descripcion IS NOT NULL AND regulador_serie IS NOT NULL
  AND estado <> 'terminada';

-- 6. Total general
SELECT count(*) as total_tiendas_coatzacoalcos
FROM tiendas
WHERE plaza_id = (SELECT id FROM plazas WHERE nombre = 'Coatzacoalcos' LIMIT 1);
