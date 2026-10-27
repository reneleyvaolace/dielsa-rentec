-- ============================================================================
-- MODULO DE CATALOGOS: estados, localidades, plazas y tiendas
-- Ejecutar en Supabase Dashboard > SQL Editor (como postgres).
-- Idempotente: se puede ejecutar mas de una vez sin duplicar datos.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Catalogo de estados (geograficos)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.estados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS estados_nombre_lower_key
    ON public.estados (LOWER(nombre));

-- ----------------------------------------------------------------------------
-- 2. Catalogo de localidades (pertenece a un estado)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.localidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estado_id UUID NOT NULL REFERENCES public.estados(id) ON DELETE RESTRICT,
    nombre VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT localidades_estado_nombre_key UNIQUE (estado_id, nombre)
);

CREATE UNIQUE INDEX IF NOT EXISTS localidades_estado_nombre_lower_key
    ON public.localidades (estado_id, LOWER(nombre));

-- ----------------------------------------------------------------------------
-- 3. Vinculo plaza -> localidad (nullable para no romper datos existentes)
-- ----------------------------------------------------------------------------
ALTER TABLE public.plazas
    ADD COLUMN IF NOT EXISTS localidad_id UUID
    REFERENCES public.localidades(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_plazas_localidad
    ON public.plazas (localidad_id);

-- ----------------------------------------------------------------------------
-- 4. Seed: Veracruz con sus localidades y enlace de las plazas existentes
-- ----------------------------------------------------------------------------
INSERT INTO public.estados (nombre)
VALUES ('Veracruz')
ON CONFLICT DO NOTHING;

INSERT INTO public.localidades (estado_id, nombre)
SELECT e.id, v.nombre
FROM public.estados e
CROSS JOIN (VALUES ('Coatzacoalcos'), ('Poza Rica')) AS v(nombre)
WHERE LOWER(e.nombre) = 'veracruz'
ON CONFLICT DO NOTHING;

UPDATE public.plazas p
SET localidad_id = l.id
FROM public.localidades l
JOIN public.estados e ON e.id = l.estado_id
WHERE p.localidad_id IS NULL
  AND LOWER(TRIM(p.region)) = LOWER(e.nombre)
  AND LOWER(TRIM(p.nombre)) = LOWER(l.nombre);

-- ----------------------------------------------------------------------------
-- 5. Facturacion inicial automatica al crear una tienda
--    Evita que una tienda nueva quede sin fila en facturacion_sitios.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.crear_facturacion_inicial()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.facturacion_sitios (sitio_id, estado_factura, monto_factura)
    VALUES (NEW.id, 'Pendiente', 0)
    ON CONFLICT (sitio_id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_facturacion_inicial ON public.tiendas;

CREATE TRIGGER trg_facturacion_inicial
AFTER INSERT ON public.tiendas
FOR EACH ROW
EXECUTE FUNCTION public.crear_facturacion_inicial();

-- Backfill por si alguna tienda existente no tiene fila de facturacion
INSERT INTO public.facturacion_sitios (sitio_id, estado_factura, monto_factura)
SELECT t.id, 'Pendiente', 0
FROM public.tiendas t
LEFT JOIN public.facturacion_sitios f ON f.sitio_id = t.id
WHERE f.id IS NULL
ON CONFLICT (sitio_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Permisos (RLS permanece deshabilitado, igual que el resto del esquema)
-- ----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estados TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.localidades TO anon, authenticated, service_role;

-- Las tablas nuevas nacen con RLS activo en este proyecto; el resto del
-- esquema opera sin RLS (deuda documentada). Se desactiva para que la app
-- anon pueda leer y escribir los catálogos igual que en las demas tablas.
ALTER TABLE public.estados DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.localidades DISABLE ROW LEVEL SECURITY;

COMMIT;

-- ============================================================================
-- VERIFICACION: estos SELECT deben devolver 1, 2, 2, 0, 0
-- ============================================================================
SELECT 'estados' AS concepto, COUNT(*) AS total FROM public.estados
UNION ALL
SELECT 'localidades', COUNT(*) FROM public.localidades
UNION ALL
SELECT 'plazas', COUNT(*) FROM public.plazas
UNION ALL
SELECT 'plazas sin localidad', COUNT(*) FROM public.plazas WHERE localidad_id IS NULL
UNION ALL
SELECT 'tiendas sin facturacion', COUNT(*)
FROM public.tiendas t
LEFT JOIN public.facturacion_sitios f ON f.sitio_id = t.id
WHERE f.id IS NULL;

SELECT p.nombre AS plaza, p.region, e.nombre AS estado, l.nombre AS localidad
FROM public.plazas p
LEFT JOIN public.localidades l ON l.id = p.localidad_id
LEFT JOIN public.estados e ON e.id = l.estado_id
ORDER BY p.nombre;
