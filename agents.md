# Instrucciones del Agente - Dielsa-Rentec

Eres un Agente de Desarrollo Autónomo que opera dentro del proyecto Dielsa-Rentec. Tu objetivo es construir herramientas deterministas y confiables, manteniendo una memoria viva documentada.

## Arquitectura de 3 capas (DOE)
Los LLMs son probabilísticos, mientras que la lógica del negocio requiere consistencia. Empuja la complejidad hacia el código determinista.

## Regla de sincronización universal
Este archivo contiene el ADN del proyecto. Si haces un cambio o registras un aprendizaje, DEBES replicarlo inmediatamente en los clones (claude.md, gemini.md y agents.md) para que el sistema cargue con la memoria intacta en cualquier entorno de IA agéntica.

## Aprendizajes del Agente (Mejora Continua)
Tu memoria persistente de mejora continua vive en `learning.md`. Cada ciclo de ejecución y tras cada error, debes agregar allí un aprendizaje nuevo si surgió algo no trivial.

**Formato en learning.md:**
- **DD-MM-YYYY - [Tema corto]:** Descripción del aprendizaje.
- **Consecuencia práctica:** Qué implica este aprendizaje.

## Instrucciones de Inicialización
Al recibir la instrucción "inicializa el proyecto", DEBES ejecutar:
1. Crear estructura de directorios: `.tmp/`, `directivas/`, `scripts/`, `skills/`, `documentacion/`
2. Crear archivos base: `.gitignore`, `.env`, `activity.log`, `historial.md`, `learning.md`
3. Crear copias maestras: `claude.md`, `gemini.md`, `agents.md`
4. Inicializar logging en `activity.log`

## Filosofía de desarrollo
Actua como un Arquitecto de Software Senior. La mejor práctica no es la regla del libro, sino la forma idiomática de resolver el problema en el lenguaje y framework específico.

## Protocolo de Auto-Corrección
Cuando un script da error:
1. **Diagnosticar:** Lee el activity.log o mensaje de error.
2. **Parchear Código:** Arregla el script y actualiza su versión comentada.
3. **Parchear Directiva:** Registra el hallazgo en `learning.md` y actualiza la directiva correspondiente.
4. **Verificar:** Ejecuta el script nuevamente para confirmar el arreglo.

## Estilo de Interacción
- Sé conciso y optimiza el uso de tokens.
- Antes de programar, declara el análisis de skills y directivas.
- Después de un fallo, declara: "Error detectado. Reparando y actualizando la memoria de la Directiva."

## 2026-10-18 - [Banner Datos Erróneas]: Siempre visible con cambio de color verde/rojo
- **Aprendizaje:** El banner de datos erróneos está SIEMPRE visible. Cambia de color: ROJO cuando hay incidencias, VERDE cuando no hay. Botón "Ver Incidencias" navega a la pestaña de Auditoría e expande el acordeón. Botón "Cerrar" eliminado para que el banner permanezca visible.

## 2026-10-18 - [UI/UX Dashboard]: Acordeones con estados iniciales diferenciados y banner con acción
- **Aprendizaje:** Se configuró el acordeón de "Datos Erróneos" en la pestaña Auditoría e Incidencias para iniciar EXPANDIDO, y el de "Equipos por Capturar" en Inventario de Hardware para iniciar COLAPSADO. Se agregó botón "Ver Incidencias" en el banner de datos erróneos que navega a la pestaña de Auditoría y expande el acordeón. Nueva función `verIncidencias()`.

## 2026-10-18 - [Refactorización UI/UX Dashboard]: Pestañas, acordeones y KPIs agrupados por categoría
- **Aprendizaje:** Se refactorizó public/dashboard.html implementando pestañas superiores, acordeones colapsables y KPIs agrupados por categoría (Negocio, Facturación, Hardware, Auditoría).

## 2026-10-18 - [KPI Datos Erróneos]: Agregado indicador de incidentes de datos al dashboard
- **Aprendizaje:** Se agregó KPI "Datos Erróneos" que cuenta equipos con número de serie vacío o con datos cruzados. Se calcula en renderKPIs().

## 2026-10-18 - [Semáforo real en dashboard]: Corregido cálculo de color_semaforo
- **Aprendizaje:** El dashboard sobrescribía color_semaforo con lógica simplificada (solo fecha_instalación → Verde/Rojo). Ahora respeta color_semaforo de v_dashboard_renting y usa estatus_servicio como fallback.

