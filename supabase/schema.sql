-- ============================================================================
-- ESQUEMA SUPABASE - DIELSA - RENTEC 2026
-- Versión: 2.0.0 | Sincronizado con BD real (localhost:8000/dashboard.html)
-- Ejecutar en: Supabase Dashboard > SQL Editor
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('supervisor', 'operador', 'finanzas', 'coordinador', 'gerencia');
    END IF;
END $$;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tienda_estado') THEN
        CREATE TYPE tienda_estado AS ENUM ('no_empezada', 'en_proceso', 'incidencia', 'terminada');
    END IF;
END $$;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'plaza_estado') THEN
        CREATE TYPE plaza_estado AS ENUM ('pendiente', 'en_progreso', 'terminada', 'facturada');
    END IF;
END $$;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'cuadrilla_estado') THEN
        CREATE TYPE cuadrilla_estado AS ENUM ('activa', 'pausada', 'inactiva');
    END IF;
END $$;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'responsable_puesto') THEN
        CREATE TYPE responsable_puesto AS ENUM ('jefe', 'tecnico', 'ayudante');
    END IF;
END $$;

-- ============================================================================
-- TABLAS PRINCIPALES
-- ============================================================================

CREATE TABLE IF NOT EXISTS estados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS estados_nombre_lower_key
    ON estados (LOWER(nombre));

CREATE TABLE IF NOT EXISTS localidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estado_id UUID NOT NULL REFERENCES estados(id) ON DELETE RESTRICT,
    nombre VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT localidades_estado_nombre_key UNIQUE (estado_id, nombre)
);

CREATE UNIQUE INDEX IF NOT EXISTS localidades_estado_nombre_lower_key
    ON localidades (estado_id, LOWER(nombre));

CREATE TABLE IF NOT EXISTS plazas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL UNIQUE,
    region VARCHAR(100) NOT NULL,
    localidad_id UUID REFERENCES localidades(id) ON DELETE SET NULL,
    estado plaza_estado DEFAULT 'pendiente',
    fecha_inicio DATE,
    fecha_fin_estimada DATE,
    fecha_fin_real DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plazas_localidad ON plazas (localidad_id);

CREATE TABLE IF NOT EXISTS cuadrillas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    nombre_cuadrilla VARCHAR(100),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    region VARCHAR(100),
    plaza VARCHAR(100),
    estado cuadrilla_estado DEFAULT 'activa',
    activo BOOLEAN DEFAULT TRUE,
    capacidad_maxima INTEGER DEFAULT 20,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    fecha_creacion TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- TABLA: CUADRILLAS DE TRABAJO (asignación real usada por index.html)
-- ============================================================================

