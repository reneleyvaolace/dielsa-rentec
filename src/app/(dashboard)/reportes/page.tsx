'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { DataTable, KpiCard, EstadoBadge } from '@/components/dashboard/common'
import { calcularEstadoTienda } from '@/lib/colors'
import { Tienda, Plaza, Cuadrilla, Responsable } from '@/types/database'
import { generarReporteCliente, generarReporteInterno, descargarExcel } from '@/lib/export'

export default function ReportesPage() {
  const [tiendas, setTiendas] = useState<Tienda[]>([])
  const [plazas, setPlazas] = useState<Plaza[]>([])
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([])
  const [responsables, setResponsables] = useState<Responsable[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    plaza_id: '',
    cuadrilla_id: '',
    estado: '',
    facturada: '',
  })
  const [exportLoading, setExportLoading] = useState(false)

  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    async function fetchData() {
      const [t, p, c, r] = await Promise.all([
        supabase.from('tiendas').select('*').order('numero_orden'),
        supabase.from('plazas').select('*'),
        supabase.from('cuadrillas').select('*'),
        supabase.from('responsables').select('*'),
      ])
      setTiendas(t.data || [])
      setPlazas(p.data || [])
      setCuadrillas(c.data || [])
      setResponsables(r.data || [])
      setLoading(false)
    }
    fetchData()
  }, [supabase])

  const tiendasFiltradas = tiendas.filter(t => {
    if (filters.plaza_id && t.plaza_id !== filters.plaza_id) return false
    if (filters.cuadrilla_id && t.cuadrilla_id !== filters.cuadrilla_id) return false
    if (filters.estado && calcularEstadoTienda(t) !== filters.estado) return false
    if (filters.facturada === 'true' && !t.factura_emitida_pagada) return false
    if (filters.facturada === 'false' && t.factura_emitida_pagada) return false
    return true
  })

  const handleExport = async (tipo: 'cliente' | 'interno') => {
    setExportLoading(true)
    try {
      const plazaMap = new Map(plazas.map(p => [p.id, p]))
      const cuadrillaMap = new Map(cuadrillas.map(c => [c.id, c]))
      const responsableMap = new Map(responsables.map(r => [r.id, r]))

      const wb = tipo === 'cliente' 
        ? generarReporteCliente(tiendasFiltradas, plazaMap, cuadrillaMap, responsableMap)
        : generarReporteInterno(tiendasFiltradas, plazaMap, cuadrillaMap, responsableMap)

      const fecha = new Date().toISOString().split('T')[0]
      const filtroStr = filters.plaza_id ? `-${plazas.find(p => p.id === filters.plaza_id)?.nombre}` : ''
      descargarExcel(wb, `reporte-${tipo}${filtroStr}-${fecha}.xlsx`)
    } catch (err) {
      alert('Error al generar reporte: ' + err)
    } finally {
      setExportLoading(false)
    }
  }

  const terminadas = tiendasFiltradas.filter(t => calcularEstadoTienda(t) === 'verde').length
  const facturadas = tiendasFiltradas.filter(t => t.factura_emitida_pagada).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard title="Tiendas en Reporte" value={tiendasFiltradas.length} color="blue" />
        <KpiCard title="Terminadas" value={terminadas} color="green" />
        <KpiCard title="Facturadas" value={facturadas} color="purple" />
        <KpiCard title="Pendientes" value={tiendasFiltradas.length - terminadas} color="orange" />
      </div>

      {/* Filtros y Exportación */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros y Exportación</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end mb-4">
            <Select
              label="Plaza"
              value={filters.plaza_id}
              onChange={e => setFilters(prev => ({ ...prev, plaza_id: e.target.value }))}
              options={[{ value: '', label: 'Todas' }, ...plazas.map(p => ({ value: p.id, label: p.nombre }))]}
              className="w-56"
            />
            <Select
              label="Cuadrilla"
              value={filters.cuadrilla_id}
              onChange={e => setFilters(prev => ({ ...prev, cuadrilla_id: e.target.value }))}
              options={[{ value: '', label: 'Todas' }, ...cuadrillas.map(c => ({ value: c.id, label: c.nombre }))]}
              className="w-56"
            />
            <Select
              label="Estado"
              value={filters.estado}
              onChange={e => setFilters(prev => ({ ...prev, estado: e.target.value }))}
              options={[
                { value: '', label: 'Todos' },
                { value: 'rojo', label: 'No Empezada' },
                { value: 'naranja', label: 'En Proceso' },
                { value: 'amarillo', label: 'Incidencia' },
                { value: 'verde', label: 'Terminada' },
              ]}
              className="w-48"
            />
            <Select
              label="Facturación"
              value={filters.facturada}
              onChange={e => setFilters(prev => ({ ...prev, facturada: e.target.value }))}
              options={[
                { value: '', label: 'Todas' },
                { value: 'true', label: 'Facturadas' },
                { value: 'false', label: 'Pendientes' },
              ]}
              className="w-40"
            />
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => handleExport('cliente')} loading={exportLoading} className="whitespace-nowrap">
                📥 Descargar Reporte Cliente
              </Button>
              <Button variant="outline" onClick={() => handleExport('interno')} loading={exportLoading} className="whitespace-nowrap">
                📥 Descargar Reporte Interno
              </Button>
            </div>
          </div>

          {/* Vista previa de columnas */}
          <div className="bg-gray-50 p-4 rounded-lg text-sm">
            <p className="font-medium mb-2">Columnas incluidas:</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-gray-600">
              <span>Plaza</span>
              <span>Tienda</span>
              <span>CR</span>
              <span>UPS (Desc, Serie, Placa, Obs)</span>
              <span>Regulador (Desc, Serie, Placa, Obs)</span>
              <span>Fecha Instalación</span>
              <span>Estatus</span>
              <span className="font-medium text-primary-600">Solo en Interno:</span>
              <span>Encargado Cuadrilla</span>
              <span>Puesto</span>
              <span>Cuadrilla</span>
              <span>Factura Emitida/Pagada</span>
              <span>Fecha Factura</span>
              <span>Folio Factura</span>
              <span>Monto Factura</span>
              <span>Equipos Retirados</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de datos */}
      <Card>
        <CardHeader>
          <CardTitle>Vista Previa de Datos ({tiendasFiltradas.length} registros)</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { key: 'plaza_id', header: 'Plaza', render: (t) => plazas.find(p => p.id === t.plaza_id)?.nombre || '' },
              { key: 'cuadrilla_id', header: 'Cuadrilla', render: (t) => cuadrillas.find(c => c.id === t.cuadrilla_id)?.nombre || 'Sin asignar' },
              { key: 'numero_orden', header: '#' },
              { key: 'cr', header: 'CR' },
              { key: 'nombre_tienda', header: 'Tienda' },
              { key: 'energia', header: 'Energía' },
              { 
                key: 'estado', 
                header: 'Estado',
                render: (t) => <EstadoBadge estado={calcularEstadoTienda(t)} size="sm" />
              },
              { key: 'fecha_instalacion', header: 'Fecha Inst.' },
              { 
                key: 'responsable_id', 
                header: 'Responsable',
                render: (t) => t.responsable_id 
                  ? responsables.find(r => r.id === t.responsable_id)?.nombre || 'Asignado'
                  : 'Sin asignar'
              },
              { 
                key: 'factura_emitida_pagada', 
                header: 'Facturada',
                render: (t) => t.factura_emitida_pagada ? 'SÍ' : 'NO'
              },
            ]}
            data={tiendasFiltradas.slice(0, 100)} // Limitar vista previa
            keyExtractor={t => t.id}
            emptyMessage="No hay datos con los filtros actuales"
          />
          {tiendasFiltradas.length > 100 && (
            <p className="mt-4 text-sm text-gray-500 text-center">
              Mostrando 100 de {tiendasFiltradas.length} registros. El Excel completo incluirá todos.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}