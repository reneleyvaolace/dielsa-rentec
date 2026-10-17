'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { DataTable, EstadoBadge } from '@/components/dashboard/common'
import { KpiCard } from '@/components/dashboard/common'
import { ModalEditarTienda } from '@/components/dashboard/ModalEditarTienda'
import { calcularEstadoTienda } from '@/lib/colors'
import { useAuth } from '@/lib/auth/AuthContext'
import { tieneAlcanceTotal, NOMBRE_ROL } from '@/lib/permisos'
import { Tienda, Plaza, Cuadrilla } from '@/types/database'
import { generarReporteCliente, generarReporteInterno, descargarExcel } from '@/lib/export'

export default function FinanzasDashboard() {
  const [tiendas, setTiendas] = useState<Tienda[]>([])
  const [plazas, setPlazas] = useState<Plaza[]>([])
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([])
  const [responsables, setResponsables] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    plaza_id: '',
    facturada: '',
    search: '',
  })
  const [exportLoading, setExportLoading] = useState(false)
  const [tiendaEditando, setTiendaEditando] = useState<Tienda | null>(null)
  const [refresh, setRefresh] = useState(0)
  const { profile, loading: authLoading } = useAuth()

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
  }, [supabase, refresh])

  // Espacio único: finanzas solo ve sus plazas asignadas
  const alcanceTotal = tieneAlcanceTotal(profile?.role)
  const tiendasConAlcance = alcanceTotal
    ? tiendas
    : tiendas.filter(t => t.plaza_id === profile?.plaza_id)

  const tiendasFiltradas = tiendasConAlcance.filter(t => {
    if (filters.plaza_id && t.plaza_id !== filters.plaza_id) return false
    if (filters.facturada === 'true' && !t.factura_emitida_pagada) return false
    if (filters.facturada === 'false' && t.factura_emitida_pagada) return false
    if (filters.search && !t.nombre_tienda.toLowerCase().includes(filters.search.toLowerCase()) 
        && !t.cr.toLowerCase().includes(filters.search.toLowerCase())) return false
    return true
  })

  // La edición de facturación se hace únicamente por el modal (ModalEditarTienda),
  // que escribe en facturacion_sitios y refleja en tiendas para no divergir.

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
      descargarExcel(wb, `reporte-${tipo}-${fecha}.xlsx`)
    } catch (err) {
      alert('Error al generar reporte: ' + err)
    } finally {
      setExportLoading(false)
    }
  }

  const pendientesFacturar = tiendasFiltradas.filter(t => !t.factura_emitida_pagada).length
  const facturadas = tiendasFiltradas.filter(t => t.factura_emitida_pagada).length

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPIs Facturación */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard title="Total Tiendas" value={tiendasFiltradas.length} color="blue" />
        <KpiCard title="Facturadas" value={facturadas} subtitle={`${Math.round(facturadas/tiendasFiltradas.length*100)}%`} color="green" />
        <KpiCard title="Pendientes Facturar" value={pendientesFacturar} color="orange" />
        <KpiCard title="Monto Total Facturado" value={`$${tiendasFiltradas.filter(t=>t.factura_emitida_pagada).reduce((s,t)=>s+(t.monto_factura||0),0).toLocaleString()}`} color="purple" />
      </div>

      {/* Filtros y Exportación */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            <Select
              label="Plaza"
              value={filters.plaza_id}
              onChange={e => setFilters(prev => ({ ...prev, plaza_id: e.target.value }))}
              options={[{ value: '', label: 'Todas las plazas' }, ...plazas.map(p => ({ value: p.id, label: p.nombre }))]}
              className="w-56"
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
            <Input
              placeholder="Buscar tienda/CR..."
              value={filters.search}
              onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-64"
            />
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => handleExport('cliente')} loading={exportLoading}>
                📥 Cliente
              </Button>
              <Button variant="outline" onClick={() => handleExport('interno')} loading={exportLoading}>
                📥 Interno
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla con facturación editable */}
      <Card>
        <CardHeader>
          <CardTitle>Control de Facturación</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { key: 'plaza_id', header: 'Plaza', render: (t) => plazas.find(p => p.id === t.plaza_id)?.nombre || '' },
              { key: 'numero_orden', header: '#' },
              { key: 'cr', header: 'CR' },
              { key: 'nombre_tienda', header: 'Tienda' },
              { 
                key: 'estado', 
                header: 'Estado',
                render: (t) => <EstadoBadge estado={calcularEstadoTienda(t)} size="sm" />
              },
              { key: 'fecha_instalacion', header: 'Fecha Inst.' },
              {
                key: 'factura_emitida_pagada',
                header: 'Facturada',
                render: (t) => (
                  <span className={t.factura_emitida_pagada ? 'font-medium text-green-700' : 'font-medium text-amber-700'}>
                    {t.factura_emitida_pagada ? 'Sí' : 'No'}
                  </span>
                )
              },
              { key: 'fecha_factura', header: 'Fecha Factura' },
              { key: 'folio_factura', header: 'Folio' },
              { key: 'monto_factura', header: 'Monto', render: (t) => t.monto_factura ? `$${t.monto_factura.toLocaleString()}` : '-' },
              {
                key: 'actions',
                header: '',
                render: (t) => (
                  <Button size="sm" variant="outline" onClick={() => setTiendaEditando(t)}>
                    Editar
                  </Button>
                )
              },
            ]}
            data={tiendasFiltradas}
            keyExtractor={t => t.id}
            emptyMessage="No hay tiendas con los filtros actuales"
          />
        </CardContent>
      </Card>

      {tiendaEditando && profile?.role && (
        <ModalEditarTienda
          tienda={tiendaEditando}
          role={profile.role}
          onClose={() => setTiendaEditando(null)}
          onSaved={() => {
            setRefresh(r => r + 1)
            setTiendaEditando(null)
          }}
        />
      )}
    </div>
  )
}