CREATE TABLE IF NOT EXISTS cuadrillas_trabajo (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre_cuadrilla VARCHAR(100) NOT NULL,
    responsable_nombre VARCHAR(200) NOT NULL,
    puesto VARCHAR(50),
    region VARCHAR(100),
    plaza VARCHAR(100),
    tienda_cr VARCHAR(20),
    tienda_nombre VARCHAR(150),
    activo BOOLEAN DEFAULT TRUE,
    fecha_asignacion TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_responsable ON cuadrillas_trabajo(responsable_nombre);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_plaza ON cuadrillas_trabajo(plaza);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_cr ON cuadrillas_trabajo(tienda_cr);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_activo ON cuadrillas_trabajo(activo);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_trabajo_puesto ON cuadrillas_trabajo(puesto);

COMMENT ON TABLE cuadrillas_trabajo IS 'Asignación de cuadrillas de trabajo a plazas/tiendas/CR';
COMMENT ON COLUMN cuadrillas_trabajo.nombre_cuadrilla IS 'Nombre de la cuadrilla (ej: Cuadrilla Marín, Cuadrilla Alfa)';
COMMENT ON COLUMN cuadrillas_trabajo.responsable_nombre IS 'Nombre del oficial responsable';
COMMENT ON COLUMN cuadrillas_trabajo.puesto IS 'Puesto operacional del responsable: Supervisor de Cuadrilla, Oficial de Cuadrilla, Ayudante de Cuadrilla, Eléctrico de Cuadrilla';
COMMENT ON COLUMN cuadrillas_trabajo.tienda_cr IS 'CR de la tienda asignada';
COMMENT ON COLUMN cuadrillas_trabajo.tienda_nombre IS 'Nombre de la tienda asignada';

-- ============================================================================
-- TABLA: MIEMBROS DE CUADRILLA (puestos operacionales)
-- Puestos: Supervisor de Cuadrilla (1:1), Oficial de Cuadrilla (1:1),
-- Ayudante de Cuadrilla (1:1), Eléctrico de Cuadrilla (1:N)
-- ============================================================================
CREATE TABLE IF NOT EXISTS miembros_cuadrilla (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cuadrilla_id UUID NOT NULL REFERENCES cuadrillas(id) ON DELETE CASCADE,
    nombre VARCHAR(200) NOT NULL,
    puesto VARCHAR(50) NOT NULL,
    telefono VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    fecha_asignacion TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_miembros_cuadrilla_puesto'
    ) THEN
        ALTER TABLE miembros_cuadrilla
        ADD CONSTRAINT chk_miembros_cuadrilla_puesto
        CHECK (puesto IN (
            'Supervisor de Cuadrilla',
            'Oficial de Cuadrilla',
            'Ayudante de Cuadrilla',
            'Eléctrico de Cuadrilla'
        ));
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_miembro_unico_supervisor
    ON miembros_cuadrilla(cuadrilla_id) WHERE puesto = 'Supervisor de Cuadrilla' AND activo = true;
CREATE UNIQUE INDEX IF NOT EXISTS idx_miembro_unico_oficial
    ON miembros_cuadrilla(cuadrilla_id) WHERE puesto = 'Oficial de Cuadrilla' AND activo = true;
CREATE UNIQUE INDEX IF NOT EXISTS idx_miembro_unico_ayudante
    ON miembros_cuadrilla(cuadrilla_id) WHERE puesto = 'Ayudante de Cuadrilla' AND activo = true;
CREATE INDEX IF NOT EXISTS idx_miembros_cuadrilla_cuadrilla ON miembros_cuadrilla(cuadrilla_id);
CREATE INDEX IF NOT EXISTS idx_miembros_cuadrilla_puesto ON miembros_cuadrilla(puesto);
CREATE INDEX IF NOT EXISTS idx_miembros_cuadrilla_activo ON miembros_cuadrilla(activo);

ALTER TABLE miembros_cuadrilla ENABLE ROW LEVEL SECURITY;
CREATE POLICY miembros_cuadrilla_all ON miembros_cuadrilla FOR ALL USING (true);
CREATE POLICY miembros_cuadrilla_insert ON miembros_cuadrilla FOR INSERT WITH CHECK (true);

COMMENT ON TABLE miembros_cuadrilla IS 'Miembros operacionales de cada cuadrilla con su puesto';
COMMENT ON COLUMN miembros_cuadrilla.puesto IS 'Puesto operacional: Supervisor de Cuadrilla, Oficial de Cuadrilla, Ayudante de Cuadrilla, Eléctrico de Cuadrilla';

CREATE TABLE IF NOT EXISTS responsables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    puesto responsable_puesto NOT NULL,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    telefono VARCHAR(20),
    email VARCHAR(150),
    estado cuadrilla_estado DEFAULT 'activa',
    fecha_ingreso DATE DEFAULT CURRENT_DATE,
    fecha_baja DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS responsable_cuadrilla_historial (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    responsable_id UUID REFERENCES responsables(id) ON DELETE CASCADE,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE CASCADE,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    motivo_cambio VARCHAR(200),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tiendas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    responsable_id UUID REFERENCES responsables(id) ON DELETE SET NULL,
    numero_orden INTEGER NOT NULL,
    cr VARCHAR(20) NOT NULL,
    nombre_tienda VARCHAR(150) NOT NULL,
    energia VARCHAR(20) CHECK (energia IN ('APLICA', 'NO APLICA')),
    estado tienda_estado DEFAULT 'no_empezada',
    fecha_instalacion DATE,
    observaciones TEXT,
    factura_emitida_pagada BOOLEAN DEFAULT FALSE,
    fecha_factura DATE,
    folio_factura VARCHAR(50),
    monto_factura DECIMAL(12,2),
    ups_descripcion VARCHAR(100),
    ups_serie VARCHAR(50),
    ups_placa_activo VARCHAR(50),
    ups_observaciones TEXT,
    regulador_descripcion VARCHAR(100),
    regulador_serie VARCHAR(50),
    regulador_placa_activo VARCHAR(50),
    regulador_observaciones TEXT,
    retirados JSONB DEFAULT '{}',
    color_semaforo TEXT DEFAULT 'Rojo',
    -- Campos del cronograma Excel (Cronograma TiendasEnergía2026_DIELSA.xlsx)
    latitud NUMERIC(10, 7),
    longitud NUMERIC(10, 7),
    calle VARCHAR(200),
    numero_exterior VARCHAR(50),
    entre_callas VARCHAR(200),
    colonia VARCHAR(150),
    cp VARCHAR(10),
    scouting VARCHAR(200),
    fecha_cronograma DATE,
    comentarios_cronograma TEXT,
    historico_estado VARCHAR(50),
    my_maps_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(plaza_id, numero_orden)
);

-- ============================================================================
-- TABLAS DE EQUIipos y Facturación (Modelo usado por public/dashboard.html)
-- ============================================================================

CREATE TABLE IF NOT EXISTS equipos_instalados (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    tipo_equipo TEXT NOT NULL CHECK (tipo_equipo IN ('UPS', 'REGULADOR')),
    descripcion TEXT NOT NULL,
    numero_serie TEXT NOT NULL,
    placa_activo_fijo TEXT NOT NULL,
    observaciones TEXT,
    capturado_por UUID REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipos_retirados (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE,
    tipo_equipo TEXT NOT NULL CHECK (tipo_equipo IN ('UPS', 'REGULADOR')),
    descripcion TEXT NOT NULL,
    numero_serie TEXT NOT NULL,
    placa_activo_fijo TEXT NOT NULL,
    condicion TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS facturacion_sitios (
    id BIGSERIAL PRIMARY KEY,
    sitio_id UUID NOT NULL REFERENCES tiendas(id) ON DELETE CASCADE UNIQUE,
    estado_factura TEXT DEFAULT 'Pendiente' CHECK (estado_factura IN ('Pendiente', 'Emitida', 'Pagada')),
    monto_factura NUMERIC(12, 2) DEFAULT 0.00,
    numero_factura TEXT,
    fecha_emision DATE,
    fecha_pago DATE,
    notas_finanzas TEXT,
    updated_by UUID REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- USUARIOS Y PROFILES (Auth)
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supabase_auth_id UUID UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    nombre_completo VARCHAR(200) NOT NULL,
    role user_role NOT NULL DEFAULT 'operador',
    plaza_id UUID REFERENCES plazas(id) ON DELETE SET NULL,
    cuadrilla_id UUID REFERENCES cuadrillas(id) ON DELETE SET NULL,
    activo BOOLEAN DEFAULT TRUE,
    ultimo_acceso TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre_completo TEXT NOT NULL,
    email TEXT NOT NULL,
    rol TEXT NOT NULL CHECK (rol IN ('SUPERVISOR', 'COORDINADOR', 'FINANZAS', 'OPERADOR')) DEFAULT 'OPERADOR',
    plaza_id UUID REFERENCES public.plazas(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- TABLAS AUXILIARES
-- ============================================================================

CREATE TABLE IF NOT EXISTS catalogo_equipos (
    id BIGSERIAL PRIMARY KEY,
    tipo TEXT NOT NULL CHECK (tipo IN ('UPS', 'REGULADOR')),
    marca_modelo TEXT NOT NULL,
    capacidad TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sitios_tiendas (
    id BIGSERIAL PRIMARY KEY,
    tienda UUID REFERENCES tiendas(id) ON DELETE CASCADE,
    sitio_externo_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULO ECONOMICO
-- ============================================================================

CREATE TABLE IF NOT EXISTS presupuestos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    monto DECIMAL(12,2) NOT NULL DEFAULT 0,
    periodo VARCHAR(20) NOT NULL,
    fecha_inicio DATE,
    fecha_fin DATE,
    creado_por UUID REFERENCES auth.users(id),
    creado_en TIMESTAMPTZ DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS costes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plaza_id UUID REFERENCES plazas(id) ON DELETE CASCADE,
    concepto VARCHAR(200) NOT NULL,
    monto DECIMAL(12,2) NOT NULL DEFAULT 0,
    categoria VARCHAR(50) NOT NULL,
    fecha DATE NOT NULL,
    factura_ref VARCHAR(100),
    creado_por UUID REFERENCES auth.users(id),
    creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDICES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_tiendas_plaza ON tiendas(plaza_id);
CREATE INDEX IF NOT EXISTS idx_tiendas_cuadrilla ON tiendas(cuadrilla_id);
CREATE INDEX IF NOT EXISTS idx_tiendas_responsable ON tiendas(responsable_id);
CREATE INDEX IF NOT EXISTS idx_tiendas_estado ON tiendas(estado);
CREATE INDEX IF NOT EXISTS idx_tiendas_factura ON tiendas(factura_emitida_pagada);
CREATE INDEX IF NOT EXISTS idx_tiendas_historico_estado ON tiendas(historico_estado);
CREATE INDEX IF NOT EXISTS idx_tiendas_scouting ON tiendas(scouting);
CREATE INDEX IF NOT EXISTS idx_tiendas_cp ON tiendas(cp);
CREATE INDEX IF NOT EXISTS idx_cuadrillas_plaza ON cuadrillas(plaza_id);
CREATE INDEX IF NOT EXISTS idx_responsables_cuadrilla ON responsables(cuadrilla_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_plaza ON usuarios(plaza_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_role ON usuarios(role);
CREATE INDEX IF NOT EXISTS idx_equipos_instalados_sitio ON equipos_instalados(sitio_id);
CREATE INDEX IF NOT EXISTS idx_equipos_retirados_sitio ON equipos_retirados(sitio_id);
CREATE INDEX IF NOT EXISTS idx_facturacion_sitios_sitio ON facturacion_sitios(sitio_id);

-- ============================================================================
-- TRIGGERS updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_plazas_updated_at ON plazas;
CREATE TRIGGER update_plazas_updated_at BEFORE UPDATE ON plazas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_cuadrillas_updated_at ON cuadrillas;
CREATE TRIGGER update_cuadrillas_updated_at BEFORE UPDATE ON cuadrillas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_responsables_updated_at ON responsables;
CREATE TRIGGER update_responsables_updated_at BEFORE UPDATE ON responsables FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_tiendas_updated_at ON tiendas;
CREATE TRIGGER update_tiendas_updated_at BEFORE UPDATE ON tiendas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_usuarios_updated_at ON usuarios;
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Facturación inicial automática al crear una tienda
CREATE OR REPLACE FUNCTION crear_facturacion_inicial()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO facturacion_sitios (sitio_id, estado_factura, monto_factura)
    VALUES (NEW.id, 'Pendiente', 0)
    ON CONFLICT (sitio_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_facturacion_inicial ON tiendas;
CREATE TRIGGER trg_facturacion_inicial AFTER INSERT ON tiendas
FOR EACH ROW EXECUTE FUNCTION crear_facturacion_inicial();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE plazas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cuadrillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsables ENABLE ROW LEVEL SECURITY;
ALTER TABLE responsable_cuadrilla_historial ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_instalados ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipos_retirados ENABLE ROW LEVEL SECURITY;
ALTER TABLE facturacion_sitios ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE costes ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Supervisor: acceso total a plazas, cuadrillas, responsables, tiendas
CREATE POLICY "supervisor_all_plazas" ON plazas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_cuadrillas" ON cuadrillas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_responsables" ON responsables FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_historial" ON responsable_cuadrilla_historial FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_tiendas" ON tiendas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_equipos_instalados" ON equipos_instalados FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_equipos_retirados" ON equipos_retirados FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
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
CREATE POLICY "supervisor_all_costes" ON costes FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);
CREATE POLICY "supervisor_all_presupuestos" ON presupuestos FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'supervisor')
);

-- Usuarios: solo su propio registro
CREATE POLICY "usuarios_own_read" ON usuarios FOR SELECT USING (supabase_auth_id = auth.uid());
CREATE POLICY "usuarios_own_insert" ON usuarios FOR INSERT WITH CHECK (supabase_auth_id = auth.uid());
CREATE POLICY "usuarios_own_update" ON usuarios FOR UPDATE USING (supabase_auth_id = auth.uid())
    WITH CHECK (supabase_auth_id = auth.uid());

-- Operador: solo su plaza
CREATE POLICY "operador_own_plazas" ON plazas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND plaza_id = plazas.id)
);
CREATE POLICY "operador_own_cuadrillas" ON cuadrillas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND cuadrilla_id = cuadrillas.id)
);
CREATE POLICY "operador_own_responsables" ON responsables FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND cuadrilla_id = responsables.cuadrilla_id)
);
CREATE POLICY "operador_own_tiendas" ON tiendas FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'operador' AND plaza_id = tiendas.plaza_id)
);
CREATE POLICY "operador_own_equipos_instalados" ON equipos_instalados FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios u WHERE u.supabase_auth_id = auth.uid() AND u.role = 'operador' AND u.plaza_id = (SELECT plaza_id FROM tiendas WHERE id = equipos_instalados.sitio_id))
);
CREATE POLICY "operador_own_equipos_retirados" ON equipos_retirados FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios u WHERE u.supabase_auth_id = auth.uid() AND u.role = 'operador' AND u.plaza_id = (SELECT plaza_id FROM tiendas WHERE id = equipos_retirados.sitio_id))
);

