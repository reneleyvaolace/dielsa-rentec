-- Agregar cuadrilla_id a equipos_instalados y equipos_retirados
-- para preservar el snapshot histórico de la cuadrilla que realizó la captura

ALTER TABLE public.equipos_instalados 
ADD COLUMN IF NOT EXISTS cuadrilla_id UUID REFERENCES public.cuadrillas(id) ON DELETE SET NULL;

ALTER TABLE public.equipos_retirados 
ADD COLUMN IF NOT EXISTS cuadrilla_id UUID REFERENCES public.cuadrillas(id) ON DELETE SET NULL;

-- Índices para mejorar rendimiento de consultas por cuadrilla
CREATE INDEX IF NOT EXISTS idx_equipos_instalados_cuadrilla 
ON public.equipos_instalados(cuadrilla_id);

CREATE INDEX IF NOT EXISTS idx_equipos_retirados_cuadrilla 
ON public.equipos_retirados(cuadrilla_id);

-- Comentarios
COMMENT ON COLUMN public.equipos_instalados.cuadrilla_id IS 'Snapshot de la cuadrilla que realizó la instalación (para histórico)';
COMMENT ON COLUMN public.equipos_retirados.cuadrilla_id IS 'Snapshot de la cuadrilla que realizó el retiro (para histórico)';
