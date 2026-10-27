# Directiva: Dashboard Multi-Plaza Dielsa - Rentec

## Versión: 2.0.0 | Última actualización: 2026-10-27

## Objetivo
Dashboard web para visualizar y gestionar el avance de instalaciones energéticas (UPS + Reguladores) en tiendas de plazas comerciales, con roles diferenciados (Supervisor, Operador, Finanzas, Coordinador, Gerencia), estados semáforo, KPIs de eficiencia, módulo de catálogos y exportación a CSV.

## Stack Tecnológico
- **Frontend**: `index.html` puro en la raíz (~400 KB, HTML/JS/CSS embebido, unas 5.100 líneas y 170 funciones). SPA monolítica que consulta Supabase directamente desde el navegador con la clave `anon`.
- **Servidor local**: `server.py` (Python stdlib `http.server`). Escucha en `127.0.0.1:8080` (loopback, no expuesto a LAN). Sirve `/` → `index.html`; redirige `/dashboard.html` y `/public/dashboard.html` a `/`; bloquea dotfiles (`.env`, `/.git/config` → 404); sin listado de directorios; headers `no-cache`. Genera `public/config.js` con URL y anon key de Supabase leídas de `.env`.
- **Backend/DB**: Supabase (PostgreSQL + Auth). `supabase/schema.sql` v2.0.0 sincronizado con la BD real. `public/` conserva solo assets (`config.js`, logos, vendor).
- **Next.js**: retirado por completo (`src/`, `next.config.js`, `next-env.d.ts`, `postcss.config.js`, `tailwind.config.ts`, `vercel.json`, `.next/`). No hay build de frontend; la aplicación operativa es `index.html` servida por `server.py`.
- **Export**: CSV nativo (SheetJS/xlsx queda como dependencia heredada sin uso en sincronización; el ETL de Excel fue retirado).
- **Deploy**: local (servidor de desarrollo). No hay despliegue a Vercel en producción.

## Reglas de Negocio

### Estados de Tienda (Semáforo)
| Color | Estado | Definición Técnica |
|-------|--------|-------------------|
| 🔴 Rojo | No Empezada | Sin fecha_instalacion |
| 🟠 Naranja | En Proceso | Tiene fecha_instalacion PERO faltan equipos/series |
| 🟡 Amarillo | Incidencia | observaciones contiene: incidencia, dañado, no coincide, faltante, no funciona |
| 🟢 Verde | Terminada | factura_emitida_pagada = true O (fecha_instalacion + ups_descripcion + ups_serie + regulador_descripcion + regulador_serie) |

### Estados de Plaza
- **Pendiente**: 0% avance
- **En Progreso**: 1-99% tiendas terminadas
- **Terminada**: 100% tiendas en estado Verde
- **Facturada**: 100% tiendas con factura_emitida_pagada = true

### KPIs
- **Eficiencia Cuadrilla** = Tiendas Terminadas / Tiendas Asignadas (por cuadrilla)
- **Productividad Responsable** = % Tiendas Terminadas / Asignadas
- **Avance Global** = Σ Tiendas Verdes / Σ Total Tiendas
- **Facturación Global** = Σ Tiendas Facturadas / Σ Total Tiendas

### Reportes
- **Cliente**: Sin info interna (encargado, facturación, retirados detalle)
- **Interno**: Incluye encargado cuadrilla, facturación, equipos retirados

## Arquitectura de Datos

### Tablas Principales
- `estados` - Catálogo geográfico de estados
- `localidades` - Pertenecen a un estado
- `plazas` - Catálogo multi-plaza (`localidad_id` nullable)
- `cuadrillas` - Equipos de trabajo por plaza (legado, no usar para asignaciones)
- `cuadrillas_trabajo` - Asignación real de cuadrillas a plazas/tiendas/CR (usada por `index.html`)
- `responsables` - Personal con puesto (jefe/tecnico/ayudante) y estado
- `responsable_cuadrilla_historial` - Trazabilidad de movimientos
- `tiendas` - CR con estado, equipos, facturación, responsable (`UNIQUE(plaza_id, numero_orden)`)
- `usuarios` - Usuarios del sistema con rol y asignación plaza/cuadrilla
- `profiles` - Perfiles de `auth.users` para gestión de usuarios (frontend `public/`)
- `equipos_instalados` - Equipos instalados por sitio (1:N con tiendas)
- `equipos_retirados` - Equipos retirados por sitio (1:N con tiendas)
- `facturacion_sitios` - Facturación 1:1 con tiendas/sitios (trigger `trg_facturacion_inicial` al crear tienda)
- `catalogo_equipos`, `sitios_tiendas`, `presupuestos`, `costes`