-- Finanzas: plazas asignadas + facturación
CREATE POLICY "finanzas_assigned_plazas" ON plazas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = plazas.id)
);
CREATE POLICY "finanzas_assigned_tiendas" ON tiendas FOR SELECT USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
);
CREATE POLICY "finanzas_update_factura" ON tiendas FOR UPDATE USING (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
)
WITH CHECK (
    EXISTS (SELECT 1 FROM usuarios WHERE supabase_auth_id = auth.uid() AND role = 'finanzas' AND plaza_id = tiendas.plaza_id)
);
CREATE POLICY "finanzas_all_facturacion_sitios" ON facturacion_sitios FOR ALL USING (
    EXISTS (SELECT 1 FROM usuarios u WHERE u.supabase_auth_id = auth.uid() AND u.role = 'finanzas' AND u.plaza_id = (SELECT plaza_id FROM tiendas WHERE id = facturacion_sitios.sitio_id))
);

-- ============================================================================
-- FUNCIONES Y TRIGGERS DE SEMÁFORO
-- ============================================================================
CREATE OR REPLACE FUNCTION calcular_estado_tienda(t tienda_row)
RETURNS tienda_estado AS $$
BEGIN
    IF t.factura_emitida_pagada THEN
        RETURN 'terminada';
    ELSIF t.fecha_instalacion IS NOT NULL 
        AND t.ups_descripcion IS NOT NULL 
        AND t.ups_serie IS NOT NULL 
        AND t.regulador_descripcion IS NOT NULL 
        AND t.regulador_serie IS NOT NULL THEN
        RETURN 'terminada';
    ELSIF t.fecha_instalacion IS NOT NULL THEN
        RETURN 'en_proceso';
    ELSIF t.observaciones ILIKE '%incidencia%' OR t.observaciones ILIKE '%dañado%' OR t.observaciones ILIKE '%no coincide%' THEN
        RETURN 'incidencia';
    ELSE
        RETURN 'no_empezada';
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION trigger_calcular_estado_tienda()
RETURNS TRIGGER AS $$
BEGIN
    NEW.estado := calcular_estado_tienda(NEW);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_tienda_estado ON tiendas;