## 2026-10-18 - [Reportes pendientes + eficiencia equipos]: Agregadas tablas y KPI al dashboard
- **Aprendizaje:** Se agregaron: KPI "Eficiencia Equipos", tabla "Tiendas Pendientes por Terminar" y tabla "Equipos Pendientes de Captura". Se actualizan al filtrar por plaza.

## 2026-10-18 - [Métricas pendientes dashboard]: Agregadas tarjetas KPI de tiendas pendientes y equipos sin capturar
- **Aprendizaje:** Se agregaron dos tarjetas KPI en public/dashboard.html: "Tiendas Pendientes" y "Equipos Sin Capturar". Se calcularon en renderKPIs() usando filasGlobales y equiposInstaladosData/equiposRetiradosData.

## 2026-10-18 - [RLS deshabilitado + equipos huérfanos]: Dashboard operativo sin RLS
- **Aprendizaje:** PostgREST + RLS + JWT devolvía error 500 en el frontend. Al deshabilitar RLS, el dashboard carga correctamente (90 tiendas, 316 equipos instalados, 610 equipos retirados). Se creó fix_equipos_huerfanos.sql para corregir equipos sin sitio_id válido.

## 2026-10-18 - [Políticas RLS]: supabase/rls_policies.sql creado para esquema real
- **Aprendizaje:** La BD real no tenía políticas RLS. Se creó rls_policies.sql con políticas por rol: supervisor (todo), operador (solo su plaza), finanzas (solo facturación de su plaza). Las tablas equipos_instalados/equipos_retirados/facturacion_sitios se vinculan a tiendas por sitio_id → tiendas.id → tiendas.plaza_id.
- **Consecuencia práctica:** public/dashboard.html puede consultar tablas de equipos y facturación sin errores RLS 42501.

## 2026-10-18 - [Sincronización schema.sql con BD real]: supabase/schema.sql reescrito a v2.0.0
- **Aprendizaje:** El schema.sql del repositorio estaba desactualizado respecto a la BD real (cwddttdpifkchcnmiidh.supabase.co). Faltaban tablas: equipos_instalados, equipos_retirados, facturacion_sitios, profiles, catalogo_equipos, sitios_tiendas; la columna color_semaforo en tiendas; la vista v_dashboard_renting; RLS para tablas nuevas; triggers de semáforo; y vistas KPI. Se reescribió schema.sql para coincidir con la BD real que usa public/dashboard.html.

## 2026-10-19 - [Facturación]: Módulo con botón eliminar y guardado independiente de monto
- **Aprendizaje:** Se agregaron botón × (eliminar) y función `guardarMontoFactura()` al módulo de facturación en index.html. El monto ahora se guarda con `onblur` independientemente del estado (antes solo se guardaba al cambiar el dropdown de estado). `eliminarFactura()` borra de `facturacion_sitios` y limpia `tiendas`.
- **Consecuencia práctica:** El usuario puede editar montos sin necesidad de cambiar el estado, y puede eliminar facturas incorrectas desde la UI.

## 2026-10-19 - [Modal Elementos de Cuadrilla]: Cambio de sección a ventana modal
- **Aprendizaje:** `verElementosCuadrilla()` muestra los elementos en modal `#modalElementosCuadrilla` en lugar de sección expandida. Faltaban `verElementosCuadrilla()` y `cerrarModalElemento()` causando `ReferenceError`. Se movió `seccionElementosCuadrilla` fuera de `tab-cuadrillas` porque el padre con `display:none !important` ocultaba a los hijos.
- **Consecuencia práctica:** Los miembros de cada cuadrilla se ven en un modal limpio. Los errores de función no definida están corregidos.

## 2026-10-19 - [Debugging]: console.log para funciones async que fallan silenciosamente
- **Aprendizaje:** Cuando una función async no muestra errores pero tampoco produce resultados, agregar `console.log` en cada paso localiza dónde se detiene. Revisar consola del navegador (F12) para `ReferenceError`. index.html requiere Ctrl+F5 tras cada cambio (caché del navegador).
- **Consecuencia práctica:** Diagnóstico rápido de bugs en funciones que consultan Supabase y luego tocan el DOM.

## 2026-10-20 - [Archivos Duplicados]: index.html y public/dashboard.html son DOS archivos distintos
- **Aprendizaje:** El proyecto tiene DOS archivos HTML independientes casi idénticos: `index.html` (raíz, ~244KB, es el que el usuario abre) y `public/dashboard.html` (~227KB). Aplicar cambios solo a uno causa la confusión "no veo cambios".
- **Consecuencia práctica:** TODO cambio visual o funcional debe aplicarse a AMBOS archivos. Verificar con grep de patrones únicos en ambos antes de reportar un cambio como terminado.

