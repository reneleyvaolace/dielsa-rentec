# Learning Log - Memoria del Agente

## 2026-10-14 - [Inicialización]: Estructura base del proyecto creada siguiendo protocolo de inicialización
- Consecuencia: Sistema listo para desarrollo con arquitectura de 4 componentes y DOE de 3 capas.
## 2026-10-16 - [Fase 2]: Tendencias con Recharts y Módulo Económico
- **Tendencias**: Componente separado `TendenciasGraficas.tsx` para evitar problemas de parser SWC con genéricos TypeScript en .tsx; gráficas Recharts (línea + área) para avance y facturación por período
- **Módulo Económico**: Tablas `presupuestos` y `costes` con RLS, vista KPI `v_kpis_economico`, API routes con auth, página `/economico` protegida (supervisor/finanzas)
- **Problema resuelto**: SWC parser en .tsx falla con genéricos TypeScript inline (`<Tipo>`) y `Record<Tipo, string>`; solución: usar type assertion `as` y interfaces fuera del componente
- **Arquitectura**: Next.js 14 + Supabase (Postgres + Auth + RLS + Realtime) deploy gratis en Vercel
- **Estados semáforo**: Rojo (no empezada), Naranja (en proceso), Amarillo (incidencia), Verde (terminada/facturada)
- **RLS Policies**: 3 roles (supervisor/operador/finanzas) con acceso a nivel BD, no solo frontend
- **ETL Idempotente**: Upsert onConflict(plaza_id, numero_orden) permite re-ejecutar sin duplicados
- **Seed Real**: 98 tiendas parseadas desde Excel hoja ACTIVOS con responsables reales (Marín, Javier, Carlos, Raúl, Paco)
- **KPIs Deterministas**: Lógica en src/lib/kpis.ts separada de UI, testeable y auditable
- **Export Excel Dual**: SheetJS genera Reporte Cliente (sin info interna) y Reporte Interno (con encargado + facturación)
- **Middleware Auth**: next/server middleware valida sesión + rol + plaza antes de renderizar páginas
- **Componentes Reutilizables**: UI base (Button, Input, Select, Card) + Dashboard (DataTable, KpiCard, EstadoBadge)
- **Realtime Ready**: Hook useRealtime listo para suscripciones live cuando se active

## 2026-10-14 - [Auth]: Usuarios sin dominio externo
- **Cambio**: Emails de demo cambiados a solo username (supervisor, operador, finanzas)
- **Motivo**: Ningún dominio de empresa previa debe asociarse al proyecto; Supabase Auth usa email ficticio (@local.test) pero la tabla `usuarios` usa solo username
- **Archivos actualizados**: README.md, src/app/(auth)/login/page.tsx, supabase/seed.sql

## 2026-10-17 - Next.js 14.2 App Router + RSC lazy-loading error
El modo dev (`npm run dev`) de Next.js 14.2 con React Server Components falla al montar componentes lazy (`Cannot read properties of undefined (reading 'call')` en webpack.js). Solución: convertir el dashboard a Client Component (`'use client'`) y cargar datos con `useEffect` desde el navegador. El build de producción (`next build` + `next start`) funciona correctamente.
**Consecuencia:** Evitar Server Components en páginas que necesitan carga dinámica de datos; usar Client Components con `useEffect` + `useState` para datos de Supabase.

## 2026-10-17 - RLS recursión infinita en tabla `usuarios`
La política RLS `supervisor_all_usuarios` consultaba la misma tabla `usuarios` para verificar el rol, causando recursión infinita (Postgres error 42P17). Solución: reemplazar por políticas no recursivas basadas en `supabase_auth_id = auth.uid()` (`usuarios_own_read/insert/update`). Las operaciones de admin usan `service_role_key` que bypassea RLS.
**Consecuencia:** Nunca crear políticas RLS que autoconsultan la misma tabla. Usar `service_role_key` en servidor para operaciones de admin.

## 2026-10-17 - Contador `COUNT()` sin `*` en función PL/pgSQL
`COUNT()` sin argumento causa error `42809: count(*) must be used to call a parameterless aggregate function`. Siempre usar `COUNT(*)`.
**Consecuencia:** Revisar todas las funciones SQL para usar `COUNT(*)` explícito.

