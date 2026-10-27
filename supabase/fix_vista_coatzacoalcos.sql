-- ============================================================================
-- VER: Recrear vista v_dashboard_renting filtrada solo por Coatzacoalcos
-- Ejecutar en: Supabase Dashboard > SQL Editor > pegar -> Run
-- ============================================================================

-- Primero eliminar la vista existente (necesario para cambiar tipos de columnas)
DROP VIEW IF EXISTS v_dashboard_renting;

-- Crear la vista filtrada solo por Coatzacoalcos
CREATE VIEW v_dashboard_renting AS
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
LEFT JOIN (
    SELECT sitio_id,
           COUNT(*) AS total_instalados,
           COUNT(*) FILTER (WHERE tipo_equipo = 'UPS') AS ups_count,
           COUNT(*) FILTER (WHERE tipo_equipo = 'REGULADOR') AS regulador_count
    FROM equipos_instalados
    GROUP BY sitio_id
) ei ON ei.sitio_id = t.id
LEFT JOIN (
    SELECT sitio_id, COUNT(*) AS total_retirados
    FROM equipos_retirados
    GROUP BY sitio_id
) er ON er.sitio_id = t.id
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id
-- FILTRO: Solo plaza Coatzacoalcos (fuente de verdad: Rene google form.xlsx)
WHERE p.nombre = 'Coatzacoalcos';

-- Verificación
SELECT 'Total tiendas en vista (solo Coatzacoalcos)' AS resultado, count(*) AS cantidad
FROM v_dashboard_renting;

SELECT color_semaforo, count(*) as cantidad
FROM v_dashboard_renting
GROUP BY color_semaforo;