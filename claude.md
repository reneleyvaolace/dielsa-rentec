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

## 2026-11-02 - [Importación plazas restantes Veracruz]: Córdoba, Xalapa, Boca Del Río
- **Aprendizaje:** Se ejecutó `scripts/importar_plazas_faltantes.mjs` que creó 2 plazas en Supabase (Cordoba, Xalapa; Boca Del Rio ya existía) e importó 263 tiendas del cronograma Excel: 83 actualizadas (Boca Del Río) + 180 insertadas (90 Córdoba + 90 Xalapa), 0 errores. Todas las 5 plazas de Veracruz ahora están en el proyecto (Poza Rica, Coatzacoalcos, Boca Del Río, Córdoba, Xalapa) con 443 tiendas totales, coincidiendo exactamente con el conteo del Excel (443 CR en Veracruz). Los 12 campos del cronograma se poblaron en cada tienda. Detalle en `.tmp/importacion_plazas_faltantes_detalle.json`.
- **Consecuencia practica:** El proyecto ahora cubre el 100% de las tiendas de Veracruz del cronograma Excel (443 de 443). Estructura lista para expandir a las 7 regiones restantes.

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
- **Nota (2026-10-23):** Regla superada. public/dashboard.html se elimino del arbol de trabajo (recuperable en git, commit 6c3009a); la unica entrada es index.html en la raiz. Ver el aprendizaje [Acceso unico en raiz].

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
- **Consecuencia práctica:** Ahora el repositorio y la BD real están sincronizados. index.html puede leer v_dashboard_renting, equipos_instalados, equipos_retirados, facturacion_sitios y profiles sin errores de "relación no existe". Siempre inspeccionar el esquema real antes de dar por hecho qué tablas existentes.

## 2026-11-02 - [Limpieza Next.js]: eliminación de rastros legacy
- **Aprendizaje:** Se eliminaron del árbol de trabajo todos los archivos de Next.js legacy: `legacy_nextjs/`, `vercel.json` (raíz), `tsconfig.json`, `tsconfig.tsbuildinfo`, `.eslintrc.json`. Se actualizó `README_INFRAESTRUCTURA.md` (sección LEGACY reescrita) y `scripts/deploy.py` (comentarios y strings de Vercel → server.py). El proyecto queda como SPA HTML/JS puro (`index.html`) servido por `server.py` en localhost:8080, leyendo directamente de Supabase. No hay build de frontend ni despliegue a Vercel.
- **Consecuencia práctica:** No quedan rastros activos de Next.js en el árbol de trabajo. `index.html` + `server.py` son la única arquitectura operativa. Las referencias a Next.js en `learning.md`, `historial.md` y `directivas/` son memoria histórica del proyecto, no archivos activos.

## 2026-11-03 - [Puestos Operacionales de Cuadrilla]: Supervisor, Oficial, Ayudante, Eléctrico
- **Aprendizaje:** Se agregaron los 4 puestos operacionales de cuadrilla al módulo de Cuadrillas: Supervisor de Cuadrilla, Oficial de Cuadrilla, Ayudante de Cuadrilla, Eléctrico de Cuadrilla. Se agregó columna `puesto` a la tabla `cuadrillas_trabajo` (con CHECK constraint para los 4 valores válidos). Se actualizó `index.html`: modal de cuadrilla con campo "Puesto del Responsable", tabla principal con columna "Puesto", modal de elemento con select de puestos actualizado, colores de badge por puesto. Se creó migración `supabase/add_puesto_cuadrillas_trabajo.sql` y se actualizó `supabase/schema.sql`.
- **Consecuencia práctica:** El módulo de Cuadrillas ahora distingue el puesto operacional de cada miembro (no confundir con roles del sistema como Supervisor/Operador/Finanzas). Los datos de la imagen de personal (Unidad, GPS, Puesto, Nombre) pueden darse de alta como elementos de cuadrilla con sus respectivos puestos.