CREATE TRIGGER trigger_tienda_estado
BEFORE INSERT OR UPDATE ON tiendas
FOR EACH ROW EXECUTE FUNCTION trigger_calcular_estado_tienda();

-- Función calcular_color_semaforo (texto: Rojo/Naranja/Amarillo/Verde)
CREATE OR REPLACE FUNCTION calcular_color_semaforo(sitio_id_param UUID)
RETURNS TEXT AS $$
DECLARE
    v_fecha_instalacion DATE;
    v_estatus TEXT;
    v_observaciones TEXT;
    v_ups_serie VARCHAR(50);
    v_regulador_serie VARCHAR(50);
    v_factura_pagada BOOLEAN;
BEGIN
    SELECT fecha_instalacion, estado, observaciones, ups_serie, regulador_serie, factura_emitida_pagada
    INTO v_fecha_instalacion, v_estatus, v_observaciones, v_ups_serie, v_regulador_serie, v_factura_pagada
    FROM tiendas WHERE id = sitio_id_param;

    IF v_factura_pagada THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL AND v_ups_serie IS NOT NULL AND v_regulador_serie IS NOT NULL THEN
        RETURN 'Verde';
    ELSIF v_fecha_instalacion IS NOT NULL THEN
        RETURN 'Naranja';
    ELSIF v_estatus = 'INCIDENCIA / GARANTÍA' OR v_observaciones ILIKE '%dañado%' 
          OR v_observaciones ILIKE '%sin placa%' OR v_observaciones ILIKE '%falta de placa%' THEN
        RETURN 'Amarillo';
    ELSE
        RETURN 'Rojo';
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calcular_semaforo_sitio()
RETURNS TRIGGER AS $$
BEGIN
    NEW.color_semaforo := calcular_color_semaforo(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_semaforo_tienda ON tiendas;
CREATE TRIGGER trigger_semaforo_tienda
    BEFORE INSERT OR UPDATE ON tiendas
    FOR EACH ROW EXECUTE FUNCTION calcular_semaforo_sitio();

CREATE OR REPLACE FUNCTION actualizar_semaforo_por_equipos()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE tiendas
    SET color_semaforo = calcular_color_semaforo(COALESCE(NEW.sitio_id, OLD.sitio_id))
    WHERE id = COALESCE(NEW.sitio_id, OLD.sitio_id);
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_semaforo_equipos_instalados ON equipos_instalados;
CREATE TRIGGER trigger_semaforo_equipos_instalados
    AFTER INSERT OR UPDATE OR DELETE ON equipos_instalados
    FOR EACH ROW EXECUTE FUNCTION actualizar_semaforo_por_equipos();

DROP TRIGGER IF EXISTS trigger_semaforo_equipos_retirados ON equipos_retirados;
CREATE TRIGGER trigger_semaforo_equipos_retirados
    AFTER INSERT OR UPDATE OR DELETE ON equipos_retirados
    FOR EACH ROW EXECUTE FUNCTION actualizar_semaforo_por_equipos();

-- ============================================================================
-- VISTAS PARA KPIs
-- ============================================================================

CREATE OR REPLACE VIEW v_kpis_plaza AS
SELECT
    p.id as plaza_id,
    p.nombre as plaza_nombre,
    p.region,
    p.estado as plaza_estado,
    COUNT(t.id) as total_tiendas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'en_proceso') as tiendas_en_proceso,
    COUNT(t.id) FILTER (WHERE t.estado = 'incidencia') as tiendas_incidencia,
    COUNT(t.id) FILTER (WHERE t.estado = 'no_empezada') as tiendas_no_empezadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as pct_avance,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as pct_facturacion
