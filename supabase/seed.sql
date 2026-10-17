-- ============================================================================
-- SEED DATA - 98 TIENDAS PLAZA POZA RICA (desde Excel ACTIVOS)
-- Versión: 1.0.0 | Última actualización: 2026-10-14
-- Ejecutar DESPUÉS de schema.sql
-- ============================================================================

DO $$
DECLARE
    v_plaza_id UUID;
    v_cuadrilla_marin UUID;
    v_cuadrilla_javier UUID;
    v_cuadrilla_carlos UUID;
    v_cuadrilla_raul UUID;
    v_cuadrilla_paco UUID;
    v_cuadrilla_sin UUID;
    v_responsable_marin UUID;
    v_responsable_javier UUID;
    v_responsable_carlos UUID;
    v_responsable_raul UUID;
    v_responsable_paco UUID;
BEGIN
    -- Obtener IDs
    SELECT id INTO v_plaza_id FROM plazas WHERE nombre = 'Poza Rica' LIMIT 1;
    
    SELECT id INTO v_cuadrilla_marin FROM cuadrillas WHERE nombre = 'Cuadrilla Marín' AND plaza_id = v_plaza_id LIMIT 1;
    SELECT id INTO v_cuadrilla_javier FROM cuadrillas WHERE nombre = 'Cuadrilla Javier' AND plaza_id = v_plaza_id LIMIT 1;
    SELECT id INTO v_cuadrilla_carlos FROM cuadrillas WHERE nombre = 'Cuadrilla Carlos' AND plaza_id = v_plaza_id LIMIT 1;
    SELECT id INTO v_cuadrilla_raul FROM cuadrillas WHERE nombre = 'Cuadrilla Raúl' AND plaza_id = v_plaza_id LIMIT 1;
    SELECT id INTO v_cuadrilla_paco FROM cuadrillas WHERE nombre = 'Cuadrilla Paco' AND plaza_id = v_plaza_id LIMIT 1;
    SELECT id INTO v_cuadrilla_sin FROM cuadrillas WHERE nombre = 'Sin Asignar' AND plaza_id = v_plaza_id LIMIT 1;
    
    -- Crear responsables
    INSERT INTO responsables (nombre, apellido, puesto, cuadrilla_id, telefono, email) VALUES
    ('SR.', 'MARIN', 'jefe', v_cuadrilla_marin, '55-0000-0001', 'marin'),
    ('JAVIER', '', 'jefe', v_cuadrilla_javier, '55-0000-0002', 'javier'),
    ('CARLOS', '', 'jefe', v_cuadrilla_carlos, '55-0000-0003', 'carlos'),
    ('RAUL', '', 'jefe', v_cuadrilla_raul, '55-0000-0004', 'raul'),
    ('PACO', '', 'jefe', v_cuadrilla_paco, '55-0000-0005', 'paco')
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_responsable_marin; -- solo captura el último, los demás se obtienen abajo
    
    -- Obtener IDs de responsables creados
    SELECT id INTO v_responsable_marin FROM responsables WHERE apellido = 'MARIN' AND cuadrilla_id = v_cuadrilla_marin LIMIT 1;
    SELECT id INTO v_responsable_javier FROM responsables WHERE nombre = 'JAVIER' AND cuadrilla_id = v_cuadrilla_javier LIMIT 1;
    SELECT id INTO v_responsable_carlos FROM responsables WHERE nombre = 'CARLOS' AND cuadrilla_id = v_cuadrilla_carlos LIMIT 1;
    SELECT id INTO v_responsable_raul FROM responsables WHERE nombre = 'RAUL' AND cuadrilla_id = v_cuadrilla_raul LIMIT 1;
    SELECT id INTO v_responsable_paco FROM responsables WHERE nombre = 'PACO' AND cuadrilla_id = v_cuadrilla_paco LIMIT 1;
    
    -- Insertar 98 tiendas (datos reales del Excel hoja ACTIVOS)
    -- Formato: (numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, responsable_id, cuadrilla_id, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones, retirados)
    
    -- Cuadrilla Marín (tienda 16)
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones)
    VALUES (v_plaza_id, v_cuadrilla_marin, v_responsable_marin, 16, '50KLA', 'Kilometro 50', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2616162332', 'AF NO APLICA', 'OPERANDO', 'REASA PC3000', '57511', 'AF NO APLICA', 'OPERANDO')
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
    -- Cuadrilla Javier (tiendas 19, 68)
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones, retirados)
    VALUES 
    (v_plaza_id, v_cuadrilla_javier, v_responsable_javier, 19, '50FQT', 'Mecatepec', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2617260100', '05561808', 'OPERANDO', 'REASA PC3000', '57431', '05561807', 'OPERANDO', 
     '{"ups_1": {"descripcion": "SB XRN 21-801", "serie": "E11130417", "placa": "00989328", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "SB XRN 21-801", "serie": "E11130416", "placa": "00989329", "estado": "NO FUNCIONA"}}'::jsonb),
    (v_plaza_id, v_cuadrilla_javier, v_responsable_javier, 68, '50LQY', 'Motolinia PAZ', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2614260408', '05561912', 'OPERANDO', 'REASA PC3000', '57414', '05561911', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13484", "placa": "03302750", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13547", "placa": "03302751", "estado": "NO FUNCIONA"}}'::jsonb)
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
    -- Cuadrilla Carlos (tiendas 35, 58, 61)
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones, retirados)
    VALUES 
    (v_plaza_id, v_cuadrilla_carlos, v_responsable_carlos, 35, '50HXL', 'Trebol', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2616262508', '05561789', 'OPERANDO', 'REASA PC3000', '57378', '05561790', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 1000", "serie": "3S1632X01783", "placa": "02709117", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "ISB PC1000", "serie": "660077603032", "placa": "00989345", "estado": "FUNCIONA"}}'::jsonb),
    (v_plaza_id, v_cuadrilla_carlos, v_responsable_carlos, 58, '50AY7', 'Alfonso Bermudez PAZ', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2617260088', '05561806', 'OPERANDO', 'REASA PC3000', '57485', '05561805', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S1949X11955", "placa": "03138888", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "30732", "placa": "03138881", "estado": "FUNCIONA"}}'::jsonb),
    (v_plaza_id, v_cuadrilla_carlos, v_responsable_carlos, 61, '501P6', 'Ixhuatlan de Madero PAZ', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2616262507', '05561800', 'OPERANDO', 'REASA PC3000', '57486', '05561799', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2029X11238", "placa": "03436870", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S1921X11469", "placa": "03138766", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 750 C", "serie": "3S1921X11453", "placa": "AF NO VISIBLE", "estado": "NO FUNCIONA"}, "ups_4": {"descripcion": "APC SMT 750 C", "serie": "3S2139X10115", "placa": "03302930", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "30555", "placa": "03138749", "estado": "FUNCIONA"}}'::jsonb)
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
    -- Cuadrilla Raúl (tiendas 48, 90)
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones, retirados)
    VALUES 
    (v_plaza_id, v_cuadrilla_raul, v_responsable_raul, 48, '50W8L', 'Alvaro Obregon PAZ', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2616262475', '05561792', 'OPERANDO', 'REASA PC3000', '57489', '05561791', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 1000", "serie": "3S1902X00020", "placa": "02896719", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 1000", "serie": "3S1902X00034", "placa": "02896732", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 1000", "serie": "3S1902X00040", "placa": "02896723", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC4000", "serie": "53241", "placa": "02896733", "estado": "FUNCIONA"}}'::jsonb),
    (v_plaza_id, v_cuadrilla_raul, v_responsable_raul, 90, '50X5O', 'Colombia VER', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2614151464', '05561794', 'OPERANDO', 'REASA PC3000', '57412', '05561793', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20988", "placa": "03637450", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20931", "placa": "03637448", "estado": "NO FUNCIONA"}, "ups_3": {"descripcion": "APC SMT 750 C", "serie": "3S2139X20943", "placa": "03637449", "estado": "NO FUNCIONA"}, "regulador_1": {"descripcion": "REASA PC3000", "serie": "34292", "placa": "03637447", "estado": "FUNCIONA"}}'::jsonb)
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
    -- Cuadrilla Paco (tienda 71)
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, fecha_instalacion, ups_descripcion, ups_serie, ups_placa_activo, ups_observaciones, regulador_descripcion, regulador_serie, regulador_placa_activo, regulador_observaciones, retirados)
    VALUES 
    (v_plaza_id, v_cuadrilla_paco, v_responsable_paco, 71, '50LQY', 'Motolinia PAZ', 'APLICA', 'terminada', '2026-10-13', 'APC SMX 3000 LV', 'AS2614260408', '05561912', 'OPERANDO', 'REASA PC3000', '57414', '05561911', 'OPERANDO',
     '{"ups_1": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13484", "placa": "03302750", "estado": "NO FUNCIONA"}, "ups_2": {"descripcion": "APC SMT 750 C", "serie": "3S2007X13547", "placa": "03302751", "estado": "NO FUNCIONA"}}'::jsonb)
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
    -- Tiendas Sin Asignar (el resto: 1-15, 17-18, 20-34, 36-47, 49-57, 59-60, 62-67, 69-70, 72-89, 91-98)
    -- Todas con estado 'no_empezada' o 'en_proceso' según tengan fecha/equipos
    -- Insertar en lote las 90 tiendas restantes con datos básicos
    
    INSERT INTO tiendas (plaza_id, cuadrilla_id, responsable_id, numero_orden, cr, nombre_tienda, energia, estado, ups_descripcion, regulador_descripcion)
    SELECT v_plaza_id, v_cuadrilla_sin, NULL, n, cr, tienda, energia, 
           CASE WHEN fecha_inst IS NOT NULL THEN 'en_proceso' ELSE 'no_empezada' END,
           'APC SMX 3000 LV', 'REASA PC3000'
    FROM (VALUES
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
    ) AS t(n, cr, tienda, energia, fecha_inst)
    ON CONFLICT (plaza_id, numero_orden) DO NOTHING;
    
