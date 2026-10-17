-- ============================================================================
-- SEED COMPLETO - DIELSA RENTEC (Poza Rica)
-- Ejecutar en Supabase SQL Editor: pegar → Run
-- Idempotente: se puede ejecutar varias veces sin duplicar datos
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. FIX: función calcular_color_semaforo (columna correcta: estado, no estatus_servicio)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION calcular_color_semaforo(sitio_id_param UUID)
RETURNS TEXT AS $$
DECLARE
    v_fecha_instalacion DATE;
    v_estatus TEXT;
    v_observaciones TEXT;
    v_equipos_count INTEGER;
    v_equipos_completos INTEGER;
    v_factura_pagada BOOLEAN;
BEGIN
    -- Obtener datos de la tienda (columna 'estado', no 'estatus_servicio')
    SELECT fecha_instalacion, estado, observaciones
    INTO v_fecha_instalacion, v_estatus, v_observaciones
    FROM tiendas WHERE id = sitio_id_param;

    -- Verificar si factura está pagada
    SELECT factura_emitida_pagada INTO v_factura_pagada
    FROM tiendas WHERE id = sitio_id_param;

    -- Contar equipos instalados y completos
    SELECT COUNT(*), COUNT(*) FILTER (
        WHERE numero_serie IS NOT NULL AND placa_activo_fijo IS NOT NULL
    ) INTO v_equipos_count, v_equipos_completos
    FROM equipos_instalados
    WHERE sitio_id = sitio_id_param;

    -- Reglas de negocio del semáforo
    IF v_factura_pagada THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND v_equipos_count > 0 AND v_equipos_completos = v_equipos_count THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND (v_equipos_count = 0 OR v_equipos_completos < v_equipos_count) THEN
        RETURN 'Naranja';
    ELSIF v_estatus = 'INCIDENCIA / GARANTÍA' OR v_observaciones ILIKE '%dañado%' OR v_observaciones ILIKE '%sin placa%' OR v_observaciones ILIKE '%falta de placa%' THEN
        RETURN 'Amarillo';
    ELSE
        RETURN 'Rojo';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Recrear trigger de semáforo en tiendas (por si existía versión vieja)
DROP TRIGGER IF EXISTS trigger_semaforo_tienda ON tiendas;
CREATE TRIGGER trigger_semaforo_tienda
    BEFORE INSERT OR UPDATE ON tiendas
    FOR EACH ROW
    EXECUTE FUNCTION calcular_semaforo_sitio();