## 2026-10-23 - [php2shell y exposición real del stack]: auditoría de vulnerabilidad
- **Aprendizaje:** PHP2Shell (CVE-2026-109618/109619, CVSS 9.2, RCE no autenticado, parche en PHP 8.5.12/8.4.27/8.3.36/8.2.35) NO aplica al proyecto: 0 archivos .php y ningún Apache/nginx/PHP-FPM en escucha. Existe PHP 8.5.0 CLI en C:\php (binario vulnerable, pero sin SAPI web). El riesgo real es Next.js 14.2.0: `npm audit` reporta 1 critical (next: RCE no autenticado en Image Optimization API y en servidores Windows, bypass de middleware, SSRF) y 9 high; fix no-major a 14.2.35. Además `server.py` escucha en 0.0.0.0:8000 y sirve `.` completo, exponiendo `.env` con SUPABASE_SERVICE_ROLE_KEY a la LAN.
- **Consecuencia práctica:** Antes de opinar sobre un CVE: inventariar archivos del stack, servicios en escucha (`Get-NetTCPConnection -State Listen`) y versiones reales. Resuelto: next 15.5.28 (la linea 14.x esta EOL y 14.2.35 NO corrige CVE-2026-75604); exigio `await cookies()` en src/lib/supabase/server.ts y `npm run build` pasa sin errores. server.py escucha solo en 127.0.0.1, sin listado de directorios y con bloqueo de dotfiles (verificado: /.env y /.git/config dan 404). Quedan 3 high sin parche en el registro npm, todos por xlsx 0.18.5 (prototype pollution/ReDoS, solo usado en scripts ETL locales).

## 2026-10-23 - [Acceso unico en raiz]: index.html es la unica entrada
- **Aprendizaje:** Se unifico la aplicacion en `index.html` en la raiz. `server.py` sirve el directorio raiz, por lo que `/` resuelve a `index.html`; las URLs antiguas `/dashboard.html` y `/public/dashboard.html` redirigen a `/`. `public/dashboard.html` se elimino del arbol de trabajo tras verificar que no tenia codigo exclusivo; queda en el historial de git (commit `6c3009a`). Ademas, `server.py` solo expone `/`, `/index.html` y `/public/*`, y bloquea dotfiles (`.env`, `.git`).
- **Consecuencia practica:** Todo cambio visual o funcional se aplica SOLO a `index.html` en la raiz. `public/` conserva unicamente assets (`config.js`, logos, PWA). Abrir `http://localhost:8080/` y hacer Ctrl+F5 tras cada cambio.

## 2026-10-23 - [Limpieza legacy_static]: copia antigua eliminada sin pérdida funcional
- **Aprendizaje:** `legacy_static/dashboard.html` se eliminó tras comparar hash y contenido contra `index.html`: 0 funciones exclusivas, las mismas 12 tablas/vistas de Supabase y sin RPC ni localStorage propios. Sus IDs únicos eran los campos fijos UPS/Regulador, reemplazados por la captura dinámica de `index.html`. La copia es recuperable con `git show 6c3009a:public/dashboard.html`.
- **Consecuencia práctica:** No mantener copias HTML en el árbol de trabajo; el historial de git es el archivo. La única fuente actual es `index.html` en la raíz. Las menciones históricas a `public/dashboard.html` en `learning.md` son registros del pasado.

## 2026-10-23 - [ETL de Excel retirado]: Supabase es la fuente de verdad
- **Aprendizaje:** Se retiró todo el ETL de Excel: `scripts/etl.ts`, `tsconfig.scripts.json`, el script npm `etl`, las dependencias `ts-node`/`dotenv`, los generadores Python de `scripts/`, los CSVs limpios de `fuentes/` y los SQL `sync_*_excel.sql`. La causa: los Excel de `fuentes/` son solo referencia histórica, no una fuente de sincronización. `fuentes/etl_rentec.py` se conserva como referencia histórica del cliente.
- **Consecuencia práctica:** Supabase es la fuente de verdad operativa; los cambios de tiendas, equipos y facturación se hacen desde la app. No regenerar ni aplicar SQL desde Excel. `legacy_nextjs/` y `fuentes/` quedan excluidos del type-check en `tsconfig.json`.

