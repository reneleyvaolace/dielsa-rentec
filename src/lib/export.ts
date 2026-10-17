// ============================================================================
// EXPORTACIÓN A EXCEL - Reportes Cliente / Interno
// ============================================================================

import * as XLSX from 'xlsx'
import { Tienda, Plaza, Cuadrilla, Responsable } from '@/types/database'
import { TiendaRetirados } from '@/types/database'

export interface ReporteRowCliente {
  Plaza: string
  Tienda: string
  CR: string
  'UPS Descripción': string
  'UPS Serie': string
  'UPS Placa Activo': string
  'UPS Observaciones': string
  'Regulador Descripción': string
  'Regulador Serie': string
  'Regulador Placa Activo': string
  'Regulador Observaciones': string
  'Fecha Instalación': string
  Estatus: string
}

export interface ReporteRowInterno extends ReporteRowCliente {
  'Encargado Cuadrilla': string
  'Puesto': string
  'Cuadrilla': string
  'Factura Emitida/Pagada': string
  'Fecha Factura': string
  'Folio Factura': string
  'Monto Factura': string
  'Equipos Retirados': string
}

/**
 * Genera reporte para CLIENTE (sin info interna)
 */
export function generarReporteCliente(
  tiendas: Tienda[],
  plazas: Map<string, Plaza>,
  cuadrillas: Map<string, Cuadrilla>,
  responsables: Map<string, Responsable>
): XLSX.WorkBook {
  const rows: ReporteRowCliente[] = tiendas.map(t => {
    const plaza = plazas.get(t.plaza_id)
    const retirados = t.retirados as TiendaRetirados || {}
    
    return {
      Plaza: plaza?.nombre || '',
      Tienda: t.nombre_tienda,
      CR: t.cr,
      'UPS Descripción': t.ups_descripcion || '',
      'UPS Serie': t.ups_serie || '',
      'UPS Placa Activo': t.ups_placa_activo || '',
      'UPS Observaciones': t.ups_observaciones || '',
      'Regulador Descripción': t.regulador_descripcion || '',
      'Regulador Serie': t.regulador_serie || '',
      'Regulador Placa Activo': t.regulador_placa_activo || '',
      'Regulador Observaciones': t.regulador_observaciones || '',
      'Fecha Instalación': t.fecha_instalacion || '',
      Estatus: t.estado,
    }
  })

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Reporte Cliente')
  
  // Ajustar anchos de columna
  const cols = [
    { wch: 20 }, // Plaza
    { wch: 30 }, // Tienda
    { wch: 15 }, // CR
    { wch: 25 }, // UPS Desc
    { wch: 20 }, // UPS Serie
    { wch: 20 }, // UPS Placa
    { wch: 20 }, // UPS Obs
    { wch: 25 }, // Reg Desc
    { wch: 20 }, // Reg Serie
    { wch: 20 }, // Reg Placa
    { wch: 20 }, // Reg Obs
    { wch: 18 }, // Fecha Inst
    { wch: 15 }, // Estatus
  ]
  ws['!cols'] = cols

  return wb
}

/**
 * Genera reporte INTERNO (con encargado cuadrilla + facturación)
 */
export function generarReporteInterno(
  tiendas: Tienda[],
  plazas: Map<string, Plaza>,
  cuadrillas: Map<string, Cuadrilla>,
  responsables: Map<string, Responsable>
): XLSX.WorkBook {
  const rows: ReporteRowInterno[] = tiendas.map(t => {
    const plaza = plazas.get(t.plaza_id)
    const cuadrilla = t.cuadrilla_id ? cuadrillas.get(t.cuadrilla_id) : null
    const responsable = t.responsable_id ? responsables.get(t.responsable_id) : null
    const retirados = t.retirados as TiendaRetirados || {}
    
    // Formatear equipos retirados
    const retiradosStr = Object.entries(retirados)
      .map(([key, eq]) => `${key}: ${eq.descripcion} / ${eq.serie} / ${eq.placa} / ${eq.estado}`)
      .join('; ')

    return {
      Plaza: plaza?.nombre || '',
      Tienda: t.nombre_tienda,
      CR: t.cr,
      'UPS Descripción': t.ups_descripcion || '',
      'UPS Serie': t.ups_serie || '',
      'UPS Placa Activo': t.ups_placa_activo || '',
      'UPS Observaciones': t.ups_observaciones || '',
      'Regulador Descripción': t.regulador_descripcion || '',
      'Regulador Serie': t.regulador_serie || '',
      'Regulador Placa Activo': t.regulador_placa_activo || '',
      'Regulador Observaciones': t.regulador_observaciones || '',
      'Fecha Instalación': t.fecha_instalacion || '',
      Estatus: t.estado,
      'Encargado Cuadrilla': responsable ? `${responsable.nombre} ${responsable.apellido}` : 'Sin asignar',
      'Puesto': responsable?.puesto || '',
      'Cuadrilla': cuadrilla?.nombre || 'Sin asignar',
      'Factura Emitida/Pagada': t.factura_emitida_pagada ? 'SÍ' : 'NO',
      'Fecha Factura': t.fecha_factura || '',
      'Folio Factura': t.folio_factura || '',
      'Monto Factura': t.monto_factura?.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }) || '',
      'Equipos Retirados': retiradosStr,
    }
  })

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Reporte Interno')
  
  const cols = [
    { wch: 20 }, // Plaza
    { wch: 30 }, // Tienda
    { wch: 15 }, // CR
    { wch: 25 }, // UPS Desc
    { wch: 20 }, // UPS Serie
    { wch: 20 }, // UPS Placa
    { wch: 20 }, // UPS Obs
    { wch: 25 }, // Reg Desc
    { wch: 20 }, // Reg Serie
    { wch: 20 }, // Reg Placa
    { wch: 20 }, // Reg Obs
    { wch: 18 }, // Fecha Inst
    { wch: 15 }, // Estatus
    { wch: 25 }, // Encargado
    { wch: 15 }, // Puesto
    { wch: 20 }, // Cuadrilla
    { wch: 18 }, // Factura
    { wch: 15 }, // Fecha Fact
    { wch: 20 }, // Folio
    { wch: 20 }, // Monto
    { wch: 50 }, // Retirados
  ]
  ws['!cols'] = cols

  return wb
}

/**
 * Descarga archivo Excel en el navegador
 */
export function descargarExcel(workbook: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(workbook, filename)
}

/**
 * Genera ambos reportes y devuelve blobs para descarga
 */
export function generarAmbosReportes(
  tiendas: Tienda[],
  plazas: Plaza[],
  cuadrillas: Cuadrilla[],
  responsables: Responsable[]
): { cliente: Blob; interno: Blob } {
  const plazaMap = new Map(plazas.map(p => [p.id, p]))
  const cuadrillaMap = new Map(cuadrillas.map(c => [c.id, c]))
  const responsableMap = new Map(responsables.map(r => [r.id, r]))

  const wbCliente = generarReporteCliente(tiendas, plazaMap, cuadrillaMap, responsableMap)
  const wbInterno = generarReporteInterno(tiendas, plazaMap, cuadrillaMap, responsableMap)

  const clienteBlob = new Blob([XLSX.write(wbCliente, { type: 'array', bookType: 'xlsx' })], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const internoBlob = new Blob([XLSX.write(wbInterno, { type: 'array', bookType: 'xlsx' })], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })

  return { cliente: clienteBlob, interno: internoBlob }
}