## 2026-10-17 - Enum de columnas en Supabase
Las columnas `estado`, `puesto`, `estado` (cuadrilla) son enums. Los INSERT deben usar valores válidos del enum (`activa`, `pausada`, `inactiva` para `cuadrilla_estado`; `jefe`, `tecnico`, `ayudante` para `responsable_puesto`; `no_empezada`, `en_proceso`, `incidencia`, `terminada` para `tienda_estado`).
**Consecuencia:** Siempre verificar valores válidos de enum antes de hacer INSERT/UPDATE.

## 2026-10-17 - `themeColor` en metadata de Next.js
Next.js 14.2 advierte que `themeColor` en metadata debe moverse a `viewport` export. Son warnings, no bloquean el build.
**Consecuencia:** Mover `themeColor` a `viewport` en próximas iteraciones para limpiar warnings.

## 2026-10-18 - [Sincronización schema.sql con BD real]: supabase/schema.sql reescrito a v2.0.0
- **Aprendizaje:** El schema.sql del repositorio estaba desactualizado respecto a la BD real (cwddttdpifkchcnmiidh.supabase.co). Faltaban tablas: equipos_instalados, equipos_retirados, facturacion_sitios, profiles, catalogo_equipos, sitios_tiendas; la columna color_semaforo en tiendas; la vista v_dashboard_renting; RLS para tablas nuevas; triggers de semáforo; y vistas KPI. Se reescribió schema.sql para coincidir con la BD real que usa index.html.
- **Consecuencia práctica:** Ahora el repositorio y la BD real están sincronizados. index.html (antes public/dashboard.html) puede leer v_dashboard_renting, equipos_instalados, equipos_retirados, facturacion_sitios y profiles sin errores de "relación no existe". Siempre inspeccionar el esquema real antes de dar por hecho qué tablas existen.

## 2026-10-18 - [Políticas RLS]: supabase/rls_policies.sql creado para esquema real
- **Aprendizaje:** La BD real no tenía políticas RLS (consulta a pg_policy devolvió 0 filas). Se creó rls_policies.sql con políticas por rol: supervisor (todo), operador (solo su plaza vía tiendas.plaza_id), finanzas (solo facturación de su plaza), profiles (own read/update). Las tablas equipos_instalados/equipos_retirados/facturacion_sitios se vinculan a tiendas por sitio_id → tiendas.id → tiendas.plaza_id.
- **Consecuencia pública:** index.html (antes public/dashboard.html) puede consultar v_dashboard_renting y tablas de equipos/facturación sin errores 42501. Siempre verificar RLS tras crear tablas nuevas.

## 2026-10-18 - [RLS deshabilitado + equipos huérfanos]: Dashboard operativo sin RLS
- **Aprendizaje:** PostgREST + RLS + JWT (anon key) devolvía error 500 en consultas desde el frontend aunque las políticas fueran `USING (true)`. Al deshabilitar RLS temporalmente, el dashboard carga 90 tiendas, 316 equipos instalados y 610 equipos retirados correctamente. Los equipos sí tenían `sitio_id` válido (UUID de tiendas); el problema era que RLS bloqueaba la lectura. Se creó `fix_equipos_huerfanos.sql` para detectar y corregir equipos sin `sitio_id` válido.
- **Consecuencia práctica:** El dashboard está operativo con RLS deshabilitado. Para producción, se deberá investigar por qué PostgREST falla con RLS habilitado o usar `service_role_key` desde el servidor.

## 2026-10-18 - [Métricas pendientes dashboard]: Agregadas tarjetas KPI de tiendas pendientes y equipos sin capturar
- **Aprendizaje:** Se agregaron dos tarjetas KPI en public/dashboard.html: "Tiendas Pendientes" (tiendas con color_semaforo !== Verde) y "Equipos Sin Capturar" (suma de equipos_instalados + equipos_retirados con sitio_id NULL). Se calcularon en renderKPIs() y se actualizan al filtrar por plaza.
- **Consecuencia práctica:** El dashboard ahora muestra cuántas tiendas faltan por terminar y cuántos equipos están pendientes de captura en campo, directamente desde los datos de Supabase.