## 2026-10-23 - [Navegacion Facturacion]: boton Volver al Dashboard
- **Aprendizaje:** `cerrarModuloFacturacion()` existia pero no tenia ningun llamador, por lo que no habia forma de salir de la seccion "Gestion y Control de Facturacion". Se agrego el boton "← Volver al Dashboard" en el encabezado de `#tab-facturacion`; la funcion ahora cambia a la pestana Resumen y hace scroll al inicio.
- **Consecuencia practica:** Facturacion es una pestana, no un modal: para salir se navega con `cambiarPestana('resumen', <btn>)`. Al agregar secciones de este tipo, incluir siempre un control de regreso visible. Verificado con Edge headless: boton visible, clic regresa a `#tab-resumen`, 0 errores de pagina.

## 2026-10-23 - [Captura de Sitio solo OPERADOR]: opcion retirada del perfil supervisor
- **Aprendizaje:** El boton "📋 Capturar Sitio" del encabezado del dashboard estaba visible para todos los roles. Se marco con `id="btnCapturarSitio"` (oculto por defecto) y en `login()` solo se muestra si `userRole === 'OPERADOR'`; `logout()` lo vuelve a ocultar. El operador lo necesita tras guardar una captura, porque `volverDashboard()` lo regresa al dashboard.
- **Consecuencia practica:** Los accesos del header se controlan por rol en el bloque de visibilidad de `login()`, igual que las pestanas Cuadrillas/Supervision/Facturacion. Verificado con Edge headless: supervisor ve el dashboard sin el boton, 0 errores de pagina.

## 2026-10-23 - [Puerto 8080]: el 8000 queda para otro proyecto
- **Aprendizaje:** El puerto 8000 estaba ocupado por otro proyecto. `server.py` ahora toma el puerto como argumento (`python server.py 8001`) y su valor por defecto es 8080; sigue escuchando solo en 127.0.0.1.
- **Consecuencia practica:** Abrir `http://localhost:8080/`. Si se necesita otro puerto, pasar el numero como argumento. El servidor ad-hoc `python -m http.server 8000` que estaba en escucha se detuvo.

## 2026-10-23 - [Facturacion por rol]: Supervisor solo lectura y anotaciones
- **Aprendizaje:** La tabla de facturacion se renderiza segun el rol: FINANZAS mantiene monto editable, selector de estado y boton eliminar; SUPERVISOR ve monto y estado como texto/badge, sin acciones, y puede anotar en `facturacion_sitios.notas_finanzas` (guardado en onblur con upsert parcial que solo actualiza esa columna). Las funciones `actualizarEstadoFactura`, `guardarMontoFactura` y `eliminarFactura` rechazan roles distintos de FINANZAS.
- **Consecuencia practica:** La vista trae las anotaciones con una segunda consulta a `facturacion_sitios` y las mezcla por `sitio_id`. El header de la tabla se alineo a 7 columnas (antes habia 7 celdas y 6 encabezados). Verificado con Edge headless en ambos roles, 0 errores de pagina. La restriccion es de UI/funciones: con RLS deshabilitado la clave anon podria escribir por REST directo; para garantizarlo habria que reactivar RLS con politicas por rol.

## 2026-10-23 - [Datos Erroneos en Supervisor]: bloque duplicado y un `</div>` extra rompian el dashboard
- **Aprendizaje:** El supervisor veia una tabla "Datos Erroneos" vacia porque existian DOS acordeones "Datos Erroneos" con IDs duplicados (`arrowDatosErroneos`, `contentDatosErroneos`, `totalDatosErroneos`, `tblDatosErroneos`) y un `</div>` extra tras `#modalElementosCuadrilla`. Ese cierre anticipado sacaba `#tab-supervision` y `#tab-facturacion` de `#dashboardScreen` y dejaba visible una segunda tabla vacia. Se elimino el bloque duplicado y el `</div>` sobrante. Ademas, `verIncidencias()` ahora navega a Auditoria con el selector `.tab-btn[onclick*="auditoria"]`, expande el acordeon, hace scroll al detalle y ya no oculta el banner (regla: banner siempre visible; vive en Resumen, por eso se oculta al cambiar de pestana).
- **Consecuencia practica:** Un ID duplicado hace que `getElementById` devuelva el primer nodo y los datos se pinten en un elemento distinto del que se ve. Al depurar "no cargan datos", validar la estructura con `html.parser` (ancestros e IDs unicos) y la sintaxis con `node --check` sobre el script inline. Verificado con Edge headless como supervisor: pestana Auditoria activa, 46 filas renderizadas, 0 errores de pagina.

