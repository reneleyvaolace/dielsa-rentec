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

## Reglas de operación

1. **Nunca parchear a ciegas:** Siempre inspeccionar el esquema real de Supabase antes de escribir SQL.
2. **Siempre usar `LIMIT 1`** en consultas `SELECT ... INTO` de PL/pgSQL para evitar error P0003 (múltiples filas).
3. **Usar `service_role_key` en servidor** para operaciones de admin que necesitan bypassear RLS.
4. **Convertir a Client Component** si una página Next.js falla con errores de webpack lazy-loading.
