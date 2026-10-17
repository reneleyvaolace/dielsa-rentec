-- ============================================================================
-- VINCULAR USUARIOS EN TABLA 'usuarios' - DIELSA - RENTEC
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- PASO PREVIO: Crear los 3 usuarios en Supabase Dashboard > Authentication > Users
--   - supervisor@local.test / password123
--   - operador@local.test / password123
--   - finanzas@local.test / password123
-- Luego copiar los UUID de auth.users y ejecutar este script:
-- ============================================================================

-- Obtener el ID de la plaza Poza Rica
DO $$
DECLARE
    v_plaza_id UUID;
    v_sup_id UUID := 'PEGAR_AQUI_UUID_SUPERVISOR';
    v_op_id UUID := 'PEGAR_AQUI_UUID_OPERADOR';
    v_fin_id UUID := 'PEGAR_AQUI_UUID_FINANZAS';
BEGIN
    SELECT id INTO v_plaza_id FROM plazas WHERE nombre = 'Poza Rica';

    -- Validar que los UUIDs no sean placeholders
    IF v_sup_id::text = 'PEGAR_AQUI_UUID_SUPERVISOR' THEN
        RAISE EXCEPTION 'Debes reemplazar PEGAR_AQUI_UUID_SUPERVISOR con el UUID real de auth.users';
    END IF;
    IF v_op_id::text = 'PEGAR_AQUI_UUID_OPERADOR' THEN
        RAISE EXCEPTION 'Debes reemplazar PEGAR_AQUI_UUID_OPERADOR con el UUID real de auth.users';
    END IF;
    IF v_fin_id::text = 'PEGAR_AQUI_UUID_FINANZAS' THEN
        RAISE EXCEPTION 'Debes reemplazar PEGAR_AQUI_UUID_FINANZAS con el UUID real de auth.users';
    END IF;

    -- Insertar o actualizar usuarios en la tabla usuarios
    INSERT INTO usuarios (supabase_auth_id, email, nombre_completo, role, plaza_id, cuadrilla_id, activo) VALUES
    (v_sup_id, 'supervisor', 'Supervisor General', 'supervisor', NULL, NULL, TRUE),
    (v_op_id, 'operador', 'Operador Dielsa - Rentec', 'operador', v_plaza_id, NULL, TRUE),
    (v_fin_id, 'finanzas', 'Finanzas Dielsa - Rentec', 'finanzas', v_plaza_id, NULL, TRUE)
    ON CONFLICT (email) DO UPDATE SET
        supabase_auth_id = EXCLUDED.supabase_auth_id,
        nombre_completo = EXCLUDED.nombre_completo,
        role = EXCLUDED.role,
        plaza_id = EXCLUDED.plaza_id,
        cuadrilla_id = EXCLUDED.cuadrilla_id,
        activo = EXCLUDED.activo,
        updated_at = NOW();

    RAISE NOTICE 'Usuarios vinculados correctamente en tabla usuarios';
END $$;

-- Verificar que los usuarios estén vinculados
SELECT id, supabase_auth_id, email, nombre_completo, role, plaza_id, activo
FROM usuarios
ORDER BY role, email;
