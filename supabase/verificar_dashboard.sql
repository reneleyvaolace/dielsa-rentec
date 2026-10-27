-- ============================================================================
-- VERIFICACIÓN: vista v_dashboard_renting para Coatzacoalcos
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- 1. Conteo total de filas en la vista para Coatzacoalcos
SELECT count(*) as total_dashboard_rows
FROM v_dashboard_renting
WHERE plaza_nombre = 'Coatzacoalcos';

-- 2. Muestra de 15 filas con todos los campos clave
SELECT sitio_id, cr, tienda, energia, estatus_servicio, fecha_instalacion,
       observaciones, color_semaforo, plaza_nombre, region, cuadrilla_nombre,
       operador_nombre, operador_rol, equipos_instalados_total, ups_instalados,
       reguladores_instalados, equipos_retirados_total,
       estado_factura, monto_factura, numero_factura, fecha_emision, fecha_pago
FROM v_dashboard_renting
WHERE plaza_nombre = 'Coatzacoalcos'
ORDER BY cr
LIMIT 15;

-- 3. Conteo por color_semaforo desde la vista
SELECT color_semaforo, count(*) as cantidad
FROM v_dashboard_renting
WHERE plaza_nombre = 'Coatzacoalcos'
GROUP BY color_semaforo
ORDER BY color_semaforo;

-- 4. Conteo por estatus_servicio desde la vista
SELECT estatus_servicio, count(*) as cantidad
FROM v_dashboard_renting
WHERE plaza_nombre = 'Coatzacoalcos'
GROUP BY estatus_servicio
ORDER BY estatus_servicio;

-- 5. Tiendas que tienen equipos pero sin factura (para verificar JOINs)
SELECT cr, tienda, equipos_instalados_total, ups_instalados, reguladores_instalados,
       equipos_retirados_total, estado_factura, monto_factura
FROM v_dashboard_renting
WHERE plaza_nombre = 'Coatzacoalcos'
  AND equipos_instalados_total > 0
ORDER BY cr
LIMIT 10;
