-- ============================================================================
-- ACTUALIZAR VISTA v_dashboard_renting - INCLUIR CAMPOS DE VALIDACIÓN
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

-- Eliminar la vista existente (necesario porque cambió el tipo de dato de sitio_id)
DROP VIEW IF EXISTS v_dashboard_renting;

-- Crear la vista con los campos de validación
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
    f.fecha_pago,
    -- CAMPOS DE VALIDACIÓN (nuevos)
    t.estado_validacion,
    t.aprobado_por_supervisor,
    t.fecha_aprobacion_supervisor,
    t.aprobado_por_coordinador,
    t.fecha_aprobacion_coordinador,
    t.observaciones_validacion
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
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id;

-- Verificación
SELECT 'VISTA v_dashboard_renting ACTUALIZADA CON CAMPOS DE VALIDACIÓN' AS resultado;

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'v_dashboard_renting'
AND column_name IN ('estado_validacion', 'aprobado_por_supervisor', 'fecha_aprobacion_supervisor', 'aprobado_por_coordinador', 'fecha_aprobacion_coordinador', 'observaciones_validacion')
ORDER BY column_name;