'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Cuadrilla, Responsable, ResponsablePuesto, CuadrillaEstado } from '@/types/database'

interface CuadrillaFormProps {
  cuadrilla?: Cuadrilla
  plazas: { id: string; nombre: string }[]
  onSave: (data: Partial<Cuadrilla>) => void
  onCancel: () => void
  loading?: boolean
}

export function CuadrillaForm({ cuadrilla, plazas, onSave, onCancel, loading }: CuadrillaFormProps) {
  const [formData, setFormData] = useState<Partial<Cuadrilla>>({
    nombre: cuadrilla?.nombre || '',
    plaza_id: cuadrilla?.plaza_id || '',
    estado: cuadrilla?.estado || 'activa',
    capacidad_maxima: cuadrilla?.capacidad_maxima ?? 20,
  })

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{cuadrilla ? 'Editar Cuadrilla' : 'Nueva Cuadrilla'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nombre"
            value={formData.nombre || ''}
            onChange={e => handleChange('nombre', e.target.value)}
            required
          />
          <Select
            label="Plaza"
            value={formData.plaza_id || ''}
            onChange={e => handleChange('plaza_id', e.target.value)}
            options={plazas.map(p => ({ value: p.id, label: p.nombre }))}
            placeholder="Seleccionar plaza"
            required
          />
          <Select
            label="Estado"
            value={formData.estado || 'activa'}
            onChange={e => handleChange('estado', e.target.value)}
            options={[
              { value: 'activa', label: 'Activa' },
              { value: 'pausada', label: 'Pausada' },
              { value: 'inactiva', label: 'Inactiva' },
            ]}
          />
          <Input
            label="Capacidad Máxima (tiendas)"
            type="number"
            value={formData.capacidad_maxima !== undefined ? formData.capacidad_maxima.toString() : ''}
            onChange={e => handleChange('capacidad_maxima', parseInt(e.target.value) || 0)}
            min="1"
          />
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading}>
              {cuadrilla ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

interface ResponsableFormProps {
  responsable?: Responsable
  cuadrillas: Cuadrilla[]
  onSave: (data: Partial<Responsable>) => void
  onCancel: () => void
  loading?: boolean
}

export function ResponsableForm({ responsable, cuadrillas, onSave, onCancel, loading }: ResponsableFormProps) {
  const [formData, setFormData] = useState<Partial<Responsable>>({
    nombre: responsable?.nombre || '',
    apellido: responsable?.apellido || '',
    puesto: responsable?.puesto || 'tecnico',
    cuadrilla_id: responsable?.cuadrilla_id || '',
    telefono: responsable?.telefono || '',
    email: responsable?.email || '',
    estado: responsable?.estado || 'activa',
    fecha_ingreso: responsable?.fecha_ingreso || new Date().toISOString().split('T')[0],
  })

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{responsable ? 'Editar Responsable' : 'Nuevo Responsable'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre"
              value={formData.nombre || ''}
              onChange={e => handleChange('nombre', e.target.value)}
              required
            />
            <Input
              label="Apellido"
              value={formData.apellido || ''}
              onChange={e => handleChange('apellido', e.target.value)}
              required
            />
          </div>
          <Select
            label="Puesto"
            value={formData.puesto || 'tecnico'}
            onChange={e => handleChange('puesto', e.target.value)}
            options={[
              { value: 'jefe', label: 'Jefe de Cuadrilla' },
              { value: 'tecnico', label: 'Técnico' },
              { value: 'ayudante', label: 'Ayudante' },
            ]}
          />
          <Select
            label="Cuadrilla"
            value={formData.cuadrilla_id || ''}
            onChange={e => handleChange('cuadrilla_id', e.target.value)}
            options={cuadrillas.map(c => ({ value: c.id, label: c.nombre }))}
            placeholder="Seleccionar cuadrilla"
          />
          <Input
            label="Teléfono"
            type="tel"
            value={formData.telefono || ''}
            onChange={e => handleChange('telefono', e.target.value)}
            placeholder="55-0000-0000"
          />
          <Input
            label="Email"
            type="email"
            value={formData.email || ''}
            onChange={e => handleChange('email', e.target.value)}
          />
          <Select
            label="Estado"
            value={formData.estado || 'activa'}
            onChange={e => handleChange('estado', e.target.value)}
            options={[
              { value: 'activa', label: 'Activo' },
              { value: 'pausada', label: 'Pausado (Baja Temporal)' },
              { value: 'inactiva', label: 'Inactivo (Baja)' },
            ]}
          />
          <Input
            label="Fecha Ingreso"
            type="date"
            value={formData.fecha_ingreso || ''}
            onChange={e => handleChange('fecha_ingreso', e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading}>
              {responsable ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}