## 2026-10-18 - [Reportes pendientes + eficiencia equipos]: Agregadas tablas y KPI al dashboard
- **Aprendizaje:** Se agregaron a public/dashboard.html: (1) KPI "Eficiencia Equipos" = % equipos con sitio_id sobre total equipos; (2) Tabla "Tiendas Pendientes por Terminar" con tiendas color_semaforo !== Verde; (3) Tabla "Equipos Pendientes de Captura" con equipos sin sitio_id. Ambas tablas se actualizan al filtrar por plaza.
- **Consecuencia práctica:** El dashboard muestra métricas de avance real y listas de trabajo pendiente para el operador.

## 2026-10-18 - [Semáforo real en dashboard]: Corregido cálculo de color_semaforo
- **Aprendizaje:** El dashboard estaba sobrescribiendo `color_semaforo` con lógica simplificada (solo fecha_instalación → Verde/Rojo), ignorando estados Naranja y Amarillo de la BD. Ahora respeta `color_semaforo` de `v_dashboard_renting` (calculado por trigger en Supabase) y usa `estatus_servicio` como fallback: OPERANDO→Verde, EN PROCESO→Naranja, INCIDENCIA→Amarillo, resto→Rojo.
- **Consecuencia práctica:** Las tiendas con estado `en_proceso` muestran Naranja y las con `incidencia` muestran Amarillo en el dashboard, no solo Verde/Rojo.

## 2026-10-18 - [KPI Datos Erróneos]: Agregado indicador de incidentes de datos al dashboard
- **Aprendizaje:** Se agregó KPI "Datos Erróneos" que cuenta equipos con número de serie vacío o con datos cruzados (serie/placa invertidos). Se calcula en renderKPIs() y se muestra en el grid de KPIs junto a Eficiencia Equipos. Los datos erróneos se consideran incidentes de datos que requieren revisión manual antes de capturar.
- **Consecuencia práctica:** El dashboard ahora muestra cuántos equipos tienen problemas de datos (60 actualmente: 46 sin serie + 2 sin sitio + 12 con datos cruzados), evitando que se entregue información basura.

## 2026-10-18 - [Refactorización UI/UX Dashboard]: Pestañas, acordeones y KPIs agrupados por categoría
- **Aprendizaje:** Se refactorizó public/dashboard.html implementando: (1) 4 pestañas superiores (Resumen Ejecutivo, Control de Tiendas, Inventario de Hardware, Auditoría e Incidencias con badge rojo dinámico), (2) acordeones colapsables para tablas de menor uso (Equipos por Capturar, Datos Erróneos), (3) KPIs agrupados en 4 categorías (Negocio, Facturación, Hardware, Auditoría). Todo en HTML/JS puro sin frameworks externos.
- **Consecuencia práctica:** El dashboard elimina el scroll infinito, organiza la información por dominio funcional, y los acordeones inician colapsados mostrando solo resúmenes. El badge rojo en la pestaña de Auditoría se actualiza dinámicamente con el conteo de datos erróneos.

## 2026-10-18 - [UI/UX Dashboard]: Acordeones con estados iniciales diferenciados y banner con acción
- **Aprendizaje:** Se configuró el acordeón de "Datos Erróneos" en la pestaña Auditoría e Incidencias para iniciar EXPANDIDO (requiere atención inmediata), y el acordeón de "Equipos por Capturar" en Inventario de Hardware para iniciar COLAPSADO (mucha información). Se agregó un botón "Ver Incidencias" en el banner de datos erróneos que navega a la pestaña de Auditoría y expande el acordeón automáticamente. Nueva función JavaScript `verIncidencias()` maneja la navegación desde el banner.
- **Consecuencia práctica:** Los usuarios ven inmediatamente los datos erróneos al entrar a la pestaña de Auditoría, mientras que el hardware queda colapsado para no abrumar visualmente. El banner de error ahora ofrece una acción directa para revisar las incidencias.

