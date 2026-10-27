-- ============================================================================
-- CORRECCIÓN: Vista v_dashboard_renting (eliminar duplicación de tiendas)
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- Recrear la vista asegurando una fila por tienda (sin duplicación por JOINs)
-- Filtro: solo plaza Coatzacoalcos (fuente de verdad: Rene google form.xlsx)
CREATE OR REPLACE VIEW v_dashboard_renting AS
SELECT
    t.id AS sitio_id,
    t.cr,
    t.nombre_tienda AS tienda,
    t.energia,
    t.estado AS estatus_servicio,
    t.fecha_instalacion,
    t.observaciones,
    t.color_semaforo,
    p.nombre AS plaza_nombre,
    p.region,
    c.nombre AS cuadrilla_nombre,
    u.nombre_completo AS operador_nombre,
    u.role AS operador_rol,
    COALESCE(ei.total_instalados, 0) AS equipos_instalados_total,
    COALESCE(ei.ups_count, 0) AS ups_instalados,
    COALESCE(ei.regulador_count, 0) AS reguladores_instalados,
    COALESCE(er.total_retirados, 0) AS equipos_retirados_total,
    f.estado_factura,
    f.monto_factura,
    f.numero_factura,
    f.fecha_emision,
    f.fecha_pago
FROM tiendas t
LEFT JOIN plazas p ON t.plaza_id = p.id
LEFT JOIN cuadrillas c ON t.cuadrilla_id = c.id
LEFT JOIN usuarios u ON t.responsable_id = u.id
-- Subconsulta agregada por sitio_id (una fila por tienda, sin duplicar)
LEFT JOIN (
    SELECT sitio_id,
           COUNT(*) AS total_instalados,
           COUNT(*) FILTER (WHERE tipo_equipo = 'UPS') AS ups_count,
           COUNT(*) FILTER (WHERE tipo_equipo = 'REGULADOR') AS regulador_count
    FROM equipos_instalados
    GROUP BY sitio_id
) ei ON ei.sitio_id = t.id
-- Subconsulta agregada por sitio_id (una fila por tienda, sin duplicar)
LEFT JOIN (
    SELECT sitio_id, COUNT(*) AS total_retirados
    FROM equipos_retirados
    GROUP BY sitio_id
) er ON er.sitio_id = t.id
-- facturacion_sitios tiene UNIQUE en sitio_id, por lo que no duplica
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id
-- FILTRO: Solo tienda de plaza Coatzacoalcos (fuente de verdad)
WHERE p.nombre = 'Coatzacoalcos';

-- Verificación: contar tiendas totales (debería coincidir con el número real de tiendas)
SELECT 'Total tiendas en vista:' AS descripcion, count(*) AS cantidad FROM v_dashboard_renting;

-- Verificación: tiendas por plaza (usar plaza_nombre de la vista, no hacer JOIN)
SELECT plaza_nombre AS plaza, count(*) AS tiendas
FROM v_dashboard_renting
GROUP BY plaza_nombre
ORDER BY tiendas DESC;
