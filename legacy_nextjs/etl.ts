// ============================================================================
// ETL SCRIPT - Parser Excel → Supabase
// Ejecutar: npx ts-node --project tsconfig.scripts.json scripts/etl.ts
// ============================================================================

import * as XLSX from 'xlsx'
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import { dirname, join } from 'path'
import { randomUUID } from 'crypto'

// Cargar variables de entorno
dotenv.config({ path: join(__dirname, '..', '.env') })

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const EXCEL_PATH = join(__dirname, '..', 'fuentes', 'Rene google form.xlsx')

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

// Parsea fechas: objetos Date, strings '13/10/2026', '2026-10-13', o números serial de Excel
function parseFecha(val: any): string | null {
  if (!val) return null

  if (val instanceof Date) {
    const d = new Date(val.getFullYear(), val.getMonth(), val.getDate())
    return d.toISOString().split('T')[0]
  }

  const s = String(val).trim()
  if (s === '' || s === '-') return null

  // Número serial de Excel (5 dígitos)
  const n = Number(s)
  if (!isNaN(n) && s.match(/^\d{5}$/)) {
    const d = new Date((n - (25567 + 2)) * 86400 * 1000)
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  }

  // Formato DD/MM/YYYY (común en el Excel de Rene)
  const ddmmyyyy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (ddmmyyyy) {
    const [, dia, mes, anio] = ddmmyyyy
    const d = new Date(Number(anio), Number(mes) - 1, Number(dia))
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  }

  // Formato ISO YYYY-MM-DD
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (iso) {
    const [, anio, mes, dia] = iso
    const d = new Date(Number(anio), Number(mes) - 1, Number(dia))
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  }

  // Intento genérico
  const d = new Date(s)
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]

  return null
}

function limpiarValor(val: any): string | null {
  if (val === null || val === undefined) return null
  const s = String(val).trim()
  if (s === '' || s === '-' || s === 'AF NO APLICA' || s === 'nan') return null
  return s
}