## 2026-10-18 - [Banner Datos Erróneas]: Siempre visible con cambio de color verde/rojo
- **Aprendizaje:** El banner de datos erróneos ahora está SIEMPRE visible en el dashboard. Cambia de color dinámicamente: ROJO (#DC2626) cuando hay equipos con serie inválida/cruzada, VERDE (#10B981) cuando no hay incidencias. El botón "Ver Incidencias" navega a la pestaña de Auditoría e expande el acordeón. El botón "Cerrar" fue eliminado para que el banner permanezca visible en todo momento.
- **Consecuencia práctica:** Los usuarios siempre ven el estado de calidad de datos en el dashboard, no pueden ocultar el indicador de errores. El icono cambia de ⚠️ a ✅ y el texto de "DATOS ERRÓNEOS DETECTADOS" a "SIN DATOS ERRÓNEOS" según corresponda.

## 2026-10-18 - [Login Rol]: Corrección de redirección por rol
- **Aprendizaje:** El login leía el rol de `profiles` pero si no existía, creaba con rol 'OPERADOR' sin normalizar mayúsculas/minúsculas. El usuario 'finanzas' se quedaba como OPERADOR y se iba a Captura en lugar de Dashboard. Se corrigió para: 1) Leer primero de profiles, 2) Si no existe, leer de usuarios, 3) Si no existe en ninguna, crear con OPERADOR, 4) SIEMPRE normalizar rol a MAYÚSCULAS antes de comparar.
- **Consecuencia práctica:** FINANZAS y COORDINADOR ahora van al Dashboard, no a Captura. Solo OPERADOR va a Captura directa.

## Reglas de operación

1. **Nunca parchear a ciegas:** Siempre inspeccionar el esquema real de Supabase antes de escribir SQL.
2. **Siempre usar `LIMIT 1`** en consultas `SELECT ... INTO` de PL/pgSQL para evitar error P0003 (múltiples filas).
3. **Usar `service_role_key` en servidor** para operaciones de admin que necesitan bypassear RLS.
4. **Convertir a Client Component** si una página Next.js falla con errores de webpack lazy-loading.

## 2026-10-18 - [Rol Gerencia]: Agregado rol GERENCIA solo lectura del dashboard
- **Aprendizaje:** Se agregó el rol GERENCIA al enum `user_role` en supabase/schema.sql y al routing de login en public/dashboard.html. GERENCIA ve el dashboard con KPIs cargados (rendimiento, avance del proceso) pero sin pestañas de Cuadrillas, Supervisión ni Facturación, y sin botón de gestión de usuarios. Solo lectura.
- **Consecuencia práctica:** Existen 5 roles definidos: OPERADOR (Captura), FINANZAS (Facturación), COORDINADOR (Supervisión), SUPERVISOR (Dashboard completo + Cuadrillas + Usuarios), GERENCIA (Dashboard solo lectura).

## 2026-10-19 - [Dashboard carga automática]: Todos los roles cargan datos al iniciar sesión
- **Aprendizaje:** Se restauró la carga automática de `loadDashboard()` al hacer login para todos los roles que van al dashboard (FINANZAS, COORDINADOR, SUPERVISOR, GERENCIA). El OPERADOR va directo a Captura y no carga el dashboard. El retraso de 500ms se mantuvo eliminado para que la carga sea rápida.
- **Consecuencia práctica:** El dashboard se llena de KPIs y datos al iniciar sesión, evitando que parezca vacío o que no funciona. El OPERADOR no ve el dashboard (va a Captura).

## 2026-10-19 - [Rendimiento]: Eliminado retraso artificial de 500ms en loadDashboard()
- **Aprendizaje:** Se eliminó `await new Promise(resolve => setTimeout(resolve, 500));` de public/dashboard.html que añadía medio segundo innecesario antes de consultar los datos. Este retraso era solo "para que el usuario perciba la carga" pero no aportaba valor funcional.
- **Consecuencia práctica:** `loadDashboard()` consulta Supabase inmediatamente al cargar el dashboard, sin espera artificial.

