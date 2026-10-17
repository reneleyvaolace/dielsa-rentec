'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { KpiPlaza } from '@/types/database'

export function GraficaBarrasPlazas({ plazas }: { plazas: KpiPlaza[] }) {
  return (
    <div className="lg:col-span-2 bg-white border border-slate-200 p-4 rounded-xl shadow-lg">
      <CardHeader>
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400"></div>
          Avance por Plaza (% Terminadas vs Pendientes)
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={plazas} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="plaza_nombre" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip />
              <Bar dataKey="tiendas_terminadas" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="tiendas_no_empezadas" fill="#F59E0B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </div>
  )
}