FROM plazas p
LEFT JOIN tiendas t ON t.plaza_id = p.id
GROUP BY p.id, p.nombre, p.region, p.estado;

CREATE OR REPLACE VIEW v_kpis_cuadrilla AS
SELECT
    c.id as cuadrilla_id,
    c.nombre as cuadrilla_nombre,
    c.plaza_id,
    p.nombre as plaza_nombre,
    c.estado as cuadrilla_estado,
    c.capacidad_maxima,
    COUNT(t.id) as tiendas_asignadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'en_proceso') as tiendas_en_proceso,
    COUNT(t.id) FILTER (WHERE t.estado = 'incidencia') as tiendas_incidencia,
    COUNT(t.id) FILTER (WHERE t.estado = 'no_empezada') as tiendas_no_empezadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as eficiencia_terminadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as eficiencia_facturadas
FROM cuadrillas c
JOIN plazas p ON p.id = c.plaza_id
LEFT JOIN tiendas t ON t.cuadrilla_id = c.id
GROUP BY c.id, c.nombre, c.plaza_id, p.nombre, c.estado, c.capacidad_maxima;

CREATE OR REPLACE VIEW v_kpis_responsable AS
SELECT
    r.id as responsable_id,
    r.nombre || ' ' || r.apellido as responsable_nombre,
    r.puesto,
    r.cuadrilla_id,
    c.nombre as cuadrilla_nombre,
    c.plaza_id,
    p.nombre as plaza_nombre,
    COUNT(t.id) as tiendas_asignadas,
    COUNT(t.id) FILTER (WHERE t.estado = 'terminada') as tiendas_terminadas,
    COUNT(t.id) FILTER (WHERE t.factura_emitida_pagada = TRUE) as tiendas_facturadas,
    ROUND(
        COUNT(t.id) FILTER (WHERE t.estado = 'terminada') * 100.0 / NULLIF(COUNT(t.id), 0), 2
    ) as productividad