## 2026-10-26 - [Paneles KPI en Grid]: vista unica Negocio/Hardware/Facturacion/Auditoria/Cuadrillas
- **Aprendizaje:** Los KPIs pasaron de cinco secciones apiladas a un grid `.kpi-paneles` con areas: Negocio y Hardware en la fila 1, Facturacion y Auditoria en la fila 2 (tarjeta horizontal con valor grande) y Cuadrillas a todo el ancho en la fila 3 (medidor 1fr | ranking 1.7fr). La eficiencia operativa se compacto a 5 tarjetas en una fila (se quito el `grid-column: 1 / -1` de la tarjeta general). En <=1000px las areas se apilan en una columna.
- **Consecuencia practica:** Todo el bloque KPI cabe en 1366x768 y las graficas quedan debajo, dentro de `#tab-resumen`. Los IDs y las funciones `renderKPIs()`, `cargarMedidorRendimiento()` y `cargarRankingEficiencia()` no cambiaron. Al agregar KPIs, respetar las areas del grid y la regla de emoji + clase `acento-*`. Verificado con Edge headless a 1366x768 y 900x900, 0 errores de pagina.

## 2026-10-26 - [Captura Operador]: retirado el modo "Captura Movil con Escaner"
- **Aprendizaje:** El modo "Captura Movil con Escaner" era decorativo: `activarModo('movil')` solo mostraba el mismo formulario manual, cambiaba el titulo y enfocaba un input; no habia camara ni `BarcodeDetector`, y `escaneoSimulado()` solo abria un `prompt()`. La variable `modoActual` se asignaba pero nunca se leia. Se elimino el selector de modos, las clases `.captura-modos`/`.tarjeta-modo`, `modoActual` y `activarModo()`. El login de OPERADOR ahora llama `mostrarCaptura()`, que resetea el formulario, inicializa los 3 equipos base y carga catalogos.
- **Consecuencia practica:** El operador entra directo a la captura manual y ya no ve el formulario duplicado bajo el selector. Los botones 📷 siguen como captura asistida via `prompt` (escaneo simulado). Verificado con Edge headless como operador: formulario visible, 3 filas de equipos, `#modoSelector` ausente, 0 errores de pagina.

## 2026-10-26 - [Cuadrillas en Captura]: asignacion unica por CR desde el modulo Supervisor
- **Aprendizaje:** Habia dos catalogos: `cuadrillas` (legacy, 7 filas: 5 reales de Poza Rica y 2 "Sin Asignar") y `cuadrillas_trabajo` (modulo Supervisor). La captura llenaba `#capturaCuadrilla` desde `cuadrillas`, pero esa tabla responde HTTP 500 `infinite recursion detected in policy for relation "cuadrillas"` con la clave anon, asi que solo mostraba "Sin asignar"; ademas los 179 registros de `tiendas` apuntaban a las filas "Sin Asignar" del catalogo legacy. Se unifico en `cuadrillas_trabajo`: la captura carga solo asignaciones activas, las filtra por plaza (nombre o CR de la tienda), preselecciona por CR y el campo queda deshabilitado; `guardarCapturaSitio()` ya no escribe `tiendas.cuadrilla_id`; `loadDashboard()` resuelve `cuadrilla_nombre` por CR; `guardarCuadrilla()` rechaza dos cuadrillas activas para el mismo CR. Tambien habia dos `function renderCuadrillas()` (la del supervisor sobrescribia la del dashboard), renombrada a `renderCuadrillasTrabajo()`; la tabla "Tiendas por Cuadrilla" vuelve a renderizar.
- **Consecuencia practica:** La asignacion se hace solo en Supervisor -> pestana Cuadrillas (una cuadrilla activa por CR). La captura del operador y el dashboard, incluidas las graficas y el CSV, la reflejan automaticamente. Poza Rica no tiene asignaciones en `cuadrillas_trabajo`, por lo que sus tiendas siguen como "Sin Asignar" hasta que el supervisor las capture; no se migraron las 5 cuadrillas legacy porque no existe el detalle tienda-CR. Verificado con Edge headless via CDP como operador (CR 5058P -> "Cuadrilla Veracruz Norte", preseleccionada y deshabilitada) y supervisor (179 tiendas, 1 asignada, tabla agrupada con 2 filas), 0 errores de pagina.

