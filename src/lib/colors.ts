// ============================================================================
// LÓGICA DE COLORES / ESTADOS
// ============================================================================

export type EstadoColor = 'rojo' | 'naranja' | 'amarillo' | 'verde'

export const ESTADO_LABELS: Record<EstadoColor, string> = {
  rojo: 'No Empezada',
  naranja: 'En Proceso',
  amarillo: 'Incidencia',
  verde: 'Terminada',
}

export const ESTADO_COLORS: Record<EstadoColor, string> = {
  rojo: 'bg-estado-rojo text-white',
  naranja: 'bg-estado-naranja text-white',
  amarillo: 'bg-estado-amarillo text-black',
  verde: 'bg-estado-verde text-white',
}

export const ESTADO_BG: Record<EstadoColor, string> = {
  rojo: '#ef4444',
  naranja: '#f97316',
  amarillo: '#eab308',
  verde: '#22c55e',
}

/**
 * Calcula el estado visual de una tienda basado en sus datos
 * Reglas de negocio:
 * - 🟢 Verde (Terminada): factura_emitida_pagada = true O (fecha_instalacion + equipos completos)
 * - 🟠 Naranja (En Proceso): fecha_instalacion existe PERO faltan equipos/series
 * - 🟡 Amarillo (Incidencia): observaciones contienen palabras clave de incidencia
 * - 🔴 Rojo (No Empezada): sin fecha_instalacion
 */
export function calcularEstadoTienda(tienda: {
  factura_emitida_pagada: boolean
  fecha_instalacion: string | null
  ups_descripcion: string | null
  ups_serie: string | null
  regulador_descripcion: string | null
  regulador_serie: string | null
  observaciones: string | null
}): EstadoColor {
  // 1. Facturada = Terminada (Verde)
  if (tienda.factura_emitida_pagada) return 'verde'

  // 2. Tiene fecha instalación + equipos completos = Terminada (Verde)
  const equiposCompletos = tienda.fecha_instalacion &&
    tienda.ups_descripcion &&
    tienda.ups_serie &&
    tienda.regulador_descripcion &&
    tienda.regulador_serie

  if (equiposCompletos) return 'verde'

  // 3. Tiene fecha instalación pero faltan equipos = En Proceso (Naranja)
  if (tienda.fecha_instalacion) return 'naranja'

  // 4. Observaciones con incidencia = Amarillo
  const obs = tienda.observaciones?.toLowerCase() || ''
  if (obs.includes('incidencia') || 
      obs.includes('dañado') || 
      obs.includes('no coincide') ||
      obs.includes('faltante') ||
      obs.includes('no funciona')) {
    return 'amarillo'
  }

  // 5. Por defecto = No Empezada (Rojo)
  return 'rojo'
}

/**
 * Calcula el estado de una plaza
 */
export function calcularEstadoPlaza(
  total: number,
  terminadas: number,
  facturadas: number
): PlazaEstado {
  if (total === 0) return 'pendiente'
  if (facturadas === total) return 'facturada'
  if (terminadas === total) return 'terminada'
  return 'en_progreso'
}

export type PlazaEstado = 'pendiente' | 'en_progreso' | 'terminada' | 'facturada'

export const PLAZA_ESTADO_LABELS: Record<PlazaEstado, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En Progreso',
  terminada: 'Terminada',
  facturada: 'Facturada',
}

export const PLAZA_ESTADO_COLORS: Record<PlazaEstado, string> = {
  pendiente: 'bg-gray-100 text-gray-700',
  en_progreso: 'bg-blue-100 text-blue-700',
  terminada: 'bg-green-100 text-green-700',
  facturada: 'bg-purple-100 text-purple-700',
}