END $$;

-- ============================================================================
-- USUARIOS DEMO (se crean via Supabase Auth UI, luego se vinculan aquí)
-- ============================================================================

-- Instrucciones:
-- 1. En Supabase Dashboard > Authentication > Users > Add User
-- 2. Crear 3 usuarios con email/password (email ficticio para Auth):
--    - supervisor@local.test / password123 (role: supervisor)
--    - operador@local.test / password123 (role: operador, plaza_id: Poza Rica)
--    - finanzas@local.test / password123 (role: finanzas, plaza_id: Poza Rica)
-- 3. Copiar el UUID de auth.users y ejecutar (usuarios del sistema usan solo username):

-- INSERT INTO usuarios (supabase_auth_id, email, nombre_completo, role, plaza_id, cuadrilla_id) VALUES
-- ('UUID_SUPERVISOR', 'supervisor', 'Supervisor General', 'supervisor', NULL, NULL),
-- ('UUID_OPERADOR', 'operador', 'Operador Poza Rica', 'operador', (SELECT id FROM plazas WHERE nombre='Poza Rica'), NULL),
-- ('UUID_FINANZAS', 'finanzas', 'Finanzas Poza Rica', 'finanzas', (SELECT id FROM plazas WHERE nombre='Poza Rica'), NULL)
-- ON CONFLICT (email) DO NOTHING;