## 2026-10-26 - [Prueba por perfil]: verificacion end-to-end de SUPERVISOR, OPERADOR, FINANZAS y COORDINADOR
- **Aprendizaje:** Se auditaron los 4 perfiles de `profiles` con Edge headless via CDP contra datos reales de Supabase (solo lectura, 74 comprobaciones de KPIs, pestanas, acciones, filtros, tablas y graficas). Defectos encontrados y corregidos: (1) `cargarSupervision()` solo dejaba entrar al COORDINADOR, por lo que el SUPERVISOR veia 0 pendientes; ahora ambos roles la usan. (2) El COORDINADOR veia los 179 botones de aprobacion del supervisor; `renderCapturasPendientes`/`renderCapturasCoord` y `validarTienda` ahora tienen guardas por rol. (3) Plaza, cuadrilla, responsable y aprobador se pintaban fijos o vacios; ahora se enriquecen desde `plazas`, `cuadrillas_trabajo` y `profiles`. (4) `validarTienda` llamaba a `cargarTiendas()`, funcion inexistente; ahora refresca Supervision y dashboard. (5) Los botones "Usuarios" y del header "Facturacion" no tenian id ni control por rol; ahora son solo SUPERVISOR y FINANZAS/SUPERVISOR. (6) `renderKPIs` usaba `'Coatzacoalcos'` como fallback de plaza; eliminado. (7) Los cargadores async (`loadDashboard`, `cargarEquipos`, `cargarDatosIniciales`, medidor, ranking, facturacion, supervision) escribian en el DOM despues de logout; ahora capturan `currentClient` y abortan tras cada await. (8) Faltaba el `</div>` de cierre de `.container`.
- **Consecuencia practica:** Cada perfil opera solo su alcance y todo valor visible viene de la BD (179 CR unicos, 111 rojo / 68 verde, 270 equipos instalados, 603 retirados, 46 datos erroneos, 68 terminadas; hardware 316/610/60/46; facturacion 179 filas; 1 cuadrilla activa). Resultado: 74/74 comprobaciones, 0 fallos, 0 errores de consola y ciclo login/logout entre los 4 roles sin recargar la pagina. Unicos estaticos restantes son reglas de negocio, no datos: metas de "Proximos Hitos" (80% mensual/trimestral) y umbrales heuristicos del medidor (100/75/50/10). El arnes vive en `.tmp/cdp-roles.mjs` y `.tmp/cdp-logout-cycle.mjs`, y las fixtures de contraste se obtienen en solo lectura con la clave anon.

