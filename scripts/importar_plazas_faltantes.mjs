import { createClient } from '@supabase/supabase-js';
import XLSX from 'xlsx';
import fs from 'fs';

// ============================================================================
// SCRIPT: Crear plazas faltantes de Veracruz e importar tiendas del cronograma
// Plazas: Boca Del Rio (83), Cordoba (90), Xalapa (90)
// ============================================================================

function cargarEnv() {
  const envPath = 'C:\\Proyectos\\Dielsa-Rentec\\.env';
  if (!fs.existsSync(envPath)) {
    console.error('❌ No se encontró .env');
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
const SUPABASE_SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Faltan credenciales de Supabase (NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY)');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const EXCEL_PATH = 'C:/Proyectos/Dielsa-Rentec/fuentes/Cronograma TiendasEnergía2026_DIELSA.xlsx';

function excelSerialToDate(serial) {
  if (!serial && serial !== 0) return null;
  const n = Number(serial);
  if (isNaN(n)) return null;
  const ms = (n - 1) * 86400000;
  const d = new Date(ms);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function mapearHistorico(valor) {
  if (!valor || String(valor).trim() === '') return null;
  const v = String(valor).trim().toUpperCase();
  const validos = ['VIGENTE', 'REEMPLAZADA', 'SOBRANTE', 'SIN ACCESO', 'REEMPLAZO TÉCNICO', 'IMPLEMENTADA', 'YA INSTALADA', 'REMODELACIÓN'];
  return validos.includes(v) ? v : v;
}

function extraerTiendasPlazas() {
  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets['DIELSA'];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const plazasObjetivo = ['Boca Del Rio', 'Cordoba', 'Xalapa'];
  const tiendas = [];

  let filaHeader = null;
  rows.forEach((r, i) => {
    if (r[9] === 'CR' && r[10] === 'Nombre de Tienda') { filaHeader = i; return; }
    if (filaHeader === null || i <= filaHeader) return;

    const cr = r[9];
    const plaza = r[3];
    if (!cr || !plaza) return;
    if (!plazasObjetivo.includes(plaza)) return;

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
  console.log('🚀 Iniciando creación de plazas e importación de tiendas...\n');

  // 1. Verificar columnas del cronograma
  const { data: testCols, error: errCols } = await supabase
    .from('tiendas')
    .select('calle, latitud, historico_estado')
    .limit(1);
  if (errCols) {
    console.error(`❌ Columnas del cronograma NO existen: ${errCols.message}`);
    console.log('📋 Ejecutar primero: supabase/add_campos_tiendas_excel.sql en Supabase SQL Editor');
    process.exit(1);
  }
  console.log('✅ Columnas del cronograma verificadas');

  // 2. Listar plazas existentes
  const { data: plazasExistentes, error: errPlazas } = await supabase
    .from('plazas')
    .select('id, nombre, region, localidad_id')
    .order('nombre');

  if (errPlazas) {
    console.error('❌ Error obteniendo plazas:', errPlazas.message);
    process.exit(1);
  }

  const nombresExistentes = new Set((plazasExistentes || []).map(p => p.nombre));
  console.log(`📍 Plazas existentes (${plazasExistentes?.length || 0}):`);
  (plazasExistentes || []).forEach(p => console.log(`   - "${p.nombre}" (region: ${p.region})`));

  // 3. Crear plazas faltantes
  const plazasFaltantes = ['Boca Del Rio', 'Cordoba', 'Xalapa']
    .filter(p => !nombresExistentes.has(p));

  if (plazasFaltantes.length > 0) {
    console.log(`\n➕ Creando ${plazasFaltantes.length} plaza(s) faltante(s)...`);
    for (const nombrePlaza of plazasFaltantes) {
      const { data, error } = await supabase
        .from('plazas')
        .insert([{
          nombre: nombrePlaza,
          region: 'Veracruz',
          estado: 'en_progreso',
          fecha_inicio: '2026-01-15',
        }])
        .select('id, nombre');

      if (error) {
        console.error(`   ❌ Error creando "${nombrePlaza}": ${error.message}`);
      } else {
        console.log(`   ✅ Creada "${nombrePlaza}" (id: ${data[0].id})`);
      }
    }
  } else {
    console.log('\n✅ Todas las plazas ya existen');
  }

  // 4. Volver a obtener plazas para tener los IDs
  const { data: plazas, error: errPlazas2 } = await supabase
    .from('plazas')
    .select('id, nombre')
    .in('nombre', ['Boca Del Rio', 'Cordoba', 'Xalapa']);

  if (errPlazas2) {
    console.error('❌ Error obteniendo plazas:', errPlazas2.message);
    process.exit(1);
  }

  const plazaMap = {};
  (plazas || []).forEach(p => { plazaMap[p.nombre] = p.id; });

  if (Object.keys(plazaMap).length !== 3) {
    console.error('❌ No se encontraron las 3 plazas objetivo:', Object.keys(plazaMap));
    process.exit(1);
  }

  console.log('\n📋 Plazas confirmadas:');
  Object.entries(plazaMap).forEach(([nombre, id]) => console.log(`   ${nombre}: ${id}`));

  // 5. Extraer tiendas del Excel
  const tiendasExcel = extraerTiendasPlazas();
  console.log(`\n📊 Tiendas en Excel para estas plazas: ${tiendasExcel.length}`);
  const porPlaza = {};
  tiendasExcel.forEach(t => { porPlaza[t.plaza] = (porPlaza[t.plaza]||0)+1; });
  console.log('   ', porPlaza);

  // 6. Obtener tiendas existentes para mapear CR
  const { data: tiendasBD, error: errTiendas } = await supabase
    .from('tiendas')
    .select('id, cr, plaza_id, numero_orden, nombre_tienda');

  if (errTiendas) {
    console.error('❌ Error obteniendo tiendas existentes:', errTiendas.message);
    process.exit(1);
  }

  const crMap = {};
  (tiendasBD || []).forEach(t => {
    crMap[(t.cr || '').trim().toUpperCase()] = {
      id: t.id,
      plaza_id: t.plaza_id,
      numero_orden: t.numero_orden,
      nombre_tienda: t.nombre_tienda,
    };
  });
  console.log(`🏪 Tiendas existentes en BD: ${tiendasBD?.length || 0}`);

  // 7. Importar/actualizar tiendas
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
      if (existente.plaza_id !== plazaId) {
        detalles.push({ cr: tienda.cr, plaza: tienda.plaza, accion: 'ERROR', motivo: `Plaza mismatch` });
        errores++;
        continue;
      }
      const { error } = await supabase
        .from('tiendas')
        .update(datos)
        .eq('id', existente.id);

      if (error) {
        detalles.push({ cr: tienda.cr, plaza: tienda.plaza, accion: 'ERROR', motivo: error.message });
        errores++;
      } else {
        actualizadas++;
        detalles.push({ cr: tienda.cr, plaza: tienda.plaza, accion: 'ACTUALIZADA', nombre: tienda.nombre_tienda });
      }
    } else {
      // Calcular siguiente numero_orden para esta plaza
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
          energia: null,
          ...datos,
        }])
        .select('id, cr');

      if (error) {
        detalles.push({ cr: tienda.cr, plaza: tienda.plaza, accion: 'ERROR', motivo: error.message });
        errores++;
      } else {
        insertadas++;
        crMap[tienda.cr] = { id: data[0].id, plaza_id: plazaId, numero_orden: maxOrden + 1, nombre_tienda: tienda.nombre_tienda };
        detalles.push({ cr: tienda.cr, plaza: tienda.plaza, accion: 'INSERTADA', nombre: tienda.nombre_tienda });
      }
    }
  }

  // 8. Resumen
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
      console.log(`   ${d.cr} (${d.plaza}): ${d.motivo}`);
    });
  }

  const detallePath = 'C:/Proyectos/Dielsa-Rentec/.tmp/importacion_plazas_faltantes_detalle.json';
  fs.writeFileSync(detallePath, JSON.stringify({
    fecha: new Date().toISOString(),
    plazasCreadas: plazasFaltantes,
    total: tiendasExcel.length,
    actualizadas,
    insertadas,
    errores,
    porPlaza,
    detalles,
  }, null, 2));
  console.log(`\n💾 Detalle guardado en: ${detallePath}`);
  console.log('\n✅ Importación completada.');
}

main().catch(err => {
  console.error('❌ Error fatal:', err);
  process.exit(1);
});
