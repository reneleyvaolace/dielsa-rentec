// ============================================================================
// ETL SCRIPT - Parser Excel → Supabase
// Ejecutar: npx ts-node --project tsconfig.scripts.json scripts/etl.ts
// ============================================================================

import * as XLSX from 'xlsx'
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { randomUUID } from 'crypto'

// Cargar variables de entorno
dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '..', '.env') })

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const EXCEL_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'fuentes', 'Informacion de los Activos Energía 2026 - Plaza Poza Rica.xlsx')

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Faltan variables de entorno: SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
})

interface ExcelRow {
  '#': string
  'Región': string
  'Plaza': string
  'CR': string
  'Tienda': string
  'Energía': string
  'Estatus': string
  'Fecha Instalación': string
  'Descripción': string
  'Serie': string
  'Placa Activo Fijo': string
  'Observaciones': string
  'Descripción.1': string
  'Serie.1': string
  'Placa Activo Fijo.1': string
  'Observaciones.1': string
  // Columnas de retirados (hasta UPS 4 + Regulador 2)
  [key: string]: string
}

function parseFecha(val: string): string | null {
  if (!val || val.trim() === '' || val.trim() === '-') return null
  try {
    // Formatos posibles: 2026-10-13, 13/10/2026, etc.
    const date = new Date(val)
    if (isNaN(date.getTime())) return null
    return date.toISOString().split('T')[0]
  } catch {
    return null
  }
}

function limpiarValor(val: string): string | null {
  if (!val || val.trim() === '' || val.trim() === '-' || val.trim() === 'AF NO APLICA') return null
  return val.trim()
}

function parseRetirados(row: ExcelRow): Record<string, any> {
  const retirados: Record<string, any> = {}
  
  // UPS 1-4
  for (let i = 1; i <= 4; i++) {
    const desc = row[`Descripción${i > 1 ? `.${i}` : ''}`] || row[`UPS ${i}`]
    const serie = row[`Serie${i > 1 ? `.${i}` : ''}`]
    const placa = row[`Placa Activo Fijo${i > 1 ? `.${i}` : ''}`]
    const obs = row[`Observaciones${i > 1 ? `.${i}` : ''}`]
    
    if (desc || serie || placa || obs) {
      retirados[`ups_${i}`] = {
        descripcion: limpiarValor(desc) || undefined,
        serie: limpiarValor(serie) || undefined,
        placa: limpiarValor(placa) || undefined,
        estado: limpiarValor(obs) || undefined,
      }
    }
  }
  
  // Regulador 1-2
  for (let i = 1; i <= 2; i++) {
    const desc = row[`Descripción.${1 + i}`] || row[`REGULADOR ${i}`]
    const serie = row[`Serie.${1 + i}`]
    const placa = row[`Placa Activo Fijo.${1 + i}`]
    const obs = row[`Observaciones.${1 + i}`]
    
    if (desc || serie || placa || obs) {
      retirados[`regulador_${i}`] = {
        descripcion: limpiarValor(desc) || undefined,
        serie: limpiarValor(serie) || undefined,
        placa: limpiarValor(placa) || undefined,
        estado: limpiarValor(obs) || undefined,
      }
    }
  }
  
  return Object.keys(retirados).length > 0 ? retirados : {}
}

