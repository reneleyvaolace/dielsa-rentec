import { createClient } from '@supabase/supabase-js';
import XLSX from 'xlsx';
import fs from 'fs';

// ============================================================================
// SCRIPT DE IMPORTACIÓN DE TIENDAS DESDE CRONOGRAMA EXCEL
// Archivo: fuentes/Cronograma TiendasEnergía2026_DIELSA.xlsx (hoja DIELSA)
// Mapea el campo "Historico" -> historico_estado y los campos geográficos/dirección
// ============================================================================

// Cargar credenciales desde .env
function cargarEnv() {
  const envPath = 'C:\\Proyectos\\Dielsa-Rentec\\.env';
  if (!fs.existsSync(envPath)) {
    console.error('❌ No se encontró .env en C:\\Proyectos\\Dielsa-Rentec\\.env');
    process.exit(1);
  }
  const env = fs.readFileSync(envPath, 'utf-8');
  const vars = {};
  env.split('\n').forEach(line => {
    const match = line.match(/^([^#\s][^=]*)=(.*)$/);
    if (match) vars[match[1].trim()] = match[2].trim();
  });
  return vars;
}

const env = cargarEnv();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Faltan credenciales de Supabase en .env');
  process.exit(1);
}

// Usar service_role_key si está disponible (acceso total, bypass RLS)
const API_KEY = SUPABASE_SERVICE_KEY || SUPABASE_KEY;
console.log(`🔑 Usando clave: ${SUPABASE_SERVICE_KEY ? 'SERVICE_ROLE' : 'ANON'}`);

const supabase = createClient(SUPABASE_URL, API_KEY);

// Ruta del Excel
const EXCEL_PATH = 'C:/Proyectos/Dielsa-Rentec/fuentes/Cronograma TiendasEnergía2026_DIELSA.xlsx';

// Convertir número serial de Excel a fecha ISO (YYYY-MM-DD)
function excelSerialToDate(serial) {
  if (!serial && serial !== 0) return null;
  const n = Number(serial);
  if (isNaN(n)) return null;
  // Excel serial: 1 = 1899-12-30 (ajuste por bug de 1900)
  const ms = (n - 1) * 86400000;
  const d = new Date(ms);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

// Mapear valor de Historico del Excel a historico_estado
function mapearHistorico(valor) {
  if (!valor || String(valor).trim() === '') return null;
  const v = String(valor).trim().toUpperCase();
  const validos = ['VIGENTE', 'REEMPLAZADA', 'SOBRANTE', 'SIN ACCESO', 'REEMPLAZO TÉCNICO', 'IMPLEMENTADA', 'YA INSTALADA', 'REMODELACIÓN'];
  if (validos.includes(v)) return v;
  return v; // Guardar tal cual si no está en la lista
}

// Extraer tiendas de Veracruz del Excel
function extraerTiendasVeracruz() {
  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets['DIELSA'];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  // Columnas por índice (header fila 0):
  // 0: Historico, 1: Proveedor, 2: Región, 3: Plaza, 4: Scouting, 5: Fecha,
  // 6: Instalacion, 7: Fecha, 8: Comentarios, 9: CR, 10: Nombre de Tienda,
  // 11: Latitud, 12: Longitud, 13: Calle, 14: Numero, 15: Entre Calles,
  // 16: Estado, 17: Ciudad, 18: Colonia, 19: CP, 20: Localidad/Oficina,
  // 21: Ubicación, 22: MY MAPS

  const tiendas = [];
  let filaHeader = null;

  rows.forEach((r, i) => {
    // Detectar fila de encabezado
    if (r[9] === 'CR' && r[10] === 'Nombre de Tienda') {
      filaHeader = i;
      return;
    }
    if (filaHeader === null || i <= filaHeader) return;

    const cr = r[9];
    const plaza = r[3];
    if (!cr || !plaza) return;

    // Solo Poza Rica y Coatzacoalcos (plazas del proyecto)
    if (plaza !== 'Poza Rica' && plaza !== 'Coatzacoalcos') return;

    tiendas.push({
      fila: i,
      plaza: plaza.trim(),
      cr: String(cr).trim().toUpperCase(),
      nombre_tienda: String(r[10] || '').trim(),
      historico_estado: mapearHistorico(r[0]),
      scouting: String(r[4] || '').trim() || null,
      fecha_cronograma: excelSerialToDate(r[5]),
      comentarios_cronograma: String(r[8] || '').trim() || null,
      latitud: r[11] !== '' && r[11] !== null ? Number(r[11]) : null,
      longitud: r[12] !== '' && r[12] !== null ? Number(r[12]) : null,
      calle: String(r[13] || '').trim() || null,
      numero_exterior: String(r[14] || '').trim() || null,
      entre_callas: String(r[15] || '').trim() || null,
      ciudad: String(r[17] || '').trim() || null,
      colonia: String(r[18] || '').trim() || null,
      cp: String(r[19] || '').trim() || null,
      my_maps_url: String(r[22] || '').trim() || null,
    });
  });

  return tiendas;
}

async function main() {
  console.log('🚀 Iniciando importación de tiendas desde Cronograma Excel...\n');

  // 1. Obtener plazas existentes
  const { data: plazas, error: errPlazas } = await supabase
    .from('plazas')
    .select('id, nombre')
    .in('nombre', ['Poza Rica', 'Coatzacoalcos']);

  if (errPlazas) {
    console.error('❌ Error obteniendo plazas:', errPlazas.message);
    process.exit(1);
  }

  const plazaMap = {};
  (plazas || []).forEach(p => { plazaMap[p.nombre] = p.id; });

  console.log(`📍 Todas las plazas en BD (${plazas?.length || 0}):`);
  (plazas || []).forEach(p => console.log(`   - "${p.nombre}" (id: ${p.id})`));

  if (!plazaMap['Poza Rica'] || !plazaMap['Coatzacoalcos']) {
    console.error('❌ No se encontraron ambas plazas (Poza Rica, Coatzacoalcos) en la BD.');
    console.log('Plazas encontradas:', Object.keys(plazaMap));
    process.exit(1);
  }

  console.log(`\n✅ Plazas confirmadas:`);
  console.log(`   Poza Rica: ${plazaMap['Poza Rica']}`);
  console.log(`   Coatzacoalcos: ${plazaMap['Coatzacoalcos']}`);

  // 2. Verificar que las columnas del cronograma existan en la tabla tiendas
  console.log('\n🔍 Verificando columnas del cronograma en tabla tiendas...');
  const { data: testCols, error: errCols } = await supabase
    .from('tiendas')
    .select('calle, latitud, historico_estado')
    .limit(1);

  if (errCols) {
    console.error(`❌ Las columnas del cronograma NO existen en la BD: ${errCols.message}`);
    console.log('\n📋 PASO REQUERIDO: Ejecutar la migración en Supabase SQL Editor:');
    console.log('   Archivo: supabase/add_campos_tiendas_excel.sql');
    console.log('\n   Luego vuelve a ejecutar este script de importación.');
    process.exit(1);
  }
  console.log('✅ Columnas del cronograma encontradas en la BD.');

  // 2b. Obtener tiendas existentes para mapear CR -> {id, plaza_id}
  const { data: tiendasExistentes, error: errTiendas } = await supabase
    .from('tiendas')
    .select('id, cr, plaza_id, numero_orden, nombre_tienda');

  if (errTiendas) {
    console.error('❌ Error obteniendo tiendas existentes:', errTiendas.message);
    process.exit(1);
  }

  const crMap = {};
  (tiendasExistentes || []).forEach(t => {
    crMap[(t.cr || '').trim().toUpperCase()] = {
      id: t.id,
      plaza_id: t.plaza_id,
      numero_orden: t.numero_orden,
      nombre_tienda: t.nombre_tienda,
    };
  });

  console.log(`🏪 Tiendas existentes en BD: ${tiendasExistentes?.length || 0}`);

  // 3. Extraer tiendas de Veracruz del Excel
  const tiendasExcel = extraerTiendasVeracruz();
  console.log(`📊 Tiendas de Veracruz en Excel: ${tiendasExcel.length}`);

  // 4. Procesar cada tienda: actualizar existente o insertar nueva
  let actualizadas = 0;
  let insertadas = 0;
  let errores = 0;
  const detalles = [];

  for (const tienda of tiendasExcel) {
    const plazaId = plazaMap[tienda.plaza];
    const existente = crMap[tienda.cr];

    const datos = {
      latitud: tienda.latitud,
      longitud: tienda.longitud,
      calle: tienda.calle,
      numero_exterior: tienda.numero_exterior,
      entre_callas: tienda.entre_callas,
      colonia: tienda.colonia,
      cp: tienda.cp,
      scouting: tienda.scouting,
      fecha_cronograma: tienda.fecha_cronograma,
      historico_estado: tienda.historico_estado,
      comentarios_cronograma: tienda.comentarios_cronograma,
      my_maps_url: tienda.my_maps_url,
    };

    if (existente) {
      // Actualizar tienda existente por id
      if (existente.plaza_id !== plazaId) {
        detalles.push({ cr: tienda.cr, accion: 'ERROR', motivo: `Plaza mismatch: BD tiene plaza_id ${existente.plaza_id}, Excel dice ${tienda.plaza}` });
        errores++;
        continue;
      }
      const { error } = await supabase
        .from('tiendas')
        .update(datos)
        .eq('id', existente.id);

      if (error) {
        detalles.push({ cr: tienda.cr, accion: 'ERROR', motivo: error.message });
        errores++;
      } else {
        actualizadas++;
        detalles.push({ cr: tienda.cr, accion: 'ACTUALIZADA', nombre: tienda.nombre_tienda });
      }
    } else {
      // Insertar nueva tienda
      // Buscar el siguiente numero_orden para esta plaza
      const tiendasPlaza = Object.values(crMap).filter(t => t.plaza_id === plazaId);
      const maxOrden = tiendasPlaza.length > 0
        ? Math.max(...tiendasPlaza.map(t => t.numero_orden || 0))
        : 0;

      const { data, error } = await supabase
        .from('tiendas')
        .insert([{
          plaza_id: plazaId,
          numero_orden: maxOrden + 1,
          cr: tienda.cr,
          nombre_tienda: tienda.nombre_tienda,
          ...datos,
        }])
        .select('id, cr');

      if (error) {
        detalles.push({ cr: tienda.cr, accion: 'ERROR', motivo: error.message });
        errores++;
      } else {
        insertadas++;
        crMap[tienda.cr] = { id: data[0].id, plaza_id: plazaId, numero_orden: maxOrden + 1, nombre_tienda: tienda.nombre_tienda };
        detalles.push({ cr: tienda.cr, accion: 'INSERTADA', nombre: tienda.nombre_tienda });
      }
    }
  }

  // 5. Resumen
  console.log('\n========================================');
  console.log('📋 RESUMEN DE IMPORTACIÓN');
  console.log('========================================');
  console.log(`✅ Actualizadas: ${actualizadas}`);
  console.log(`✅ Insertadas: ${insertadas}`);
  console.log(`❌ Errores: ${errores}`);
  console.log(`📊 Total procesadas: ${tiendasExcel.length}`);

  if (errores > 0) {
    console.log('\n⚠️  ERRORES:');
    detalles.filter(d => d.accion === 'ERROR').forEach(d => {
      console.log(`   ${d.cr}: ${d.motivo}`);
    });
  }

  // Guardar detalle en archivo
  const detallePath = 'C:/Proyectos/Dielsa-Rentec/.tmp/importacion_tiendas_detalle.json';
  fs.writeFileSync(detallePath, JSON.stringify({
    fecha: new Date().toISOString(),
    total: tiendasExcel.length,
    actualizadas,
    insertadas,
    errores,
    detalles,
  }, null, 2));
  console.log(`\n💾 Detalle guardado en: ${detallePath}`);

  console.log('\n✅ Importación completada.');
}

main().catch(err => {
  console.error('❌ Error fatal:', err);
  process.exit(1);
});