FROM responsables r
LEFT JOIN cuadrillas c ON c.id = r.cuadrilla_id
LEFT JOIN plazas p ON p.id = c.plaza_id
LEFT JOIN tiendas t ON t.responsable_id = r.id
WHERE r.estado = 'activa'
GROUP BY r.id, r.nombre, r.apellido, r.puesto, r.cuadrilla_id, c.nombre, c.plaza_id, p.nombre;

CREATE OR REPLACE VIEW v_kpis_economico AS
SELECT
    p.id as plaza_id,
    p.nombre as plaza_nombre,
    COALESCE(SUM(pres.monto), 0) as presupuesto_total,
    COALESCE(SUM(cos.monto), 0) as gasto_total,
    COALESCE(SUM(pres.monto), 0) - COALESCE(SUM(cos.monto), 0) as variacion,
    CASE
        WHEN COALESCE(SUM(pres.monto), 0) > 0
        THEN ROUND((COALESCE(SUM(pres.monto), 0) - COALESCE(SUM(cos.monto), 0)) * 100.0 / COALESCE(SUM(pres.monto), 0), 2)
        ELSE 0
    END as margen_porcentaje
FROM plazas p
LEFT JOIN presupuestos pres ON pres.plaza_id = p.id
LEFT JOIN costes cos ON cos.plaza_id = p.id
GROUP BY p.id, p.nombre;

