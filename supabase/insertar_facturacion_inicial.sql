-- ============================================================================
-- INSERTAR DATOS INICIALES DE FACTURACIÓN PARA TODAS LAS TIENDAS
-- Ejecutar en Supabase Dashboard > SQL Editor
-- ============================================================================

-- Insertar un registro de facturación por cada tienda que no tenga uno
-- Estado inicial: Pendiente, Monto: 0.00
INSERT INTO facturacion_sitios (sitio_id, estado_factura, monto_factura, fecha_emision, notas_finanzas, updated_by)
SELECT 
    t.id,
    'Pendiente',
    0.00,
    CURRENT_DATE,
    'Registro inicial creado automáticamente',
    NULL
FROM tiendas t
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id
WHERE f.id IS NULL
ON CONFLICT (sitio_id) DO NOTHING;

-- Verificar cuántos registros se crearon
SELECT 
    COUNT(*) as total_tiendas,
    COUNT(f.id) as con_facturacion
FROM tiendas t
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id;

-- Ver muestra de los datos (con nombre de plaza via JOIN)
SELECT 
    t.cr,
    t.nombre_tienda,
    p.nombre as plaza,
    f.estado_factura,
    f.monto_factura
FROM tiendas t
LEFT JOIN facturacion_sitios f ON f.sitio_id = t.id
LEFT JOIN plazas p ON p.id = t.plaza_id
ORDER BY t.cr
LIMIT 10;