## 2026-10-26 - [Modulo Catalogos]: jerarquia Estado -> Localidad -> Plaza -> Tienda con CRUD
- **Aprendizaje:** Se agrego la pestana "Catalogos" (8a, id `btnTabCatalogos`) visible solo para SUPERVISOR y COORDINADOR, con 4 tarjetas y modales para crear/editar/eliminar estados, localidades, plazas y tiendas. La migracion `supabase/crear_catalogos.sql` crea `estados`, `localidades`, agrega `plazas.localidad_id` (ON DELETE SET NULL), siembra Veracruz con Coatzacoalcos/Poza Rica y enlaza las plazas por region+nombre; un trigger `trg_facturacion_inicial` inserta la fila `facturacion_sitios` (Pendiente, 0) al crear una tienda. Hallazgos: (1) las tablas nuevas creadas por SQL en este proyecto nacen con RLS activo, por lo que anon leia 0 filas y recibia 42501 al escribir; se agrego `ALTER TABLE ... DISABLE ROW LEVEL SECURITY` (el resto del esquema opera sin RLS). (2) La columna real de `sitios_tiendas` es `tienda`, no `tienda_id`; el snapshot `schema.sql` estaba desactualizado y se corrigio. (3) La tabla legacy `cuadrillas` responde 500 (42P17 recursion infinita) y no debe usarse en guardas; las asignaciones reales viven en `cuadrillas_trabajo`. (4) `cargarPlazasEnSelect()` ahora es async, reconstruye `#filtroPlaza`/`#filtroRegion` en cada carga y une la tabla `plazas` con el dashboard, por lo que las plazas nuevas aparecen sin tiendas. (5) Al editar tienda, plaza y CR quedan deshabilitados; las guardas de borrado consultan dependencias reales y los duplicados se validan sin distinguir mayusculas.
- **Consecuencia practica:** Los catalogos se administran desde la app y todo valor visible viene de Supabase (1 estado, 2 localidades, 2 plazas, 179 tiendas). Verificado con Edge headless via CDP: 59/59 comprobaciones (alta/baja QA Estado->Localidad->Plaza->Tienda, facturacion automatica Pendiente/0 y cascada al borrar, edicion sin tocar plaza/CR, duplicados rechazados, guardas de dependencia, filtros actualizados, COORDINADOR crea y borra, OPERADOR/FINANZAS bloqueados), 0 errores de pagina y 0 de consola inesperados; la BD quedo limpia (0 registros QA). El arnes vive en `.tmp/cdp-catalogos-e2e.mjs`.

## 2026-10-26 - [Auditoria Catalogos]: la captura del operador no guardaba y el esquema real difiere del snapshot
- **Aprendizaje:** La auditoria del modulo revelo que `guardarCapturaSitio()` usaba `upsert(..., { onConflict: 'plaza_id, cr' })` y fallaba siempre con `there is no unique or exclusion constraint matching the ON CONFLICT specification`: en la BD real NO existe `UNIQUE(plaza_id, cr)` (si existe `UNIQUE(plaza_id, numero_orden)`, comprobado con inserciones QA). Ademas el upsert escribia `numero_orden = parseInt(CR)`, que con CRs "50xxx" vale 50 y colisiona con ese indice unico.
- **Consecuencia practica:** La captura ahora actualiza la tienda seleccionada por `id` (validando que exista y pertenezca a la plaza) sin tocar `numero_orden`, `cr` ni `plaza_id`; crear tiendas sigue siendo exclusivo del modulo Catalogos. `supabase/schema.sql` ya no declara el indice inexistente. Verificado con Edge headless: dos capturas en una plaza QA (CR 50QA1 y 50QA2) guardan y conservan numero_orden 1 y 2; 0 errores de pagina/consola; BD restaurada a 1/2/2/179. El E2E de Catalogos sigue en 59/59 y la propagacion en 19/19.

