'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { DataTable } from '@/components/dashboard/common'
import { agregarPorPeriodo } from '@/lib/kpis'
import { Tienda } from '@/types/database'
import {
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
} from 'recharts'

type Periodo = 'semana' | 'mes' | 'proyecto'

const TITULOS = {
  semana: 'Semana',
  mes: 'Mes',
  proyecto: 'Proyecto',
}

interface TendenciasGraficasProps {
  tiendas: Tienda[]
}

export function TendenciasGraficas({ tiendas }: TendenciasGraficasProps) {
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState('semana' as Periodo)

  const periodoParaAgregar: 'dia' | 'semana' | 'mes' =
    periodoSeleccionado === 'proyecto' ? 'mes' : periodoSeleccionado

  const datos = agregarPorPeriodo(
    tiendas.filter(t => t.fecha_instalacion),
    periodoParaAgregar
  )

  const tituloPeriodo = TITULOS[periodoSeleccionado]

  const botones: Periodo[] = ['semana', 'mes', 'proyecto']

  const getLabel = (p: Periodo): string => {
    if (p === 'semana') return 'Semana'
    if (p === 'mes') return 'Mes'
    return 'Proyecto'
  }

  const getClassName = (activo: boolean): string => {
    return activo
      ? 'px-4 py-2 rounded-md text-sm font-medium transition-colors bg-primary-600 text-white'
      : 'px-4 py-2 rounded-md text-sm font-medium transition-colors bg-gray-100 text-gray-600 hover:bg-gray-200'
  }

  return (
    <div className="space-y-6">
      {/* Selector de período */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-600">Período:</span>
            <div className="flex gap-2">
              {botones.map(p => {
                const activo = periodoSeleccionado === p
                return (
                  <button
                    key={p}
                    onClick={() => setPeriodoSeleccionado(p)}
                    className={getClassName(activo)}
                  >
                    {getLabel(p)}
                  </button>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Avance por período */}
        <Card>
          <CardHeader>
            <CardTitle>Avance por {tituloPeriodo}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={datos} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="periodo" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={val => String(Math.round(val))} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="terminadas" stroke="#22c55e" fill="#22c55e" fillOpacity={0.6} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Facturación por período */}
        <Card>
          <CardHeader>
            <CardTitle>Facturación por {tituloPeriodo}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={datos} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="periodo" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={val => String(Math.round(val))} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="facturadas" stroke="#a855f7" fill="#a855f7" fillOpacity={0.6} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabla de respaldo */}
      <Card>
        <CardHeader>
          <CardTitle>Detalle por período</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { key: 'periodo', header: 'Período' },
              { key: 'total', header: 'Total' },
              { key: 'terminadas', header: 'Terminadas' },
              { key: 'facturadas', header: 'Facturadas' },
            ]}
            data={datos.slice(-12)}
            keyExtractor={p => p.periodo}
          />
        </CardContent>
      </Card>
    </div>
  )
}
