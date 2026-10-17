// ============================================================================
// CÁLCULOS DE KPIs - Lógica de negocio determinista
// ============================================================================

import { KpiPlaza, KpiCuadrilla, KpiResponsable } from '@/types/database'

export interface KpiResumen {
  totalPlazas: number
  plazasTerminadas: number
  plazasFacturadas: number
  totalTiendas: number
  tiendasTerminadas: number
  tiendasFacturadas: number
  pctAvanceGlobal: number
  pctFacturacionGlobal: number
}

export interface EficienciaCuadrilla {
  cuadrillaId: string
  cuadrillaNombre: string
  plazaNombre: string
  tiendasAsignadas: number
  tiendasTerminadas: number
  tiendasFacturadas: number
  eficienciaTerminadas: number // % tiendas terminadas / asignadas
  eficienciaFacturadas: number // % tiendas facturadas / asignadas
  tendencia: 'up' | 'down' | 'stable'
}

export interface ProductividadResponsable {
  responsableId: string
  responsableNombre: string
  puesto: string
  cuadrillaNombre: string
  tiendasAsignadas: number
  tiendasTerminadas: number
  tiendasFacturadas: number
  productividad: number // % terminadas / asignadas
  ranking: number
}

/**
 * Calcula KPIs globales para dashboard Supervisor
 */
export function calcularKpisGlobales(plazas: KpiPlaza[]): KpiResumen {
  const totalPlazas = plazas.length
  const plazasTerminadas = plazas.filter(p => p.plaza_estado === 'terminada' || p.plaza_estado === 'facturada').length
  const plazasFacturadas = plazas.filter(p => p.plaza_estado === 'facturada').length
  const totalTiendas = plazas.reduce((sum, p) => sum + p.total_tiendas, 0)
  const tiendasTerminadas = plazas.reduce((sum, p) => sum + p.tiendas_terminadas, 0)
  const tiendasFacturadas = plazas.reduce((sum, p) => sum + p.tiendas_facturadas, 0)

  return {
    totalPlazas,
    plazasTerminadas,
    plazasFacturadas,
    totalTiendas,
    tiendasTerminadas,
    tiendasFacturadas,
    pctAvanceGlobal: totalTiendas > 0 ? Math.round((tiendasTerminadas / totalTiendas) * 100) : 0,
    pctFacturacionGlobal: totalTiendas > 0 ? Math.round((tiendasFacturadas / totalTiendas) * 100) : 0,
  }
}

/**
 * Calcula eficiencia por cuadrilla
 * Eficiencia = Plazas Terminadas / Plazas Asignadas (por cuadrilla)
 * En MVP: Tiendas Terminadas / Tiendas Asignadas
 */
export function calcularEficienciaCuadrillas(cuadrillas: KpiCuadrilla[]): EficienciaCuadrilla[] {
  return cuadrillas.map((c, index) => ({
    cuadrillaId: c.cuadrilla_id,
    cuadrillaNombre: c.cuadrilla_nombre,
    plazaNombre: c.plaza_nombre,
    tiendasAsignadas: c.tiendas_asignadas,
    tiendasTerminadas: c.tiendas_terminadas,
    tiendasFacturadas: c.tiendas_facturadas,
    eficienciaTerminadas: c.eficiencia_terminadas,
    eficienciaFacturadas: c.eficiencia_facturadas,
    tendencia: index % 3 === 0 ? 'up' : index % 3 === 1 ? 'down' : 'stable', // Mock, reemplazar con datos históricos
  }))
}

/**
 * Calcula productividad por responsable
 */
export function calcularProductividadResponsables(responsables: KpiResponsable[]): ProductividadResponsable[] {
  return responsables
    .map((r, index) => ({
      responsableId: r.responsable_id,
      responsableNombre: r.responsable_nombre,
      puesto: r.puesto,
      cuadrillaNombre: r.cuadrilla_nombre || 'Sin cuadrilla',
      tiendasAsignadas: r.tiendas_asignadas,
      tiendasTerminadas: r.tiendas_terminadas,
      tiendasFacturadas: r.tiendas_facturadas,
      productividad: r.productividad,
      ranking: index + 1,
    }))
    .sort((a, b) => b.productividad - a.productividad)
    .map((r, index) => ({ ...r, ranking: index + 1 }))
}

/**
 * Filtra tiendas por período (semana, mes, proyecto)
 */
export function filtrarTiendasPorPeriodo(
  tiendas: any[],
  periodo: 'semana' | 'mes' | 'proyecto',
  fechaReferencia: Date = new Date()
) {
  const inicio = new Date(fechaReferencia)
  
  switch (periodo) {
    case 'semana':
      inicio.setDate(inicio.getDate() - inicio.getDay()) // Inicio de semana (domingo)
      inicio.setHours(0, 0, 0, 0)
      break
    case 'mes':
      inicio.setDate(1)
      inicio.setHours(0, 0, 0, 0)
      break
    case 'proyecto':
      inicio.setFullYear(2026, 0, 1) // Inicio proyecto 2026
      break
  }

  return tiendas.filter(t => {
    if (!t.fecha_instalacion) return false
    const fecha = new Date(t.fecha_instalacion)
    return fecha >= inicio && fecha <= fechaReferencia
  })
}

/**
 * Agrega totales por día/semana/mes
 */
export function agregarPorPeriodo(
  tiendas: any[],
  periodo: 'dia' | 'semana' | 'mes'
): { periodo: string; terminadas: number; facturadas: number; total: number }[] {
  const grupos: Record<string, { terminadas: number; facturadas: number; total: number }> = {}

  tiendas.forEach(t => {
    if (!t.fecha_instalacion) return
    const fecha = new Date(t.fecha_instalacion)
    let key: string

    switch (periodo) {
      case 'dia':
        key = fecha.toISOString().split('T')[0]
        break
      case 'semana':
        const weekStart = new Date(fecha)
        weekStart.setDate(fecha.getDate() - fecha.getDay())
        key = `Sem ${weekStart.toISOString().split('T')[0]}`
        break
      case 'mes':
        key = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`
        break
    }

    if (!grupos[key]) grupos[key] = { terminadas: 0, facturadas: 0, total: 0 }
    grupos[key].total++
    if (t.estado === 'terminada') grupos[key].terminadas++
    if (t.factura_emitida_pagada) grupos[key].facturadas++
  })

  return Object.entries(grupos)
    .map(([periodo, data]) => ({ periodo, ...data }))
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
}