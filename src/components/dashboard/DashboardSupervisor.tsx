'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { KpiCard, DataTable } from '@/components/dashboard/common'
import { EstadoBadge } from '@/components/dashboard/EstadoBadge'
import { TendenciasGraficas } from '@/components/dashboard/TendenciasGraficas'
import { GraficaBarrasPlazas } from '@/components/dashboard/GraficaBarrasPlazas'
import { GraficaDonutSemaforo } from '@/components/dashboard/GraficaDonutSemaforo'
import { calcularKpisGlobales, calcularEficienciaCuadrillas, calcularProductividadResponsables, agregarPorPeriodo } from '@/lib/kpis'
import { KpiPlaza, KpiCuadrilla, KpiResponsable, Plaza, Cuadrilla, Responsable, Tienda } from '@/types/database'
import { format } from 'date-fns'

interface DashboardSupervisorProps {
  plazas: KpiPlaza[]
  cuadrillas: KpiCuadrilla[]
  responsables: KpiResponsable[]
  tiendas: Tienda[]
  plazasInfo: Plaza[]
  cuadrillasInfo: Cuadrilla[]
  responsablesInfo: Responsable[]
}

export function DashboardSupervisor({ 
  plazas, 
  cuadrillas, 
  responsables, 
  tiendas,
  plazasInfo,
  cuadrillasInfo,
  responsablesInfo
}: DashboardSupervisorProps) {
  const kpis = calcularKpisGlobales(plazas)
  const eficiencia = calcularEficienciaCuadrillas(cuadrillas)
  const productividad = calcularProductividadResponsables(responsables)

  const [activeTab, setActiveTab] = useState('general')

  return (
    <div className="space-y-6">
      {/* KPIs Principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Plazas Totales"
          value={kpis.totalPlazas}
          subtitle={`${kpis.plazasTerminadas} terminadas`}
          color="blue"
        />
        <KpiCard
          title="Plazas Facturadas"
          value={kpis.plazasFacturadas}
          subtitle={`de ${kpis.totalPlazas} totales`}
          color="purple"
        />
        <KpiCard
          title="Avance Global"
          value={`${kpis.pctAvanceGlobal}%`}
          subtitle={`${kpis.tiendasTerminadas} de ${kpis.totalTiendas} tiendas`}
          color="green"
        />
        <KpiCard
          title="Facturación Global"
          value={`${kpis.pctFacturacionGlobal}%`}
          subtitle={`${kpis.tiendasFacturadas} de ${kpis.totalTiendas} tiendas`}
          color="orange"
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4" aria-label="Tabs">
          {[
            { id: 'general', label: 'General' },
            { id: 'cuadrillas', label: 'Cuadrillas' },
            { id: 'responsables', label: 'Responsables' },
            { id: 'tendencias', label: 'Tendencias' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Contenido por tab */}
      {activeTab === 'general' && (
        <div className="space-y-6">
          {/* Plazas */}
          <Card>
            <CardHeader>
              <CardTitle>Plazas</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={[
                  { key: 'plaza_nombre', header: 'Plaza' },
                  { key: 'region', header: 'Región' },
                  { key: 'total_tiendas', header: 'Total Tiendas' },
                  { key: 'tiendas_terminadas', header: 'Terminadas' },
                  { key: 'tiendas_facturadas', header: 'Facturadas' },
                  { 
                    key: 'pct_avance', 
                    header: 'Avance %',
                    render: (row) => `${row.pct_avance}%`
                  },
                  { 
                    key: 'pct_facturacion', 
                    header: 'Facturación %',
                    render: (row) => `${row.pct_facturacion}%`
                  },
                  { 
                    key: 'plaza_estado', 
                    header: 'Estado',
                    render: (row) => (
                      <EstadoBadge estado={row.plaza_estado === 'facturada' ? 'verde' : 
                                         row.plaza_estado === 'terminada' ? 'verde' : 
                                         row.plaza_estado === 'en_progreso' ? 'naranja' : 'rojo'} 
                      size="sm" />
                    )
                  },
                ]}
                data={plazas}
                keyExtractor={p => p.plaza_id}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráficos: Barras por plaza y Pie donut de semáforo */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GraficaBarrasPlazas plazas={plazas} />
          <GraficaDonutSemaforo plazas={plazas} />
        </div>
      )}

      {activeTab === 'cuadrillas' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Eficiencia por Cuadrilla</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={[
                  { key: 'cuadrillaNombre', header: 'Cuadrilla' },
                  { key: 'plazaNombre', header: 'Plaza' },
                  { key: 'tiendasAsignadas', header: 'Tiendas Asignadas' },
                  { key: 'tiendasTerminadas', header: 'Terminadas' },
                  { key: 'tiendasFacturadas', header: 'Facturadas' },
                  {
                    key: 'eficienciaTerminadas',
                    header: 'Eficiencia Terminadas %',
                    render: (row) => `${row.eficienciaTerminadas}%`
                  },
                  {
                    key: 'eficienciaFacturadas',
                    header: 'Eficiencia Facturadas %',
                    render: (row) => `${row.eficienciaFacturadas}%`
                  },
                ]}
                data={eficiencia}
                keyExtractor={c => c.cuadrillaId}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'responsables' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Productividad por Responsable</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={[
                  { key: 'responsableNombre', header: 'Responsable' },
                  { key: 'puesto', header: 'Puesto' },
                  { key: 'cuadrillaNombre', header: 'Cuadrilla' },
                  { key: 'tiendasAsignadas', header: 'Asignadas' },
                  { key: 'tiendasTerminadas', header: 'Terminadas' },
                  { key: 'tiendasFacturadas', header: 'Facturadas' },
                  {
                    key: 'productividad',
                    header: 'Productividad %',
                    render: (row) => `${row.productividad}%`
                  },
                ]}
                data={productividad}
                keyExtractor={r => r.responsableId}
              />
            </CardContent>
          </Card>
        </div>
      )}
      {activeTab === 'tendencias' && (
        <TendenciasGraficas tiendas={tiendas} />
      )}
    </div>
  )
}