-- ============================================================================
-- VISTA DASHBOARD (usada por public/dashboard.html)
-- ============================================================================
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

-- ============================================================================
-- DATOS SEMILLA - CATÁLOGOS GEOGRÁFICOS Y PLAZA POZA RICA
-- ============================================================================
INSERT INTO estados (nombre)
VALUES ('Veracruz')
ON CONFLICT DO NOTHING;

INSERT INTO localidades (estado_id, nombre)
SELECT e.id, v.nombre
FROM estados e
CROSS JOIN (VALUES ('Coatzacoalcos'), ('Poza Rica')) AS v(nombre)
WHERE LOWER(e.nombre) = 'veracruz'
ON CONFLICT DO NOTHING;

INSERT INTO plazas (nombre, region, estado, fecha_inicio) VALUES
('Poza Rica', 'Veracruz', 'en_progreso', '2026-01-15')
ON CONFLICT (nombre) DO NOTHING;

UPDATE plazas p
SET localidad_id = l.id
FROM localidades l
JOIN estados e ON e.id = l.estado_id
WHERE p.localidad_id IS NULL
  AND LOWER(TRIM(p.region)) = LOWER(e.nombre)
  AND LOWER(TRIM(p.nombre)) = LOWER(l.nombre);

DO $$
DECLARE
    v_plaza_id UUID;