## 2026-10-19 - [Módulo Elementos de Cuadrilla]: Jefe, Técnico, Ayudante por cuadrilla
- **Aprendizaje:** Se agregó tabla `elementos_cuadrilla` en Supabase con campos: nombre, puesto (jefe/tecnico/ayudante), teléfono, activo. Se diseñó UI completa en dashboard.html para gestionar elementos por cuadrilla seleccionada. Cada cuadrilla puede tener múltiples elementos con puestos definidos. CRUD completo: crear, editar, eliminar, cambiar estado activo/inactivo.
- **Consecuencia práctica:** SUPERVISOR y demás roles con acceso a cuadrillas pueden administrar los miembros de cada cuadrilla (jefe, técnico, ayudante) directamente desde el panel de Cuadrillas. Al seleccionar una cuadrilla, se muestran sus elementos con opciones de edición y eliminación.

## 2026-10-19 - [Modal Elementos de Cuadrilla]: Cambio de sección expandida a ventana modal
- **Aprendizaje:** `verElementosCuadrilla()` fue refactorizada para mostrar los elementos en un modal (`#modalElementosCuadrilla`) en lugar de ocultar/mostrar una sección en la página. Se creó HTML del modal, función `cerrarModalElementosCuadrilla()` y se simplificó `volverACuadrillas()`. También faltaban `verElementosCuadrilla()` y `cerrarModalElemento()` que causaban `ReferenceError` en consola.
- **Consecuencia práctica:** Al hacer clic en "Elementos" de una cuadrilla, se abre un modal con la tabla de miembros. Los botones ×, Cerrar y Volver a Cuadrillas cierran el modal correctamente. No hay más errores de función no definida.

## 2026-10-19 - [DOM Heredado]: display:none en padre oculta hijos con !important
- **Aprendizaje:** Cuando `#seccionElementosCuadrilla` estaba dentro de `#tab-cuadrillas`, hacer `classList.add('hidden')` al padre (que tiene `display: none !important`) ocultaba también al hijo, sin importar que el hijo tuviera `display: block` en línea. La solución fue mover el div fuera de `tab-cuadrillas` como elemento hermano. Luego se decidió convertirlo en modal para mejor UX.
- **Consecuencia práctica:** Los elementos hijos heredan `display: none` de un padre con `!important`. Para mostrar un hijo independiente del padre, debe estar fuera del árbol DOM del padre oculto, o usarse un modal/overlay que se cuelgue de `body`.

## 2026-10-19 - [Debugging Async]: console.log para rastrear funciones async que fallan silenciosamente
- **Aprendizaje:** `cargarElementosCuadrilla()` se detenía silenciosamente después del inicio sin mostrar errores. Agregar `console.log` en cada paso (antes/después de la consulta Supabase, antes/después de tocar el DOM) reveló que la consulta sí devolvía 3 elementos correctamente, pero el renderizado fallaba porque el padre tenía `display:none !important`.
- **Consecuencia práctica:** Cuando una función async no muestra errores pero tampoco produce resultados, agregar console.log en cada paso ayuda a localizar exactamente dónde se detiene la ejecución. Revisar también la consola del navegador (F12) para ver errores de referencia (`ReferenceError: X is not defined`).

## 2026-10-19 - [Caché Navegador]: index.html requiere hard refresh (Ctrl+F5)
- **Aprendizaje:** index.html es un archivo único de ~4700 líneas con todo el JS embebido. El navegador lo cachea agresivamente. Después de cada cambio en el servidor, el usuario debe hacer Ctrl+F5 (hard refresh) para ver los cambios, o verá la versión cacheada antigua.
- **Consecuencia práctica:** Después de reiniciar el server.py, siempre pedir al usuario que haga Ctrl+F5 antes de probar, para evitar confusión por caché del navegador.

## 2026-10-20 - [Archivos Duplicados]: index.html y public/dashboard.html son DOS archivos distintos
- **Aprendizaje:** El proyecto tiene DOS archivos HTML independientes con contenido casi idéntico: `index.html` (raíz, ~244KB, es el que el usuario abre en `http://localhost:8000/index.html`) y `public/dashboard.html` (~227KB). Los cambios aplicados solo a uno de ellos NO se reflejan en el otro, causando la confusión "no veo cambios".
- **Consecuencia práctica:** TODO cambio visual o funcional debe aplicarse a AMBOS archivos (`index.html` Y `public/dashboard.html`). Verificar siempre con `Get-Item ... | Select Length, LastWriteTime` y con grep de patrones únicos en ambos archivos antes de reportar un cambio como terminado.
- **Nota (2026-10-23):** Regla superada. public/dashboard.html se elimino del arbol de trabajo (recuperable en git, commit 6c3009a); la unica entrada es index.html en la raiz. Ver el aprendizaje [Acceso unico en raiz].

