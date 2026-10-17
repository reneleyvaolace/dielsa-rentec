# Directiva: Dashboard Multi-Plaza Dielsa - Rentec

## Versión: 1.0.0 | Última actualización: 2026-10-14

## Objetivo
Construir un dashboard web para visualizar y gestionar el avance de instalaciones energéticas (UPS + Reguladores) en tiendas de plazas comerciales, con roles diferenciados (Supervisor, Operador, Finanzas), estados semáforo, KPIs de eficiencia y exportación a Excel.

## Stack Tecnológico
- **Frontend**: Next.js 14 (App Router, React 18, TypeScript)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Backend/DB**: Supabase (PostgreSQL + Auth + Realtime + RLS)
- **Deploy**: Vercel (gratis Hobby tier)
- **Charts**: Recharts
- **Export**: SheetJS (xlsx)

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
- `plazas` - Catálogo multi-plaza
- `cuadrillas` - Equipos de trabajo por plaza
- `responsables` - Personal con puesto (jefe/tecnico/ayudante) y estado
- `responsable_cuadrilla_historial` - Trazabilidad movimientos
- `tiendas` - CR con estado, equipos, facturación, responsable
- `usuarios` - Usuarios sistema con rol y asignación plaza/cuadrilla

### Vistas KPI (PostgreSQL)
- `v_kpis_plaza` - Agregados por plaza
- `v_kpis_cuadrilla` - Eficiencia por cuadrilla
- `v_kpis_responsable` - Productividad individual

### RLS (Row Level Security)
- Supervisor: acceso total
- Operador: solo su plaza/cuadrilla (lectura/escritura tiendas)
- Finanzas: solo plazas asignadas (lectura + update facturación)

## Componentes Clave

### Frontend (Next.js)
- `AuthProvider` - Context React para auth + roles + permisos
- `DashboardSupervisor` - KPIs globales, tablas plazas/cuadrillas/responsables, tendencias
- `OperadorDashboard` - Tabla editable tiendas asignadas, formulario captura
- `FinanzasDashboard` - Tabla con checkbox facturación, exportación
- `CuadrillasPage` - CRUD cuadrillas + responsables (modal forms)
- `ReportesPage` - Filtros + descarga Excel Cliente/Interno
- `AdminPage` - Gestión usuarios (crear/editar/desactivar)

### Backend (Supabase)
- `schema.sql` - DDL completo con enums, triggers, RLS, vistas
- `seed.sql` - 98 tiendas Poza Rica + 6 cuadrillas + 5 responsables
- `etl.ts` - Parser idempotente Excel hoja ACTIVOS → Supabase

## Historial de Aprendizaje
- **2026-10-14**: Definición estados semáforo (R/N/A/V) y reglas "Tiempo y Forma"
- **2026-10-14**: Arquitectura Vercel+Supabase elegida sobre Streamlit por mobile/PWA futuro
- **2026-10-14**: ETL debe ser idempotente (upsert onConflict plaza_id,numero_orden)
- **2026-10-14**: RLS en Supabase maneja permisos a nivel BD, no solo frontend