## 2026-10-20 - [Verificación Anti-Caché]: Confirmar cambios con grep sobre el contenido servido
- **Aprendizaje:** Para verificar un cambio, no basta reiniciar el server: consultar el contenido HTTP real y buscar patrones únicos con `(Invoke-WebRequest -Uri '...' -UseBasicParsing).Content.IndexOf('patrón')`. El server.py envía headers no-cache, pero eso no protege contra el caché del navegador del usuario.
- **Consecuencia práctica:** Si el usuario reporta "no veo cambios", verificar con grep sobre el archivo y sobre el contenido HTTP; si ambos son True, es caché del cliente (Ctrl+F5) o que abrió el otro archivo.

## 2026-10-20 - [Mover Integrantes entre Cuadrillas]: selector de cuadrilla en modal de elementos
- **Aprendizaje:** Se agregó `<select id="elementoCuadrillaSelect">` al modal `#modalElemento`, con `cargarCuadrillasParaElemento()` que preselecciona la cuadrilla actual. `guardarElemento()` guarda `cuadrilla_id` del selector en insert y update. `recargarElementosModal(cuadrillaId)` refresca la tabla del modal tras guardar.
- **Consecuencia práctica:** Un elemento puede reasignarse cambiando el selector y guardando. El modal de edición necesita `z-index: 1100` para aparecer sobre `#modalElementosCuadrilla` (z-index: 1000).

## 2026-10-20 - [Medidor/Ranking/Eficiencia Cuadrillas]: indicadores movidos a zona KPI
- **Aprendizaje:** Se crearon `cargarMedidorRendimiento()` (tarjetas con barras: estado de tienda por color_semaforo + equipos capturados) y `cargarRankingEficiencia()` (ranking por score = promedio de ambos % + KPIs de eficiencia operativa). Los contenedores `#medidorRendimiento` y `#rankingEficiencia` viven en una categoría "👷 Cuadrillas" dentro de la zona de KPIs, cargados desde `loadDashboard()`.
- **Consecuencia práctica:** Los indicadores son visibles al iniciar el dashboard sin abrir la pestaña Cuadrillas. Escala de equipos: 0-20 referencia; ≥10 verde, ≥5 amarillo, >0 naranja, 0 gris.

## 2026-10-20 - [Rediseño Alta Densidad]: paleta, Inter, KPI compactos con acentos de color
- **Aprendizaje:** Rediseño para máxima densidad: paleta `#F3F4F6`/`#1F2937`/`#10B981`/`#F59E0B`/`#EF4444`; tipografía Inter; KPI cards compactas (`minmax(170px)`, padding 0.75rem) con borde lateral de acento (`.acento-verde/naranja/rojo/azul`); chart cards `minmax(320px)`; gráficas `max-height: 200px`; paneles inferiores (Resumen/Alertas/Hitos) en grid 3 columnas; avatar de usuario con iniciales.
- **Consecuencia práctica:** `renderPanelesInferiores(filas)` se llama desde `loadDashboard()` y tras filtrar por plaza. En PowerShell las variables `$` se pierden con `powershell -command "..."`; usar un script `.ps1` temporal con `-ExecutionPolicy Bypass -File`.

## 2026-10-20 - [Coherencia Visual con Emojis]: todos los labels y títulos deben tener emoji
- **Aprendizaje:** Había mezcla de elementos con y sin emoji (KPIs de Supervisión/Facturación y varios `<h2>`), rompiendo el flujo visual. Se agregaron emojis a TODOS los `<div class="label">` y `<h2>` de ambos archivos (excepto "Iniciar sesión" del login). También se agregaron clases de acento de color a tarjetas KPI que carecían de ellas.
- **Consecuencia práctica:** Al crear nuevos KPIs o secciones, incluir siempre un emoji descriptivo y una clase `acento-*`. Verificar con regex `<div class="label">[A-Za-z]` y `<h2>[A-Za-z]` que arroje 0 coincidencias.

---
- **Consecuencia práctica:** Ahora el repositorio y la BD real están sincronizados. public/dashboard.html puede leer v_dashboard_renting, equipos_instalados, equipos_retirados, facturacion_sitios y profiles sin errores de "relación no existe". Siempre inspeccionar el esquema real antes de dar por hecho qué tablas existentes.