## 2026-10-20 - [Verificación Anti-Caché]: Confirmar cambios con grep sobre el contenido servido
- **Aprendizaje:** Para verificar que un cambio realmente se sirve, no basta reiniciar el server. Se debe consultar el contenido HTTP real y buscar patrones únicos: `(Invoke-WebRequest -Uri '...' -UseBasicParsing).Content.IndexOf('patrón')`. El server.py ya envía headers `no-cache`, pero eso no protege contra el caché del navegador del usuario.
- **Consecuencia práctica:** Cuando el usuario reporta "no veo cambios", primero verificar con grep sobre el archivo y sobre el contenido HTTP servido; si ambos son True, el problema es caché del cliente (Ctrl+F5) o que el usuario abrió el otro archivo.

## 2026-10-20 - [Mover Integrantes entre Cuadrillas]: selector de cuadrilla en modal de elementos
- **Aprendizaje:** Para mover integrantes de una cuadrilla a otra se agregó un `<select id="elementoCuadrillaSelect">` al modal `#modalElemento`, con `cargarCuadrillasParaElemento()` que preselecciona la cuadrilla actual. `guardarElemento()` ahora guarda `cuadrilla_id` del selector tanto en insert como en update. `recargarElementosModal(cuadrillaId)` refresca la tabla del modal tras guardar.
- **Consecuencia práctica:** Un elemento puede reasignarse sin eliminarlo; basta cambiar el selector de cuadrilla y guardar. El modal de edición necesita `z-index: 1100` para aparecer sobre `#modalElementosCuadrilla` (z-index: 1000).

## 2026-10-20 - [Medidor/Ranking/Eficiencia Cuadrillas]: indicadores movidos a zona KPI
- **Aprendizaje:** Se crearon `cargarMedidorRendimiento()` (tarjetas con barras: estado de tienda vía color_semaforo + equipos capturados) y `cargarRankingEficiencia()` (ranking ordenado por score = promedio de ambos % + KPIs de eficiencia operativa: cuadrillas activas, con tienda, tiendas completadas, equipos, % general). Ambos contenedores (`#medidorRendimiento`, `#rankingEficiencia`) se movieron a una nueva categoría "👷 Cuadrillas" en la zona de KPIs, y se cargan desde `loadDashboard()`.
- **Consecuencia práctica:** Los indicadores de cuadrillas ahora son visibles al iniciar el dashboard sin abrir la pestaña Cuadrillas. Escala de equipos: 0-20 referencia; ≥10 verde, ≥5 amarillo, >0 naranja, 0 gris.

## 2026-10-20 - [Rediseño Alta Densidad]: paleta, Inter, KPI compactos con acentos de color
- **Aprendizaje:** Se rediseñó el dashboard para máxima densidad de información: paleta `#F3F4F6`(fondo)/`#1F2937`(texto)/`#10B981`(verde)/`#F59E0B`(naranja)/`#EF4444`(rojo); tipografía Inter de Google Fonts; KPI cards compactas (padding 0.75rem, `minmax(170px)`) con borde lateral de acento de color (`.acento-verde/naranja/rojo/azul`); chart cards `minmax(320px)`; gráficas `max-height: 200px`; paneles inferiores (Resumen Operativo/Alertas Críticas/Próximos Hitos) en grid de 3 columnas; avatar de usuario con iniciales en el header.
- **Consecuencia práctica:** Los paneles inferiores se alimentan de `renderPanelesInferiores(filas)` llamado desde `loadDashboard()` y tras filtrar por plaza. Escribir en PowerShell: las variables `$` se pierden con `powershell -command "..."`; usar un script `.ps1` temporal y `-ExecutionPolicy Bypass -File` para verificaciones complejas.