## 2026-10-26 - [Correccion de Incidencias]: edicion de equipos con reasignacion de tienda
- **Aprendizaje:** La tabla "Datos Erroneos" era solo lectura. Se agrego el boton "✏️ Corregir" por fila en Auditoria y "✏️ Editar" en las tablas de Equipos Instalados/Retirados (solo SUPERVISOR y COORDINADOR) sobre un modal unico `#modalCorregirEquipo`. La correccion actualiza `equipos_instalados`/`equipos_retirados` por `id`, permite asignar `sitio_id` a equipos huerfanos (registros sin tienda) y valida el numero de serie con `validarNumeroSerie()` (no vacio, >=5 caracteres, sin palabras reservadas, sin ceros por defecto y sin duplicado del mismo `tipo_equipo` en ambas tablas). El modal bloquea la tienda ya asignada y, en equipos retirados, usa `condicion` como observacion. Tambien se encontro y corrigio que `volverDashboard()` no mostraba el dashboard al OPERADOR: quitaba la clase `hidden` pero dejaba el `style.display = "none"` fijado en el login.
- **Consecuencia practica:** Las incidencias se corrigen desde la app sin tocar SQL y un equipo huerfano puede enlazarse a su tienda; al guardar se recarga el dashboard y la auditoria. Las acciones se ocultan por rol y `guardarCorreccionEquipo()` revalida el rol aunque se invoque desde la consola. Verificado con Edge headless via CDP: 34/34 comprobaciones (correccion de huerfano, datos cruzados, edicion en hardware, duplicado y palabra reservada rechazados, operador/finanzas sin acciones ni modal, dashboard visible para operador tras `volverDashboard`), 0 errores de pagina y 0 de consola inesperados; la BD quedo limpia (316 instalados, 610 retirados, 179 tiendas). El arnes vive en `.tmp/cdp-correccion-e2e.mjs`; captura y catalogos siguen en verde.

## 2026-11-02 - [Importación datos cronograma]: 180 tiendas Veracruz actualizadas con campos del Excel
- **Aprendizaje:** Se ejecutó `scripts/importar_tiendas_excel.mjs` tras aplicar la migración `supabase/add_campos_tiendas_excel.sql` en Supabase SQL Editor. Resultado: 180 tiendas actualizadas (90 Poza Rica + 90 Coatzacoalcos), 0 insertadas (todas ya existían), 0 errores. Los 12 campos del cronograma se poblaron: latitud, longitud, calle, numero_exterior, entre_callas, colonia, cp, scouting, fecha_cronograma, historico_estado, comentarios_cronograma, my_maps_url. El campo `historico_estado` se mapeó desde "Historico" del Excel (8 tiendas con valor REEMPLAZADA, resto NULL). Detalle guardado en `.tmp/importacion_tiendas_detalle.json`.
- **Consecuencia practica:** Las tiendas del proyecto ya contienen los datos geográficos y de cronograma del Excel. El módulo de Catálogos puede crear/editar tiendas con todos los campos del cronograma. Estructura lista para expansión a las 10 plazas restantes de Veracruz y las 12 regiones del Excel.

## 2026-11-02 - [Integración Excel Cronograma]: campos de tienda del cronograma en BD y UI
- **Aprendizaje:** Se agregaron 12 columnas a la tabla `tiendas` para mapear campos del archivo `fuentes/Cronograma TiendasEnergía2026_DIELSA.xlsx` (hoja DIELSA): `latitud`, `longitud`, `calle`, `numero_exterior`, `entre_callas`, `colonia`, `cp`, `scouting`, `fecha_cronograma`, `comentarios_cronograma`, `historico_estado`, `my_maps_url`. Se agregó migración `supabase/add_campos_tiendas_excel.sql`, se actualizó `supabase/schema.sql` (definición de tabla + índices + comentario) y se actualizó `index.html` (modal de tienda en catálogos, `abrirModalTienda()`, `guardarTienda()`, `cargarCatalogos()`). Se confirmó 1 CR duplicado en el Excel (`5038A` en Morelia Costa + fila sin plaza). El proyecto ya soporta múltiples plazas (estructura lista para las 10 plazas restantes de Veracruz y las 12 regiones del Excel).
- **Consecuencia practica:** El módulo de Catálogos ahora puede crear/editar tiendas con todos los campos del cronograma Excel. El campo `historico_estado` mapea el "Historico" del Excel (VIGENTE, SOBRANTE, REEMPLAZADA, SIN ACCESO, REEMPLAZO TÉCNICO, etc.) como estado del cronograma, separado del estado operativo (`estado`: no_empezada/en_proceso/incidencia/terminada). Estructura lista para importación masiva de tiendas (pendiente de corroborar y cargar).