-- ----------------------------------------------------------------------------
-- 1. INSERTAR RESPONSABLES (5)
-- ----------------------------------------------------------------------------
INSERT INTO responsables (id, nombre, apellido, puesto, cuadrilla_id, telefono, email, estado, fecha_ingreso)
VALUES
  (gen_random_uuid(), 'SR.', 'MARIN', 'jefe', (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Marín' LIMIT 1), '55-0000-0001', 'marin', 'activo', CURRENT_DATE),
  (gen_random_uuid(), 'JAVIER', '', 'jefe', (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Javier' LIMIT 1), '55-0000-0002', 'javier', 'activo', CURRENT_DATE),
  (gen_random_uuid(), 'CARLOS', '', 'jefe', (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Carlos' LIMIT 1), '55-0000-0003', 'carlos', 'activo', CURRENT_DATE),
  (gen_random_uuid(), 'RAUL', '', 'jefe', (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Raúl' LIMIT 1), '55-0000-0004', 'raul', 'activo', CURRENT_DATE),
  (gen_random_uuid(), 'PACO', '', 'jefe', (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Paco' LIMIT 1), '55-0000-0005', 'paco', 'activo', CURRENT_DATE)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. INSERTAR 98 TIENDAS
-- ----------------------------------------------------------------------------
-- Variables de conveniencia (usamos subconsultas LIMIT 1 para evitar P0003)
WITH ids AS (
    SELECT 
        (SELECT id FROM plazas WHERE nombre = 'Poza Rica' LIMIT 1) AS plaza_id,
        (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Marín' LIMIT 1) AS cuadrilla_marin,
        (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Javier' LIMIT 1) AS cuadrilla_javier,
        (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Carlos' LIMIT 1) AS cuadrilla_carlos,
        (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Raúl' LIMIT 1) AS cuadrilla_raul,
        (SELECT id FROM cuadrillas WHERE nombre = 'Cuadrilla Paco' LIMIT 1) AS cuadrilla_paco,
        (SELECT id FROM cuadrillas WHERE nombre = 'Sin Asignar' LIMIT 1) AS cuadrilla_sin,
        (SELECT id FROM responsables WHERE apellido = 'MARIN' LIMIT 1) AS resp_marin,
        (SELECT id FROM responsables WHERE nombre = 'JAVIER' LIMIT 1) AS resp_javier,
        (SELECT id FROM responsables WHERE nombre = 'CARLOS' LIMIT 1) AS resp_carlos,
        (SELECT id FROM responsables WHERE nombre = 'RAUL' LIMIT 1) AS resp_raul,
        (SELECT id FROM responsables WHERE nombre = 'PACO' LIMIT 1) AS resp_paco
)
INSERT INTO tiendas (
    plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda,
    energia, estado, fecha_instalacion, ups_descripcion, ups_serie,
    ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie,
    regulador_placa_activo, regulador_observaciones, retirados
)
SELECT 
    ids.plaza_id,
    -- Cuadrilla Marín (tienda 16)
    CASE WHEN v.numero_orden = 16 THEN ids.cuadrilla_marin
         -- Cuadrilla Javier (tiendas 19, 68)
         WHEN v.numero_orden IN (19, 68) THEN ids.cuadrilla_javier
         -- Cuadrilla Carlos (tiendas 35, 58, 61)
         WHEN v.numero_orden IN (35, 58, 61) THEN ids.cuadrilla_carlos
         -- Cuadrilla Raúl (tiendas 48, 90)
         WHEN v.numero_orden IN (48, 90) THEN ids.cuadrilla_raul
         -- Cuadrilla Paco (tienda 71)
         WHEN v.numero_orden = 71 THEN ids.cuadrilla_paco
         ELSE ids.cuadrilla_sin END,
    CASE WHEN v.numero_orden = 16 THEN ids.resp_marin
         WHEN v.numero_orden IN (19, 68) THEN ids.resp_javier
         WHEN v.numero_orden IN (35, 58, 61) THEN ids.resp_carlos
         WHEN v.numero_orden IN (48, 90) THEN ids.resp_raul
         WHEN v.numero_orden = 71 THEN ids.resp_paco
         ELSE NULL END,
    v.numero_orden, v.cr, v.nombre_tienda, v.energia,
    CASE WHEN v.fecha_inst IS NOT NULL THEN 'en_proceso' ELSE 'no_empezada' END::tiendas.estado%TYPE,
    v.fecha_inst,
    v.ups_desc, v.ups_serie, v.ups_placa, v.ups_obs,
    v.reg_desc, v.reg_serie, v.reg_placa, v.reg_obs,
    v.retirados
FROM ids,
(VALUES
  -- Cuadrilla Marín (1 tienda)
  (16, '50KLA', 'Kilometro 50', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2616162332', 'AF NO APLICA', 'OPERANDO',
   'REASA PC3000', '57511', 'AF NO APLICA', 'OPERANDO', NULL::jsonb),

  -- Cuadrilla Javier (2 tiendas)
  (19, '50FQT', 'Mecatepec', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2617260100', '05561808', 'OPERANDO',
   'REASA PC3000', '57431', '05561807', 'OPERANDO',
   '{"ups_1": {"descripcion": "SB XRN 21-801", "serie": "E11130417", "placa": "00989328", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "SB XRN 21-801", "serie": "E11130416", "placa": "00989329", "estado": "NO FUNCIONA"}}'::jsonb),
  (68, '50LQY', 'Motolinia PAZ', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2614260408', '05561912', 'OPERANDO',
   'REASA PC3000', '57414', '05561911', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13484", "placa": "03302750", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S1921X11547", "placa": "03302751", "estado": "NO FUNCIONA"}}'::jsonb),

  -- Cuadrilla Carlos (3 tiendas)
  (35, '50HXL', 'Trebol', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2616262508', '05561789', 'OPERANDO',
   'REASA PC3000', '57378', '05561790', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 1000", "serie": "3S1632X01783", "placa": "02709117", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "ISB PC1000", "serie": "660077603032", "placa": "00989345", "estado": "FUNCIONA"}}'::jsonb),
  (58, '50AY7', 'Alfonso Bermudez PAZ', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2617260088', '05561806', 'OPERANDO',
   'REASA PC3000', '57485', '05561805', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S1949X11955", "placa": "03138888", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "30732", "placa": "03138881", "estado": "FUNCIONA"}}'::jsonb),
  (61, '501P6', 'Ixhuatlan de Madero PAZ', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2616262507', '05561800', 'OPERANDO',
   'REASA PC3000', '57486', '05561799', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2029X11238", "placa": "03436870", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S1921X11469", "placa": "03138766", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 750 C", "serie": "3S1921X11453", "placa": "AF NO VISIBLE", "estado": "NO FUNCIONA"}, "ups_4": {"descripcion": "APC SMT 750 C", "serie": "3S2139X10115", "placa": "03302930", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "30555", "placa": "03138749", "estado": "FUNCIONA"}}'::jsonb),

  -- Cuadrilla Raúl (2 tiendas)
  (48, '50W8L', 'Alvaro Obregon PAZ', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2616262475', '05561792', 'OPERANDO',
   'REASA PC3000', '57489', '05561791', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 1000", "serie": "3S1902X00020", "placa": "02896719", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 1000", "serie": "3S1902X00034", "placa": "02896732", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 1000", "serie": "3S1902X00040", "placa": "02896723", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC4000", "serie": "53241", "placa": "02896733", "estado": "FUNCIONA"}}'::jsonb),
  (90, '50X5O', 'Colombia VER', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2614151464', '05561794', 'OPERANDO',
   'REASA PC3000', '57412', '05561793', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20988", "placa": "03637450", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20931", "placa": "03637448", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20943", "placa": "03637449", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "34292", "placa": "03637447", "estado": "FUNCIONA"}}'::jsonb),

  -- Cuadrilla Paco (1 tienda)
  (71, '50LQY', 'Motolinia PAZ', 'APLICA', '2026-10-13'::date,
   'APC SMX 3000 LV', 'AS2614260408', '05561912', 'OPERANDO',
   'REASA PC3000', '57414', '05561911', 'OPERANDO',
   '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13484", "placa": "03302750", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13547", "placa": "03302751", "estado": "NO FUNCIONA"}}'::jsonb),

  -- Tiendas Sin Asignar (90 tiendas restantes)
  (1, '50BLC', '18 DE Marzo', 'APLICA', NULL),
  (2, '50VHM', '6 Norte', 'APLICA', NULL),
  (3, '50VCS', '6 Oriente', 'NO APLICA', NULL),
  (4, '50OAJ', 'Allende', 'APLICA', NULL),
  (5, '50QVI', 'Amatlan', 'APLICA', NULL),
  (6, '50GDH', 'Aquiles', 'APLICA', NULL),
  (7, '50SUR', 'Avila Camacho', 'APLICA', NULL),
  (8, '50XZM', 'CCM', 'APLICA', NULL),
  (9, '50FNJ', 'Cedro', 'APLICA', NULL),
  (10, '50UHH', 'Chopo', 'APLICA', NULL),
  (11, '50GUC', 'Cuitlahuac', 'APLICA', NULL),
  (12, '50NGC', 'Cruva Marina', 'APLICA', NULL),
  (13, '50BFC', 'Idolo II', 'APLICA', NULL),
  (14, '50UJW', 'Jauregui', 'APLICA', NULL),
  (15, '50FQO', 'Kilometro 31', 'APLICA', NULL),
  (17, '50DJX', 'La Ceiba', 'NO APLICA', NULL),
  (18, '50WXW', 'Mtz. De La Torre', 'APLICA', NULL),
  (20, '50KYB', 'Mirador', 'APLICA', NULL),
  (21, '50NSD', 'Naranjos Centro', 'APLICA', NULL),
  (22, '50NFS', 'Palencia', 'NO APLICA', NULL),
  (23, '50MQB', 'Palma', 'APLICA', NULL),
  (24, '50PNB', 'Papantla II', 'APLICA', NULL),
  (25, '50HVE', 'Parcela 41', 'APLICA', NULL),
  (26, '50VDE', 'Pavon', 'APLICA', NULL),
  (27, '50EEH', 'Petropolis', 'APLICA', NULL),
  (28, '50YXK', 'Pipila', 'APLICA', NULL),
  (29, '50IPY', 'Reforma', 'NO APLICA', NULL),
  (30, '50YHK', 'San Rafael', 'APLICA', NULL),
  (31, '50NKR', 'Sarmiento', 'APLICA', NULL),
  (32, '50UUB', 'Tejeda', 'APLICA', NULL),
  (33, '50YTF', 'Tepeyac', 'APLICA', NULL),
  (34, '50TUA', 'Tihuatlan', 'APLICA', NULL),
  (36, '50TUT', 'Tuxpan-Tampico', 'APLICA', NULL),
  (37, '50BFB', 'Tux-Tamiahua', 'NO APLICA', NULL),
  (38, '509GS', 'Villa Lazaro Centro PAZ', 'APLICA', NULL),
  (39, '50YQC', 'Zapotal', 'APLICA', NULL),
  (40, '505MX', '5 de Febrero PAZ', 'NO APLICA', NULL),
  (41, '50NEX', 'Petromex PAZ', 'APLICA', NULL),
  (42, '50N5C', 'Lopez Mateos PAZ', 'APLICA', NULL),
  (43, '50RJ7', 'Pacha PAZ', 'APLICA', NULL),
  (44, '50S7G', 'Aguascalientes PAZ', 'APLICA', NULL),
  (45, '50XH0', 'Plan de Ayala PAZ', 'APLICA', NULL),
  (46, '50V1B', 'Tecnologico PAZ', 'NO APLICA', NULL),
  (47, '50HK4', 'Tlapacoyan Centro PAZ', 'APLICA', NULL),
  (49, '504EJ', 'Obrera PAZ', 'APLICA', NULL),
  (50, '50HXN', 'Miguel Hidalgo PAZ', 'APLICA', NULL),
  (51, '508SV', 'Santa Cruz PAZ', 'APLICA', NULL),
  (52, '502O7', '2 de Diciembre PAZ', 'APLICA', NULL),
  (53, '50K68', 'Totomoxtle PAZ', 'APLICA', NULL),
  (54, '501NO', 'Venustiano Carranza PAZ', 'APLICA', NULL),
  (55, '505SQ', 'Castillo de Teayo PAZ', 'APLICA', NULL),
  (56, '50O2L', 'Rio Nilo PAZ', 'APLICA', NULL),
  (57, '50SP0', 'Avenida Tajin PAZ', 'APLICA', NULL),
  (59, '50R7U', 'Vicente Guerrero PAZ', 'APLICA', NULL),
  (60, '50CQO', 'Constitucion PAZ', 'NO APLICA', NULL),
  (62, '50OL4', 'La Garita PAZ', 'NO APLICA', NULL),
  (63, '50AZ9', 'Hidalgo PAZ', 'APLICA', NULL),
  (64, '50IQC', '3 de Mayo PAZ', 'APLICA', NULL),
  (65, '50KAU', 'Zapata PAZ', 'NO APLICA', NULL),
  (66, '5056G', 'Casitas PAZ', 'APLICA', NULL),
  (67, '50R71', 'Samuel Razzo PAZ', 'APLICA', NULL),
  (69, '50NOF', 'Cerro Azul II PAZ', 'APLICA', NULL),
  (70, '50RID', 'Central Oriente PAZ', 'APLICA', NULL),
  (72, '50USS', 'Enriquez PAZ', 'APLICA', NULL),
  (73, '5005I', 'Las Vegas PAZ', 'APLICA', NULL),
  (74, '503HQ', 'Agustin Melgar PAZ', 'APLICA', NULL),
  (75, '501MA', 'El Pireo VER', 'APLICA', NULL),
  (76, '503BR', 'Avenida Tivat PAZ', 'APLICA', NULL),
  (77, '50GXZ', 'Gtz. Zamora PAZ', 'APLICA', NULL),
  (78, '50Q1K', 'Tamalin VER', 'APLICA', NULL),
  (79, '50MT1', 'Garel VER', 'APLICA', NULL),
  (80, '50YEG', 'Catorce PAZ', 'APLICA', NULL),
  (81, '501CO', 'Tecolutla Centro PAZ', 'APLICA', NULL),
  (82, '503MU', 'Los Pinos PAZ', 'APLICA', NULL),
  (83, '507H3', 'Campamento PAZ', 'APLICA', NULL),
  (84, '507IV', 'Tamiahua PAZ', 'APLICA', NULL),
  (85, '507TA', 'Rafael Murillo PAZ', 'APLICA', NULL),
  (86, '507YD', 'Marina PAZ', 'APLICA', NULL),
  (87, '50AB2', 'Avila Ejidal VER', 'APLICA', NULL),
  (88, '50CQE', 'Costa Esmeralda PAZ', 'APLICA', NULL),
  (89, '50K4Y', 'Santa Teresa VER', 'APLICA', NULL),
  (91, '50G1B', 'Camacho PAZ', 'APLICA', NULL),
  (92, '50A7F', 'Plaza Juarez VER', 'APLICA', NULL),
  (93, '50BAK', 'Tampamachoco PAZ', 'APLICA', NULL),
  (94, '50BFD', 'Alazan PAZ', 'APLICA', NULL),
  (95, '50B1G', 'Nautla Centro PAZ', 'APLICA', NULL),
  (96, '50C4X', 'Cabo Rojo PAZ', 'APLICA', NULL),
  (97, '50FL9', 'El Huarache PAZ', 'APLICA', NULL),
  (98, '50G1W', 'Arcadia PAZ', 'APLICA', NULL)
) AS v(
    numero_orden, cr, nombre_tienda, energia, fecha_inst,
    ups_desc, ups_serie, ups_placa, ups_obs,
    reg_desc, reg_serie, reg_placa, reg_obs, retirados
)
ON CONFLICT (plaza_id, numero_orden) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. VERIFICACIÓN
-- ----------------------------------------------------------------------------
SELECT 'responsables' as tabla, count(*) as filas FROM responsables
UNION ALL
SELECT 'tiendas', count(*) FROM tiendas;
