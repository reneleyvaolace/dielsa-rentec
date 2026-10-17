'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { createClient } from '@/lib/supabase/client'
import { Tienda, EquipoRetirado } from '@/types/database'

type TipoEquipo = 'UPS' | 'REGULADOR'

interface EquipoInstaladoForm {
  tipo_equipo: TipoEquipo
  descripcion: string
  numero_serie: string
  placa_activo_fijo: string
  observaciones: string
}

interface EquipoRetiradoForm {
  tipo_equipo: TipoEquipo
  descripcion: string
  numero_serie: string
  placa_activo_fijo: string
  condicion: string
  observaciones: string
}

interface EquiposFormProps {
  tienda: Tienda
  onSave: () => void
  onCancel: () => void
  loading?: boolean
}

export function EquiposForm({ tienda, onSave, onCancel, loading }: EquiposFormProps) {
  const [equiposInstalados, setEquiposInstalados] = useState<EquipoInstaladoForm[]>([])
  const [equiposRetirados, setEquiposRetirados] = useState<EquipoRetiradoForm[]>([])
  const [submitting, setSubmitting] = useState(false)

  const tiposEquipo: { value: TipoEquipo; label: string }[] = [
    { value: 'UPS', label: 'UPS' },
    { value: 'REGULADOR', label: 'Regulador' },
  ]

  const condicionesRetirado: { value: string; label: string }[] = [
    { value: 'NO FUNCIONA', label: 'No funciona' },
    { value: 'FUNCIONA', label: 'Funciona' },
    { value: 'DAÑADO', label: 'Dañado' },
    { value: 'OBSOLETO', label: 'Obsoleto' },
    { value: 'RETIRADO', label: 'Retirado' },
  ]

  const agregarEquipoInstalado = () => {
    setEquiposInstalados([
      ...equiposInstalados,
      { tipo_equipo: 'UPS', descripcion: '', numero_serie: '', placa_activo_fijo: '', observaciones: '' },
    ])
  }

  const agregarEquipoRetirado = () => {
    setEquiposRetirados([
      ...equiposRetirados,
      { tipo_equipo: 'UPS', descripcion: '', numero_serie: '', placa_activo_fijo: '', condicion: 'NO FUNCIONA', observaciones: '' },
    ])
  }

  const eliminarEquipoInstalado = (index: number) => {
    setEquiposInstalados(equiposInstalados.filter((_, i) => i !== index))
  }

  const eliminarEquipoRetirado = (index: number) => {
    setEquiposRetirados(equiposRetirados.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const supabase = createClient()

      // Insertar equipos instalados
      if (equiposInstalados.length > 0) {
        const { error: errorInstalados } = await supabase
          .from('equipos_instalados')
          .insert(
            equiposInstalados.map(e => ({
              sitio_id: tienda.id,
              tipo_equipo: e.tipo_equipo,
              descripcion: e.descripcion,
              numero_serie: e.numero_serie,
              placa_activo_fijo: e.placa_activo_fijo,
              observaciones: e.observaciones || null,
            }))
          )
        if (errorInstalados) throw errorInstalados
      }

      // Insertar equipos retirados
      if (equiposRetirados.length > 0) {
        const { error: errorRetirados } = await supabase
          .from('equipos_retirados')
          .insert(
            equiposRetirados.map(e => ({
              sitio_id: tienda.id,
              tipo_equipo: e.tipo_equipo,
              descripcion: e.descripcion,
              numero_serie: e.numero_serie || null,
              placa_activo_fijo: e.placa_activo_fijo || null,
              condicion: e.condicion,
              observaciones: e.observaciones || null,
            }))
          )
        if (errorRetirados) throw errorRetirados
      }

      onSave()
    } catch (err) {
      alert('Error al guardar equipos: ' + (err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Equipos - {tienda.nombre_tienda} (CR: {tienda.cr})</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Equipos Instalados */}
          <div className="border-t pt-6 space-y-4">
            <div className="flex justify-between items-start">
              <h4 className="text-lg font-medium text-gray-900">Equipos Instalados</h4>
              <Button type="button" size="sm" onClick={agregarEquipoInstalado} variant="outline">
                + Agregar Equipo
              </Button>
            </div>

            {equiposInstalados.length === 0 && (
              <div className="text-center py-4 text-sm text-gray-500">
                No hay equipos instalados agregados
              </div>
            )}

            {equiposInstalados.map((equipo, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-500">Equipo #{index + 1}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => eliminarEquipoInstalado(index)}
                  >
                    Eliminar
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Tipo"
                    value={equipo.tipo_equipo}
                    onChange={(event) =>
                      setEquiposInstalados(
                        equiposInstalados.map((e, i) =>
                          i === index ? { ...e, tipo_equipo: (event.target as HTMLSelectElement).value as TipoEquipo } : e
                        )
                      )
                    }
                    options={tiposEquipo}
                  />
                  <Input
                    label="Descripción / Marca Modelo"
                    value={equipo.descripcion}
                    onChange={(event) =>
                      setEquiposInstalados(
                        equiposInstalados.map((equipo, i) =>
                          i === index ? { ...equipo, descripcion: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Input
                    label="Número de Serie"
                    value={equipo.numero_serie}
                    onChange={(event) =>
                      setEquiposInstalados(
                        equiposInstalados.map((equipo, i) =>
                          i === index ? { ...equipo, numero_serie: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Input
                    label="Placa Activo Fijo"
                    value={equipo.placa_activo_fijo}
                    onChange={(event) =>
                      setEquiposInstalados(
                        equiposInstalados.map((equipo, i) =>
                          i === index ? { ...equipo, placa_activo_fijo: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Textarea
                    label="Observaciones"
                    value={equipo.observaciones}
                    onChange={(event) =>
                      setEquiposInstalados(
                        equiposInstalados.map((equipo, i) =>
                          i === index ? { ...equipo, observaciones: (event.target as HTMLTextAreaElement).value } : equipo
                        )
                      )
                    }
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Equipos Retirados */}
          <div className="border-t pt-6 space-y-4">
            <div className="flex justify-between items-start">
              <h4 className="text-lg font-medium text-gray-900">Equipos Retirados</h4>
              <Button type="button" size="sm" onClick={agregarEquipoRetirado} variant="outline">
                + Agregar Equipo
              </Button>
            </div>

            {equiposRetirados.length === 0 && (
              <div className="text-center py-4 text-sm text-gray-500">
                No hay equipos retirados agregados
              </div>
            )}

            {equiposRetirados.map((equipo, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-500">Equipo #{index + 1}</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => eliminarEquipoRetirado(index)}
                  >
                    Eliminar
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Tipo"
                    value={equipo.tipo_equipo}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((e, i) =>
                          i === index ? { ...e, tipo_equipo: (event.target as HTMLSelectElement).value as TipoEquipo } : e
                        )
                      )
                    }
                    options={tiposEquipo}
                  />
                  <Input
                    label="Descripción / Marca Modelo"
                    value={equipo.descripcion}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((equipo, i) =>
                          i === index ? { ...equipo, descripcion: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Input
                    label="Número de Serie"
                    value={equipo.numero_serie}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((equipo, i) =>
                          i === index ? { ...equipo, numero_serie: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Input
                    label="Placa Activo Fijo"
                    value={equipo.placa_activo_fijo}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((equipo, i) =>
                          i === index ? { ...equipo, placa_activo_fijo: (event.target as HTMLInputElement).value } : equipo
                        )
                      )
                    }
                  />
                  <Select
                    label="Condición"
                    value={equipo.condicion}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((e, i) =>
                          i === index ? { ...e, condicion: (event.target as HTMLSelectElement).value } : e
                        )
                      )
                    }
                    options={condicionesRetirado}
                  />
                  <Textarea
                    label="Observaciones"
                    value={equipo.observaciones}
                    onChange={(event) =>
                      setEquiposRetirados(
                        equiposRetirados.map((equipo, i) =>
                          i === index ? { ...equipo, observaciones: (event.target as HTMLTextAreaElement).value } : equipo
                        )
                      )
                    }
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading || submitting}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading || submitting} disabled={!(equiposInstalados.length > 0 || equiposRetirados.length > 0)}>
              Guardar Equipos
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
