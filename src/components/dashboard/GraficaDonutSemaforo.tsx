'use client'

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { KpiPlaza } from '@/types/database'

export function GraficaDonutSemaforo({ plazas }: { plazas: KpiPlaza[] }) {
  const tiendasTerminadasTotal = plazas.reduce((s, p) => s + p.tiendas_terminadas, 0)
  const tiendasEnProcesoTotal = plazas.reduce((s, p) => s + p.tiendas_en_proceso, 0)
  const tiendasIncidenciaTotal = plazas.reduce((s, p) => s + p.tiendas_incidencia, 0)
  const tiendasNoEmpezadasTotal = plazas.reduce((s, p) => s + p.tiendas_no_empezadas, 0)

  return (
    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-lg flex flex-col justify-between">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-purple-400"></div>
          Distribución por Semáforo
        </CardTitle>
      </CardHeader>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[
                { name: 'Verde (Terminada)', value: tiendasTerminadasTotal, color: '#10B981' },
                { name: 'Naranja (En Proceso)', value: tiendasEnProcesoTotal, color: '#F59E0B' },
                { name: 'Amarillo (Incidencia)', value: tiendasIncidenciaTotal, color: '#EAB308' },
                { name: 'Rojo (No Empezada)', value: tiendasNoEmpezadasTotal, color: '#EF4444' },
              ]}
              innerRadius={50}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {[
                { name: 'Verde (Terminada)', color: '#10B981' },
                { name: 'Naranja (En Proceso)', color: '#F59E0B' },
                { name: 'Amarillo (Incidencia)', color: '#EAB308' },
                { name: 'Rojo (No Empezada)', color: '#EF4444' },
              ].map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
        <div className="grid grid-cols-4 gap-1 text-[10px] text-slate-600 mt-2">
          {[['Verde', '#10B981'], ['Naranja', '#F59E0B'], ['Amarillo', '#EAB308'], ['Rojo', '#EF4444']].map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></div>
              <span className="truncate">{label}</span>
            </div>
          ))}
      </div>
    </div>
  )
}