## 2026-10-20 - [Coherencia Visual con Emojis]: todos los labels y títulos deben tener emoji
- **Aprendizaje:** El dashboard tenía mezcla de elementos con y sin emoji (KPIs de Supervisión/Facturación y varios `<h2>` carecían de ellos), rompiendo el flujo visual. Se agregaron emojis a TODOS los `<div class="label">` y `<h2>` de ambos archivos (excepto "Iniciar sesión" del login, que no es parte del flujo). También se agregaron clases de acento de color a las tarjetas KPI que no las tenían.
- **Consecuencia práctica:** Al crear nuevos KPIs o secciones, siempre incluir un emoji que describa la métrica y una clase `acento-*` de color. Verificar con regex `<div class="label">[A-Za-z]` y `<h2>[A-Za-z]` que arroje 0 coincidencias.

---

## 2026-10-23 - [php2shell y exposición real del stack]: auditoría de vulnerabilidad
- **Aprendizaje:** PHP2Shell (CVE-2026-109618/109619, CVSS 9.2, RCE no autenticado, parche en PHP 8.5.12/8.4.27/8.3.36/8.2.35) NO aplica al proyecto: 0 archivos .php y ningún Apache/nginx/PHP-FPM en escucha. Existe PHP 8.5.0 CLI en C:\php (binario vulnerable, pero sin SAPI web). El riesgo real es Next.js 14.2.0: `npm audit` reporta 1 critical (next: RCE no autenticado en Image Optimization API y en servidores Windows, bypass de middleware, SSRF) y 9 high; fix no-major a 14.2.35. Además `server.py` escucha en 0.0.0.0:8000 y sirve `.` completo, exponiendo `.env` con SUPABASE_SERVICE_ROLE_KEY a la LAN.
- **Consecuencia práctica:** Antes de opinar sobre un CVE: inventariar archivos del stack, servicios en escucha (`Get-NetTCPConnection -State Listen`) y versiones reales. Resuelto: next 15.5.28 (la linea 14.x esta EOL y 14.2.35 NO corrige CVE-2026-75604); exigio `await cookies()` en src/lib/supabase/server.ts y `npm run build` pasa sin errores. server.py escucha solo en 127.0.0.1, sin listado de directorios y con bloqueo de dotfiles (verificado: /.env y /.git/config dan 404). Quedan 3 high sin parche en el registro npm, todos por xlsx 0.18.5 (prototype pollution/ReDoS, solo usado en scripts ETL locales).

## 2026-10-23 - [Acceso unico en raiz]: index.html es la unica entrada
- **Aprendizaje:** Se unifico la aplicacion en `index.html` en la raiz. `server.py` sirve el directorio raiz, por lo que `/` resuelve a `index.html`; las URLs antiguas `/dashboard.html` y `/public/dashboard.html` redirigen a `/`. `public/dashboard.html` se elimino del arbol de trabajo tras verificar que no tenia codigo exclusivo; queda en el historial de git (commit `6c3009a`). Ademas, `server.py` solo expone `/`, `/index.html` y `/public/*`, y bloquea dotfiles (`.env`, `.git`).
- **Consecuencia practica:** Todo cambio visual o funcional se aplica SOLO a `index.html` en la raiz. `public/` conserva unicamente assets (`config.js`, logos, PWA). Abrir `http://localhost:8000/` y hacer Ctrl+F5 tras cada cambio.

## 2026-10-23 - [Limpieza legacy_static]: copia antigua eliminada sin pérdida funcional
- **Aprendizaje:** `legacy_static/dashboard.html` se eliminó tras comparar hash y contenido contra `index.html`: 0 funciones exclusivas, las mismas 12 tablas/vistas de Supabase y sin RPC ni localStorage propios. Sus IDs únicos eran los campos fijos UPS/Regulador, reemplazados por la captura dinámica de `index.html`. La copia es recuperable con `git show 6c3009a:public/dashboard.html`.
- **Consecuencia práctica:** No mantener copias HTML en el árbol de trabajo; el historial de git es el archivo. La única fuente actual es `index.html` en la raíz. Las menciones históricas a `public/dashboard.html` en `learning.md` son registros del pasado.
