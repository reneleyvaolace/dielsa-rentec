'use client'

import { Card, CardContent } from '@/components/ui/Card'
import { calcularEstadoTienda, EstadoColor, ESTADO_LABELS, ESTADO_COLORS } from '@/lib/colors'
import { Tienda } from '@/types/database'

interface EstadoBadgeProps {
  estado: EstadoColor
  size?: 'sm' | 'md'
}

export function EstadoBadge({ estado, size = 'md' }: EstadoBadgeProps) {
  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  }
  
  return (
    <span className={`inline-flex items-center font-medium rounded-full ${ESTADO_COLORS[estado]} ${sizes[size]}`}>
      {ESTADO_LABELS[estado]}
    </span>
  )
}

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: 'up' | 'down' | 'stable'
  icon?: React.ReactNode
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red'
}

export function KpiCard({ title, value, subtitle, trend, icon, color = 'blue' }: KpiCardProps) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    red: 'bg-red-50 text-red-700 border-red-200',
  }

  const trendIcons = {
    up: '↗',
    down: '↘',
    stable: '→',
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
            {subtitle && (
              <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                {trend && <span className={`font-medium ${trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'}`}>{trendIcons[trend || 'stable']}</span>}
                {subtitle}
              </p>
            )}
          </div>
          {icon && (
            <div className={`p-3 rounded-xl ${colors[color]}`}>
              {icon}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

interface TiendaRowProps {
  tienda: Tienda
  onClick?: () => void
  showResponsable?: boolean
}

export function TiendaRow({ tienda, onClick, showResponsable = true }: TiendaRowProps) {
  const estado = calcularEstadoTienda(tienda)
  
  return (
    <tr className={`hover:bg-gray-50 ${onClick ? 'cursor-pointer' : ''}`} onClick={onClick}>
      <td className="px-4 py-3 text-sm text-gray-900">{tienda.numero_orden}</td>
      <td className="px-4 py-3 text-sm text-gray-900">{tienda.cr}</td>
      <td className="px-4 py-3 text-sm text-gray-900">{tienda.nombre_tienda}</td>
      <td className="px-4 py-3 text-sm text-gray-500">{tienda.energia}</td>
      <td className="px-4 py-3">
        <EstadoBadge estado={estado} size="sm" />
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{tienda.fecha_instalacion || '-'}</td>
      {showResponsable && (
        <td className="px-4 py-3 text-sm text-gray-500">
          {tienda.responsable_id ? 'Asignado' : 'Sin asignar'}
        </td>
      )}
      <td className="px-4 py-3 text-sm">
        {tienda.factura_emitida_pagada ? (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            Facturada
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            Pendiente
          </span>
        )}
      </td>
    </tr>
  )
}

interface DataTableProps<T> {
  columns: { key: keyof T | 'actions'; header: string; render?: (item: T) => React.ReactNode }[]
  data: T[]
  keyExtractor: (item: T) => string
  onRowClick?: (item: T) => void
  emptyMessage?: string
}

export function DataTable<T>({ columns, data, keyExtractor, onRowClick, emptyMessage = 'No hay datos' }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            {columns.map(col => (
              <th key={String(col.key)} className="px-4 py-3">{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.map(item => (
            <tr
              key={keyExtractor(item)}
              className={onRowClick ? 'hover:bg-gray-50 cursor-pointer' : ''}
              onClick={() => onRowClick?.(item)}
            >
              {columns.map(col => (
                <td key={String(col.key)} className="px-4 py-3 text-sm text-gray-900">
                  {col.render ? col.render(item) : String(item[col.key as keyof T] || '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}