# Directiva: Módulo Económico (Costes / Presupuesto)

## Versión: 1.0.0 | Fecha: 2026-10-16

## Objetivo
Agregar un módulo de seguimiento económico: costes por plaza/cuadrilla, presupuesto asignado, gasto real, variación y margen. Es independiente del módulo de facturación (tiendas.factura_emitida_pagada).

## Stack
- Frontend: Next.js 14 (App Router, React 18, TypeScript)
- Backend/DB: Supabase (PostgreSQL + RLS)
- UI: Tailwind + shadcn/ui components existentes

## Alcance
1. Base de datos (Supabase):
   - Nueva tabla `presupuestos` (plaza_id, periodo, monto_presupuesto, fecha_inicio, fecha_fin, creado_en)
   - Nueva tabla `costes` (id, plaza_id, concepto, monto, fecha, categoria, factura_ref, creado_en)
   - RLS policies: supervisor ve todo, operador/finanzas solo su plaza
   - Vistas KPI opcionales: v_kpis_economico_por_plaza

2. Backend API (Next.js API Routes o Server Actions):
   - GET /api/economico/presupuestos — listar presupuestos
   - POST /api/economico/presupuestos — crear presupuesto
   - GET /api/economico/costes — listar costes
   - POST /api/economico/costes — registrar coste

3. Frontend:
   - Nueva ruta `/economico` protegida (solo supervisor y finanzas)
   - Página con:
     - Tarjetas KPI: Presupuesto total, Gasto real, Variación, Margen
     - Tabla de presupuestos por plaza
     - Tabla de costes registrados
     - Formulario para registrar nuevo coste
     - Formulario para asignar presupuesto a plaza

## Reglas
- RLS a nivel BD (no solo frontend)
- Validación de entrada con Zod (ya instalado)
- Monedas en MXN
- No modificar tablas existentes (tiendas, plazas, etc.) salvo agregar campos si es necesario

## Criterios de éxito
- Ruta /economico accesible para supervisor y finanzas
- Se pueden crear presupuestos y costes
- Los datos se persisten en Supabase
- Build y lint pasan sin errores nuevos
