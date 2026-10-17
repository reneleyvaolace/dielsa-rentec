'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { calcularEstadoTienda, EstadoColor, ESTADO_LABELS, ESTADO_COLORS } from '@/lib/colors'
import { EstadoBadge } from '@/components/dashboard/EstadoBadge'
import { Tienda, Cuadrilla, Responsable, TiendaEstado } from '@/types/database'

// Mapeo entre EstadoColor (cálculo visual) y TiendaEstado (base de datos)
function estadoColorToTiendaEstado(color: EstadoColor): TiendaEstado {
  switch (color) {
    case 'rojo': return 'no_empezada'
    case 'naranja': return 'en_proceso'
    case 'amarillo': return 'incidencia'
    case 'verde': return 'terminada'
  }
}

interface TiendaFormProps {
  tienda: Tienda
  cuadrillas: Cuadrilla[]
  responsables: Responsable[]
  onSave: (data: Partial<Tienda>) => void
  onCancel: () => void
  loading?: boolean
}

export function TiendaForm({ tienda, cuadrillas, responsables, onSave, onCancel, loading }: TiendaFormProps) {
  const [formData, setFormData] = useState<Partial<Tienda>>({
    fecha_instalacion: tienda.fecha_instalacion || '',
    estado: estadoColorToTiendaEstado(calcularEstadoTienda(tienda)),
    observaciones: tienda.observaciones || '',
    cuadrilla_id: tienda.cuadrilla_id || '',
    responsable_id: tienda.responsable_id || '',
    ups_descripcion: tienda.ups_descripcion || '',
    ups_serie: tienda.ups_serie || '',
    ups_placa_activo: tienda.ups_placa_activo || '',
    ups_observaciones: tienda.ups_observaciones || '',
    regulador_descripcion: tienda.regulador_descripcion || '',
    regulador_serie: tienda.regulador_serie || '',
    regulador_placa_activo: tienda.regulador_placa_activo || '',
    regulador_observaciones: tienda.regulador_observaciones || '',
    factura_emitida_pagada: tienda.factura_emitida_pagada,
    fecha_factura: tienda.fecha_factura || '',
    folio_factura: tienda.folio_factura || '',
    monto_factura: tienda.monto_factura ?? 0,
  })

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  const estadoActual = calcularEstadoTienda({ ...tienda, ...formData } as Tienda)

  return (
    <Card className="w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Editar Tienda: {tienda.nombre_tienda} (CR: {tienda.cr})</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Estado actual (calculado) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Estado Calculado</label>
            <EstadoBadge estado={estadoActual} size="md" />
            <p className="text-xs text-gray-500 mt-1">Se calcula automáticamente según reglas de negocio</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Fecha Instalación"
              type="date"
              value={formData.fecha_instalacion || ''}
              onChange={e => handleChange('fecha_instalacion', e.target.value)}
            />
            <Select
              label="Cuadrilla"
              value={formData.cuadrilla_id || ''}
              onChange={e => handleChange('cuadrilla_id', e.target.value)}
              options={cuadrillas.map(c => ({ value: c.id, label: c.nombre }))}
              placeholder="Seleccionar cuadrilla"
            />
            <Select
              label="Responsable"
              value={formData.responsable_id || ''}
              onChange={e => handleChange('responsable_id', e.target.value)}
              options={responsables.map(r => ({ value: r.id, label: `${r.nombre} ${r.apellido}` }))}
              placeholder="Seleccionar responsable"
            />
            <Input
              label="Folio Factura"
              value={formData.folio_factura || ''}
              onChange={e => handleChange('folio_factura', e.target.value)}
            />
            <Input
              label="Fecha Factura"
              type="date"
              value={formData.fecha_factura || ''}
              onChange={e => handleChange('fecha_factura', e.target.value)}
            />
            <Input
              label="Monto Factura (MXN)"
              type="number"
              step="0.01"
              value={formData.monto_factura ?? ''}
              onChange={e => handleChange('monto_factura', parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Factura Emitida y Pagada</label>
              <label className="inline-flex items-center">
                <input
                  type="checkbox"
                  checked={formData.factura_emitida_pagada || false}
                  onChange={e => handleChange('factura_emitida_pagada', e.target.checked)}
                  className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="ml-2 text-sm text-gray-700">Sí, factura emitida y pagada</span>
              </label>
            </div>
          </div>

          <div className="border-t pt-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Equipos Instalados - UPS</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Descripción"
                value={formData.ups_descripcion || ''}
                onChange={e => handleChange('ups_descripcion', e.target.value)}
              />
              <Input
                label="Serie"
                value={formData.ups_serie || ''}
                onChange={e => handleChange('ups_serie', e.target.value)}
              />
              <Input
                label="Placa Activo Fijo"
                value={formData.ups_placa_activo || ''}
                onChange={e => handleChange('ups_placa_activo', e.target.value)}
              />
              <Textarea
                label="Observaciones"
                value={formData.ups_observaciones || ''}
                onChange={e => handleChange('ups_observaciones', e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <div className="border-t pt-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Equipos Instalados - Regulador</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Descripción"
                value={formData.regulador_descripcion || ''}
                onChange={e => handleChange('regulador_descripcion', e.target.value)}
              />
              <Input
                label="Serie"
                value={formData.regulador_serie || ''}
                onChange={e => handleChange('regulador_serie', e.target.value)}
              />
              <Input
                label="Placa Activo Fijo"
                value={formData.regulador_placa_activo || ''}
                onChange={e => handleChange('regulador_placa_activo', e.target.value)}
              />
              <Textarea
                label="Observaciones"
                value={formData.regulador_observaciones || ''}
                onChange={e => handleChange('regulador_observaciones', e.target.value)}
                rows={2}
              />
            </div>
          </div>

          <Textarea
            label="Observaciones Generales"
            value={formData.observaciones || ''}
            onChange={e => handleChange('observaciones', e.target.value)}
            rows={3}
          />

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading}>
              Guardar Cambios
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}