BEGIN
    SELECT id INTO v_plaza_id FROM plazas WHERE nombre = 'Poza Rica' LIMIT 1;
    IF v_plaza_id IS NOT NULL THEN
        INSERT INTO cuadrillas (nombre, plaza_id, capacidad_maxima) VALUES
        ('Cuadrilla Marín', v_plaza_id, 25),
        ('Cuadrilla Javier', v_plaza_id, 25),
        ('Cuadrilla Carlos', v_plaza_id, 25),
        ('Cuadrilla Raúl', v_plaza_id, 25),
        ('Cuadrilla Paco', v_plaza_id, 25),
        ('Sin Asignar', v_plaza_id, 50)
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- ============================================================================
-- COMENTARIOS
-- ============================================================================
COMMENT ON TABLE plazas IS 'Catálogo de plazas (multi-plaza futuro)';
COMMENT ON TABLE cuadrillas IS 'Cuadrillas de trabajo por plaza';
COMMENT ON TABLE responsables IS 'Personal asignado a cuadrillas con puesto y estado';
COMMENT ON TABLE responsable_cuadrilla_historial IS 'Historial de movimientos entre cuadrillas';
COMMENT ON TABLE tiendas IS 'Tiendas/CR con estado, equipos, facturación y responsable. Incluye campos del cronograma Excel (Cronograma TiendasEnergía2026_DIELSA.xlsx): latitud, longitud, calle, numero_exterior, entre_callas, colonia, cp, scouting, fecha_cronograma, comentarios_cronograma, historico_estado, my_maps_url.';
COMMENT ON TABLE usuarios IS 'Usuarios del sistema con roles y asignación plaza/cuadrilla';
COMMENT ON TABLE profiles IS 'Perfiles de auth.users para gestión de usuarios (frontend public/)';
COMMENT ON TABLE equipos_instalados IS 'Equipos instalados por sitio (1:N con tiendas)';
COMMENT ON TABLE equipos_retirados IS 'Equipos retirados por sitio (1:N con tiendas)';
COMMENT ON TABLE facturacion_sitios IS 'Facturación 1:1 con tiendas/sitios';
COMMENT ON VIEW v_kpis_plaza IS 'KPIs agregados por plaza para dashboard supervisor';
COMMENT ON VIEW v_kpis_cuadrilla IS 'KPIs de eficiencia por cuadrilla';
COMMENT ON VIEW v_kpis_responsable IS 'Productividad individual por responsable';
COMMENT ON VIEW v_kpis_economico IS 'KPIs económicos por plaza (presupuesto vs gasto)';
COMMENT ON VIEW v_dashboard_renting IS 'Vista de dashboard con una fila por tienda (usada por public/dashboard.html)';