// Upsert vía REST de Supabase (bypassea el cliente JS y posibles wrappers de COUNT())
async function upsertViaRest(tiendaData: any): Promise<boolean> {
  const url = `${SUPABASE_URL}/rest/v1/tiendas?on_conflict=plaza_id,numero_orden`
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_KEY!,
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY!}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(tiendaData),
    })
    if (!response.ok) {
      const text = await response.text()
      console.error(`❌ REST error ${response.status}: ${text}`)
      return false
    }
    return true
  } catch (err: any) {
    console.error(`❌ REST fetch error: ${err.message}`)
    return false
  }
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
  const sheetName = 'Sheet1'
  const worksheet = workbook.Sheets[sheetName]
  
  if (!worksheet) {
    console.error(`❌ Hoja "${sheetName}" no encontrada. Hojas disponibles: ${workbook.SheetNames.join(', ')}`)
    process.exit(1)
  }
  
  const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, { header: 1, defval: '' })
  
  // Encontrar fila de headers (fila 3 en el Excel = índice 3 en base 0)
  const headerRow = 5
  const dataRows = rows.slice(headerRow + 1)
  
  console.log(`📊 Filas de datos encontradas: ${dataRows.length}`)
  
  // 2. Obtener/crear plaza Coatzacoalcos
  let { data: plaza, error: plazaError } = await supabase
    .from('plazas')
    .select('id')
    .eq('nombre', 'Coatzacoalcos')
    .single()
 
  if (plazaError || !plaza) {
    const { data: newPlaza, error: createError } = await supabase
      .from('plazas')
      .insert({
        nombre: 'Coatzacoalcos',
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
    console.log(`✅ Plaza creada: Coatzacoalcos (${plaza.id})`)
  } else {
    console.log(`✅ Plaza existente: Coatzacoalcos (${plaza.id})`)
  }
  
  // 3. Obtener/crear cuadrilla 'Sin Asignar' para Coatzacoalcos
  let { data: cuad, error: cuadError } = await supabase
    .from('cuadrillas')
    .select('id')
    .eq('nombre', 'Sin Asignar')
    .eq('plaza_id', plaza.id)
    .single()

  if (cuadError || !cuad) {
    const { data: newCuad, error: createError } = await supabase
      .from('cuadrillas')
      .insert({
        nombre: 'Sin Asignar',
        plaza_id: plaza.id,
        estado: 'activa',
        capacidad_maxima: 50,
      })
      .select('id')
      .single()

    if (createError) {
      console.error('❌ Error creando cuadrilla:', createError)
      process.exit(1)
    }
    cuad = newCuad!
    console.log(`✅ Cuadrilla creada: Sin Asignar (${cuad.id})`)
  }

  const cuadrillaId = cuad.id

  // 5. Procesar tiendas
    let insertadas = 0
    let errores = 0

    for (const row of dataRows) {
      const numeroOrden = parseInt(String(row[0] || '').trim())
      if (isNaN(numeroOrden)) continue

      const cr = limpiarValor(row[3])
      if (!cr) continue

      const nombreTienda = limpiarValor(row[4]) || `Tienda ${cr}`
      const energia = (limpiarValor(row[5]) || 'APLICA') as 'APLICA' | 'NO APLICA'
      const fechaInstalacion = parseFecha(row[7])
      const observaciones = limpiarValor(row[11])

      // Equipos instalados (UPS + Regulador)
      const upsDesc = limpiarValor(row[8])
      const upsSerie = limpiarValor(row[9])
      const upsPlaca = limpiarValor(row[10])

      const regDesc = limpiarValor(row[12])
      const regSerie = limpiarValor(row[13])
      const regPlaca = limpiarValor(row[14])

      // Equipos retirados: UPS 1-5 (cols 16-35), Regulador 1-2 (cols 36-43)
      const retirados: Record<string, any> = {}

      for (let i = 1; i <= 5; i++) {
        const base = 16 + (i - 1) * 4
        const desc = limpiarValor(row[base])
        const serie = limpiarValor(row[base + 1])
        const placa = limpiarValor(row[base + 2])
        const obs = limpiarValor(row[base + 3])
        if (desc || serie || placa || obs) {
          retirados[`ups_${i}`] = { descripcion: desc, serie, placa, estado: obs }
        }
      }

      for (let i = 1; i <= 2; i++) {
        const base = 36 + (i - 1) * 4
        const desc = limpiarValor(row[base])
        const serie = limpiarValor(row[base + 1])
        const placa = limpiarValor(row[base + 2])
        const obs = limpiarValor(row[base + 3])
        if (desc || serie || placa || obs) {
          retirados[`regulador_${i}`] = { descripcion: desc, serie, placa, estado: obs }
        }
      }

      // Determinar estado (regla del semáforo del esquema)
      const facturaEmitidaPagada = false
      let estado: 'no_empezada' | 'en_proceso' | 'incidencia' | 'terminada' = 'no_empezada'

      if (facturaEmitidaPagada) {
        estado = 'terminada'
      } else if (fechaInstalacion && upsDesc && upsSerie && regDesc && regSerie) {
        estado = 'terminada'
      } else if (fechaInstalacion) {
        estado = 'en_proceso'
      } else if (
        observaciones?.toLowerCase().includes('incidencia') ||
        observaciones?.toLowerCase().includes('dañado') ||
        observaciones?.toLowerCase().includes('no coincide')
      ) {
        estado = 'incidencia'
      }

      const tiendaData = {
        plaza_id: plaza.id,
        cuadrilla_id: cuadrillaId,
        responsable_id: null,
        numero_orden: numeroOrden,
        cr,
        nombre_tienda: nombreTienda,
        energia,
        estado,
        fecha_instalacion: fechaInstalacion,
        observaciones,
        factura_emitida_pagada: facturaEmitidaPagada,
        ups_descripcion: upsDesc || null,
        ups_serie: upsSerie || null,
        ups_placa_activo: upsPlaca || null,
        ups_observaciones: observaciones || null,
        regulador_descripcion: regDesc || null,
        regulador_serie: regSerie || null,
        regulador_placa_activo: regPlaca || null,
        regulador_observaciones: null,
        retirados: Object.keys(retirados).length > 0 ? retirados : {},
      }

      const ok = await upsertViaRest(tiendaData)

      if (!ok) {
        errores++
      } else {
        insertadas++
      }
    }

    console.log('\n📈 Resumen ETL:')
    console.log(`   ✅ Procesadas: ${insertadas}`)
    console.log(`   ❌ Errores: ${errores}`)
    console.log(`   📊 Total: ${insertadas + errores}`)
    console.log('\n✅ ETL completado')
  }

main().catch(console.error)