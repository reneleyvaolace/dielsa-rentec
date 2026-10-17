'use client'

import { createClient } from '@/lib/supabase/client'
import { DashboardSupervisor } from '@/components/dashboard/DashboardSupervisor'
import { KpiPlaza, KpiCuadrilla, KpiResponsable, Plaza, Cuadrilla, Responsable, Tienda } from '@/types/database'
import { useEffect, useState } from 'react'

interface TiendaVista {
  sitio_id: string
  cr: string
  tienda: string
  energia: string
  estatus_servicio: string
  fecha_instalacion: string | null
  observaciones: string | null
  color_semaforo: string
  plaza_nombre: string
  region: string
  cuadrilla_nombre: string | null
  operador_nombre: string | null
  operador_rol: string | null
  equipos_instalados_total: number
  ups_instalados: number
  reguladores_instalados: number
  equipos_retirados_total: number
  estado_factura: string | null
  monto_factura: number | null
  numero_factura: string | null
  fecha_emision: string | null
  fecha_pago: string | null
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    plazas: KpiPlaza[]
    cuadrillas: KpiCuadrilla[]
    responsables: KpiResponsable[]
    tiendas: Tienda[]
    plazasInfo: Plaza[]
    cuadrillasInfo: Cuadrilla[]
    responsablesInfo: Responsable[]
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    const loadData = async () => {
      try {
        const { data: tiendasVista, error } = await supabase
          .from('v_dashboard_renting')
          .select('*')
          .order('cr')

        if (error) throw error

        const filas = (tiendasVista as TiendaVista[]) || []

        const mapaPlazas = new Map<string, {
          plaza_nombre: string
          region: string
          total: number
          terminadas: number
          en_proceso: number
          incidencia: number
          no_empezadas: number
          facturadas: number
        }>()

        const mapaCuadrillas = new Map<string, {
          cuadrilla_nombre: string
          plaza_nombre: string
          total: number
          terminadas: number
          en_proceso: number
          incidencia: number
          no_empezadas: number
          facturadas: number
        }>()

        const mapaResponsables = new Map<string, {
          responsable_nombre: string
          puesto: string
          cuadrilla_nombre: string
          total: number
          terminadas: number
          facturadas: number
        }>()

        const tiendasTransformadas: any[] = []

        for (const f of filas) {
          const clavePlaza = f.plaza_nombre || 'Sin plaza'
          if (!mapaPlazas.has(clavePlaza)) {
            mapaPlazas.set(clavePlaza, {
              plaza_nombre: f.plaza_nombre || '',
              region: f.region || '',
              total: 0, terminadas: 0, en_proceso: 0, incidencia: 0, no_empezadas: 0, facturadas: 0
            })
          }
          const p = mapaPlazas.get(clavePlaza)!
          p.total++
          if (f.color_semaforo === 'Verde') p.terminadas++
          else if (f.color_semaforo === 'Naranja') p.en_proceso++
          else if (f.color_semaforo === 'Amarillo') p.incidencia++
          else p.no_empezadas++
          if (f.estado_factura === 'Pagada') p.facturadas++

          const claveCuadrilla = f.cuadrilla_nombre || 'Sin cuadrilla'
          if (!mapaCuadrillas.has(claveCuadrilla)) {
            mapaCuadrillas.set(claveCuadrilla, {
              cuadrilla_nombre: f.cuadrilla_nombre || '',
              plaza_nombre: f.plaza_nombre || '',
              total: 0, terminadas: 0, en_proceso: 0, incidencia: 0, no_empezadas: 0, facturadas: 0
            })
          }
          const c = mapaCuadrillas.get(claveCuadrilla)!
          c.total++
          if (f.color_semaforo === 'Verde') c.terminadas++
          else if (f.color_semaforo === 'Naranja') c.en_proceso++
          else if (f.color_semaforo === 'Amarillo') c.incidencia++
          else c.no_empezadas++
          if (f.estado_factura === 'Pagada') c.facturadas++

          const claveResponsable = f.operador_nombre || 'Sin responsable'
          if (!mapaResponsables.has(claveResponsable)) {
            mapaResponsables.set(claveResponsable, {
              responsable_nombre: f.operador_nombre || '',
              puesto: f.operador_rol || '',
              cuadrilla_nombre: f.cuadrilla_nombre || '',
              total: 0, terminadas: 0, facturadas: 0
            })
          }
          const r = mapaResponsables.get(claveResponsable)!
          r.total++
          if (f.color_semaforo === 'Verde') r.terminadas++
          if (f.estado_factura === 'Pagada') r.facturadas++

          tiendasTransformadas.push({
            id: f.sitio_id,
            plaza_id: '',
            cuadrilla_id: '',
            responsable_id: '',
            numero_orden: parseInt(f.cr.replace(/\D/g, '')) || 0,
            cr: f.cr,
            nombre_tienda: f.tienda,
            energia: f.energia,
            estado: f.estatus_servicio === 'OPERANDO' ? 'terminada' : f.estatus_servicio === 'EN PROCESO' ? 'en_proceso' : f.estatus_servicio === 'INCIDENCIA / GARANTÍA' ? 'incidencia' : 'no_empezada',
            fecha_instalacion: f.fecha_instalacion,
            observaciones: f.observaciones,
            factura_emitida_pagada: f.estado_factura === 'Pagada',
            fecha_factura: f.fecha_emision,
            folio_factura: f.numero_factura,
            monto_factura: f.monto_factura,
            ups_descripcion: null,
            ups_serie: null,
            ups_placa_activo: null,
            ups_observaciones: null,
            regulador_descripcion: null,
            regulador_serie: null,
            regulador_placa_activo: null,
            regulador_observaciones: null,
            retirados: {},
            created_at: f.fecha_emision || new Date().toISOString(),
            updated_at: f.fecha_emision || new Date().toISOString(),
          })
        }

        const plazas: KpiPlaza[] = Array.from(mapaPlazas.values()).map(p => ({
          plaza_id: '',
          plaza_nombre: p.plaza_nombre,
          region: p.region,
          plaza_estado: (p.terminadas === p.total && p.total > 0 ? 'facturada' : p.terminadas === p.total ? 'terminada' : p.total > 0 ? 'en_progreso' : 'pendiente') as any,
          total_tiendas: p.total,
          tiendas_terminadas: p.terminadas,
          tiendas_en_proceso: p.en_proceso,
          tiendas_incidencia: p.incidencia,
          tiendas_no_empezadas: p.no_empezadas,
          tiendas_facturadas: p.facturadas,
          pct_avance: p.total > 0 ? Math.round((p.terminadas / p.total) * 100) : 0,
          pct_facturacion: p.total > 0 ? Math.round((p.facturadas / p.total) * 100) : 0,
        }))

        const cuadrillas: KpiCuadrilla[] = Array.from(mapaCuadrillas.values()).map(c => ({
          cuadrilla_id: '',
          cuadrilla_nombre: c.cuadrilla_nombre,
          plaza_id: '',
          plaza_nombre: c.plaza_nombre,
          cuadrilla_estado: (c.terminadas === c.total && c.total > 0 ? 'terminada' : c.total > 0 ? 'en_progreso' : 'pendiente') as any,
          capacidad_maxima: c.total,
          tiendas_asignadas: c.total,
          tiendas_terminadas: c.terminadas,
          tiendas_en_proceso: c.en_proceso,
          tiendas_incidencia: c.incidencia,
          tiendas_no_empezadas: c.no_empezadas,
          tiendas_facturadas: c.facturadas,
          eficiencia_terminadas: c.total > 0 ? Math.round((c.terminadas / c.total) * 100) : 0,
          eficiencia_facturadas: c.total > 0 ? Math.round((c.facturadas / c.total) * 100) : 0,
        }))

        const responsables: KpiResponsable[] = Array.from(mapaResponsables.values()).map(r => ({
          responsable_id: '',
          responsable_nombre: r.responsable_nombre,
          puesto: (r.puesto || 'tecnico') as any,
          cuadrilla_id: '',
          cuadrilla_nombre: r.cuadrilla_nombre,
          plaza_id: '',
          plaza_nombre: '',
          tiendas_asignadas: r.total,
          tiendas_terminadas: r.terminadas,
          tiendas_facturadas: r.facturadas,
          productividad: r.total > 0 ? Math.round((r.terminadas / r.total) * 100) : 0,
        }))

        setData({
          plazas,
          cuadrillas,
          responsables,
          tiendas: tiendasTransformadas as Tienda[],
          plazasInfo: [],
          cuadrillasInfo: [],
          responsablesInfo: [],
        })
      } catch (e) {
        console.error('Error loading dashboard data:', e)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-center text-gray-600">Cargando datos...</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-8">
        <p className="text-red-600">Error cargando datos del dashboard</p>
      </div>
    )
  }

  return <DashboardSupervisor {...data} />
}