### Vistas
- `v_dashboard_renting` - 1 fila por tienda (usada por `index.html`)
- `v_kpis_plaza`, `v_kpis_cuadrilla`, `v_kpis_responsable`, `v_kpis_economico`

### Triggers
- `updated_at` en plazas, cuadrillas, responsables, tiendas, usuarios
- `trg_facturacion_inicial` (inserta fila `facturacion_sitios` Pendiente/0 al crear tienda)
- Triggers de semáforo: calculan `color_semaforo` en tiendas y lo propagan desde `equipos_instalados` / `equipos_retirados`

### RLS (Row Level Security)
- **Deshabilitado en práctica** en la BD real: PostgREST + RLS + JWT devolvía error 500 desde el frontend. La protección real es solo a nivel frontend (guardas por rol en JavaScript: login, pestañas, botones, `validarTienda`, `guardarCorreccionEquipo`, módulo facturación, etc.).
- `schema.sql` y `supabase/rls_policies.sql` contienen políticas definidas (supervisor todo, operador su plaza, finanzas su facturación) pero no se aplican.
- Pendiente: reactivar RLS con políticas por rol o usar `service_role_key` desde servidor (dejado al final, no bloquea).

## Componentes Clave (index.html)

### Pestañas (8)
1. Resumen - KPIs, gráficas, paneles inferiores
2. Tiendas - tabla editable, filtros por plaza
3. Hardware - equipos instalados / retirados, acordeones
4. Auditoría - datos erróneos, botón "Corregir" por fila (SUPERVISOR/COORDINADOR)
5. Cuadrillas - asignación única por CR (una cuadrilla activa por CR)
6. Supervisión - capturas pendientes, validación (COORDINADOR/SUPERVISOR)
7. Facturación - montos, estados, anotaciones (FINANZAS editable; SUPERVISOR solo lectura + notas)
8. Catálogos - Estado→Localidad→Plaza→Tienda con CRUD (SUPERVISOR/COORDINADOR)

### Ruteo por rol
- **OPERADOR**: va directo a Captura (`mostrarCaptura`, 3 equipos base). No ve el dashboard.
- **FINANZAS / COORDINADOR / SUPERVISOR / GERENCIA**: van al Dashboard y cargan `loadDashboard()` al iniciar.
- **GERENCIA**: solo lectura, sin Cuadrillas, Supervisión, Facturación ni gestión de usuarios.

### Controles de acceso
Todos por rol en JavaScript (`userRole` normalizado a mayúsculas en `login()`). No hay control a nivel de base de datos mientras RLS esté deshabilitado.

## Operación
- Abrir `http://localhost:8080/` y hacer **Ctrl+F5** tras cada cambio en `index.html` (caché agresiva del navegador).
- `server.py` toma puerto como argumento (`python server.py 8001`); por defecto 8080.
- Supabase es la fuente de verdad operativa. Los Excel de `fuentes/` son solo referencia histórica; no se sincronizan desde Excel (`scripts/etl.ts`, CSVs limpios y `sync_*_excel.sql` retirados).
- `legacy_nextjs/` y `fuentes/` quedan excluidos del type-check en `tsconfig.json`.

## Historial de Aprendizaje
- **2026-10-14**: Definición estados semáforo (R/N/A/V) y reglas "Tiempo y Forma"
- **2026-10-14**: Arquitectura Vercel+Supabase elegida sobre Streamlit por mobile/PWA futuro (supersedida por index.html + server.py local en v2.0.0)
- **2026-10-14**: ETL debe ser idempotente (upsert onConflict plaza_id,numero_orden)
- **2026-10-14**: RLS en Supabase maneja permisos a nivel BD, no solo frontend (pendiente de reactivar en práctica)
- **2026-10-23**: Acceso único en raíz (`index.html`); `public/dashboard.html` eliminado del árbol de trabajo
- **2026-10-23**: ETL de Excel retirado; Supabase es fuente de verdad
- **2026-10-23**: RLS deshabilitado en práctica; servidor solo loopback:8080 con bloqueo de dotfiles
- **2026-10-26**: `cuadrillas_trabajo` unificada como asignación real; tabla legacy `cuadrillas` con recursión infinita (42P17)
- **2026-10-26**: Prueba por perfil 74/74, catálogos 59/59, corrección de incidencias 34/34; 0 errores de consola
- **2026-10-27**: `schema.sql` sincronizado con `cuadrillas_trabajo`; directiva actualizada a v2.0.0