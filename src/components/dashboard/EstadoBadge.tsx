'use client'

import { EstadoColor, PlazaEstado, ESTADO_LABELS, ESTADO_COLORS, PLAZA_ESTADO_LABELS, PLAZA_ESTADO_COLORS } from '@/lib/colors'

/** Badge visual para mostrar el estado de una tienda/plaza */
export function EstadoBadge({
  estado,
  size = 'md',
}: {
  estado: EstadoColor | PlazaEstado
  size?: 'sm' | 'md' | 'lg'
}) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-1.5 text-base',
  }

  const isPlazaEstado = ['pendiente', 'en_progreso', 'terminada', 'facturada'].includes(estado as string)
  const labels = isPlazaEstado ? PLAZA_ESTADO_LABELS : ESTADO_LABELS
  const colors = isPlazaEstado ? PLAZA_ESTADO_COLORS : ESTADO_COLORS

  return (
    <span className={`${sizeClasses[size]} font-medium rounded-full ${colors[estado as keyof typeof colors]}`}>
      {labels[estado as keyof typeof labels]}
    </span>
  )
}