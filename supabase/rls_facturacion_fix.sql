-- ============================================================================
-- FIX RLS: facturacion_sitios
-- Problema: guardar monto/estado de facturación fallaba con:
-- "new row violates row-level security policy for table facturacion_sitios"
-- Causa: policies sin WITH CHECK y Finanzas restringido por plaza.
-- Solución: USING + WITH CHECK y acceso total a Finanzas.
-- Aplicado en Supabase Dashboard/SQL Editor.
-- ============================================================================

BEGIN;

DROP POLICY IF EXISTS "supervisor_all_facturacion_sitios" ON facturacion_sitios;
DROP POLICY IF EXISTS "finanzas_all_facturacion_sitios" ON facturacion_sitios;

CREATE POLICY "supervisor_all_facturacion_sitios" ON facturacion_sitios
    FOR ALL
    USING (
        EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
    )
    WITH CHECK (
        EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
    );

CREATE POLICY "finanzas_all_facturacion_sitios" ON facturacion_sitios
    FOR ALL
    USING (
        EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas')
    )
    WITH CHECK (
        EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas')
    );

COMMIT;