async function main() {
  console.log('🚀 Iniciando ETL: Excel → Supabase')
  console.log(`📁 Archivo: ${EXCEL_PATH}`)
  
  // 1. Leer Excel
  const workbook = XLSX.readFile(EXCEL_PATH)
  const sheetName = 'ACTIVOS'
  const worksheet = workbook.Sheets[sheetName]
  
  if (!worksheet) {
    console.error(`❌ Hoja "${sheetName}" no encontrada. Hojas disponibles: ${workbook.SheetNames.join(', ')}`)
    process.exit(1)
  }
  
  const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { header: 1, defval: '' })
  
  // Encontrar fila de headers (fila 3 en el Excel = índice 3 en base 0)
  const headerRow = 3
  const dataRows = rows.slice(headerRow + 1)
  
  console.log(`📊 Filas de datos encontradas: ${dataRows.length}`)
  
  // 2. Obtener/crear plaza Poza Rica
  let { data: plaza, error: plazaError } = await supabase
    .from('plazas')
    .select('id')
    .eq('nombre', 'Poza Rica')
    .single()
  
  if (plazaError || !plaza) {
    const { data: newPlaza, error: createError } = await supabase
      .from('plazas')
      .insert({
        nombre: 'Poza Rica',
        region: 'Veracruz',
        estado: 'en_progreso',
        fecha_inicio: '2026-01-15',
      })
      .select('id')
      .single()
    
    if (createError) {
      console.error('❌ Error creando plaza:', createError)
      process.exit(1)
    }
    plaza = newPlaza!
    console.log(`✅ Plaza creada: ${plaza.id}`)
  } else {
    console.log(`✅ Plaza existente: ${plaza.id}`)
  }
  
  // 3. Obtener/crear cuadrillas
  const cuadrillasNombres = ['Cuadrilla Marín', 'Cuadrilla Javier', 'Cuadrilla Carlos', 'Cuadrilla Raúl', 'Cuadrilla Paco', 'Sin Asignar']
  const cuadrillaMap: Record<string, string> = {}
  
  for (const nombre of cuadrillasNombres) {
    let { data: cuad, error } = await supabase
      .from('cuadrillas')
      .select('id')
      .eq('nombre', nombre)
      .eq('plaza_id', plaza.id)
      .single()
    
    if (error || !cuad) {
      const { data: newCuad, error: createError } = await supabase
        .from('cuadrillas')
        .insert({
          nombre,
          plaza_id: plaza.id,
          estado: 'activa',
          capacidad_maxima: nombre === 'Sin Asignar' ? 50 : 25,
        })
        .select('id')
        .single()
      
      if (createError) {
        console.error(`❌ Error creando cuadrilla ${nombre}:`, createError)
        continue
      }
      cuad = newCuad!
      console.log(`✅ Cuadrilla creada: ${nombre} (${cuad.id})`)
    }
    cuadrillaMap[nombre] = cuad.id
  }
  
  // 4. Obtener/crear responsables
  const responsablesData = [
    { nombre: 'SR.', apellido: 'MARIN', cuadrilla: 'Cuadrilla Marín' },
    { nombre: 'JAVIER', apellido: '', cuadrilla: 'Cuadrilla Javier' },
    { nombre: 'CARLOS', apellido: '', cuadrilla: 'Cuadrilla Carlos' },
    { nombre: 'RAUL', apellido: '', cuadrilla: 'Cuadrilla Raúl' },
    { nombre: 'PACO', apellido: '', cuadrilla: 'Cuadrilla Paco' },
  ]
  
  const responsableMap: Record<string, string> = {}
  
  for (const r of responsablesData) {
    const cuadId = cuadrillaMap[r.cuadrilla]
    if (!cuadId) continue
    
    let { data: resp, error } = await supabase
      .from('responsables')
      .select('id')
      .eq('nombre', r.nombre)
      .eq('apellido', r.apellido)
      .eq('cuadrilla_id', cuadId)
      .single()
    
    if (error || !resp) {
      const { data: newResp, error: createError } = await supabase
        .from('responsables')
        .insert({
          nombre: r.nombre,
          apellido: r.apellido,
          puesto: 'jefe',
          cuadrilla_id: cuadId,
          telefono: '55-0000-0000',
          email: `${r.nombre.toLowerCase()}@dielsa.local`,
          estado: 'activa',
          fecha_ingreso: '2026-01-15',
        })
        .select('id')
        .single()
      
      if (createError) {
        console.error(`❌ Error creando responsable ${r.nombre}:`, createError)
        continue
      }
      resp = newResp!
      console.log(`✅ Responsable creado: ${r.nombre} ${r.apellido} (${resp.id})`)
    }
    responsableMap[r.nombre] = resp.id
  }
  
  // 5. Procesar tiendas
  let insertadas = 0
  let actualizadas = 0
  let errores = 0
  
  for (const row of dataRows) {
    const numeroOrden = parseInt(row['#'])
    if (isNaN(numeroOrden)) continue
    
    const cr = limpiarValor(row['CR'])
    const nombreTienda = limpiarValor(row['Tienda'])
    const energia = limpiarValor(row['Energía']) || 'APLICA'
    const fechaInstalacion = parseFecha(row['Fecha Instalación'])
    const observaciones = limpiarValor(row['Observaciones'])
    
    // Determinar responsable y cuadrilla por el nombre en columna 0 (original)
    const responsableNombre = row['#'] === '16' ? 'SR.' : 
                              row['#'] === '19' ? 'JAVIER' :
                              row['#'] === '35' ? 'CARLOS' :
                              row['#'] === '48' ? 'RAUL' :
                              row['#'] === '58' ? 'CARLOS' :
                              row['#'] === '61' ? 'CARLOS' :
                              row['#'] === '68' ? 'JAVIER' :
                              row['#'] === '71' ? 'PACO' :
                              row['#'] === '90' ? 'RAUL' : null
    
    const responsableId = responsableNombre ? responsableMap[responsableNombre] : null
    const cuadrillaId = responsableNombre ? cuadrillaMap[`Cuadrilla ${responsableNombre === 'SR.' ? 'Marín' : responsableNombre}`] : cuadrillaMap['Sin Asignar']
    
    // Equipos instalados
    const upsDesc = limpiarValor(row['Descripción'])
    const upsSerie = limpiarValor(row['Serie'])
    const upsPlaca = limpiarValor(row['Placa Activo Fijo'])
    const upsObs = limpiarValor(row['Observaciones'])
    
    const regDesc = limpiarValor(row['Descripción.1'])
    const regSerie = limpiarValor(row['Serie.1'])
    const regPlaca = limpiarValor(row['Placa Activo Fijo.1'])
    const regObs = limpiarValor(row['Observaciones.1'])
    
    // Retirados
    const retirados = parseRetirados(row)
    
    // Determinar estado calculado
    const facturaEmitidaPagada = false // Por defecto false, Finanzas lo actualiza
    let estado: 'no_empezada' | 'en_proceso' | 'incidencia' | 'terminada' = 'no_empezada'
    
    if (facturaEmitidaPagada) {
      estado = 'terminada'
    } else if (fechaInstalacion && upsDesc && upsSerie && regDesc && regSerie) {
      estado = 'terminada'
    } else if (fechaInstalacion) {
      estado = 'en_proceso'
    } else if (observaciones?.toLowerCase().includes('incidencia') || 
               observaciones?.toLowerCase().includes('dañado') ||
               observaciones?.toLowerCase().includes('no coincide')) {
      estado = 'incidencia'
    }
    
    const tiendaData = {
      plaza_id: plaza.id,
      cuadrilla_id: cuadrillaId,
      responsable_id: responsableId,
      numero_orden: numeroOrden,
      cr: cr || `CR-${numeroOrden}`,
      nombre_tienda: nombreTienda || `Tienda ${numeroOrden}`,
      energia: energia as 'APLICA' | 'NO APLICA',
      estado,
      fecha_instalacion: fechaInstalacion,
      observaciones,
      factura_emitida_pagada: facturaEmitidaPagada,
      ups_descripcion: upsDesc || 'APC SMX 3000 LV',
      ups_serie: upsSerie,
      ups_placa_activo: upsPlaca,
      ups_observaciones: upsObs,
      regulador_descripcion: regDesc || 'REASA PC3000',
      regulador_serie: regSerie,
      regulador_placa_activo: regPlaca,
      regulador_observaciones: regObs,
      retirados,
    }
    
    // Upsert
    const { error } = await supabase
      .from('tiendas')
      .upsert(tiendaData, { onConflict: 'plaza_id,numero_orden' })
    
    if (error) {
      console.error(`❌ Error tienda #${numeroOrden} (${nombreTienda}):`, error.message)
      errores++
    } else {
      // Verificar si era insert o update
      const { data: existing } = await supabase
        .from('tiendas')
        .select('id')
        .eq('plaza_id', plaza.id)
        .eq('numero_orden', numeroOrden)
        .single()
      
      if (existing) actualizadas++
      else insertadas++
    }
  }
  
  console.log('\n📈 Resumen ETL:')
  console.log(`   ✅ Insertadas: ${insertadas}`)
  console.log(`   🔄 Actualizadas: ${actualizadas}`)
  console.log(`   ❌ Errores: ${errores}`)
  console.log(`   📊 Total procesadas: ${insertadas + actualizadas}`)
  console.log('\n✅ ETL completado')
}

main().catch(console.error)