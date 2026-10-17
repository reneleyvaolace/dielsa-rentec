# Directiva: Dashboard Tendencias Históricas con Recharts

## Versión: 1.0.0 | Fecha: 2026-10-16

## Objetivo
Agregar gráficas de tendencias históricas (avance y facturación por semana/mes) a la pestaña "Tendencias" del Dashboard Supervisor, usando Recharts en lugar de solo tablas.

## Stack
- Frontend: Next.js 14 (App Router, React 18, TypeScript)
- Charts: Recharts (ya instalado en package.json)
- Lógica existente: src/lib/kpis.ts (funciones agregarPorPeriodo, filtrarTiendasPorPeriodo)

## Alcance
1. Modificar `src/components/dashboard/DashboardSupervisor.tsx` pestaña "tendencias":
   - Reemplazar DataTable por 2 gráficas Recharts: línea de avance (tiendas terminadas por período) y línea de facturación (tiendas facturadas por período)
   - Selector de período: semana / mes / proyecto
   - Mantener DataTable como tabla de respaldo debajo de las gráficas
2. Gráficas:
   - "Instalaciones por Semana": eje X = semanas, eje Y = tiendas terminadas (línea + área)
   - "Facturación por Semana": eje X = semanas, eje Y = tiendas facturadas (línea + área)
   - Mismo esquema por mes cuando se seleccione "mes"
3. Colores consistentes con el semáforo (verde para terminadas, púrpura para facturadas)

## Reglas
- No romper las pestañas existentes (general, cuadrillas, responsables)
- Datos provienen de `tiendas` (ya pasados como prop al componente)
- Usar `agregarPorPeriodo` de kpis.ts para agregar los datos
- Recharts ya está en dependencias (^2.12.0), no instalar nada nuevo

## Criterios de éxito
- Pestaña "Tendencias" muestra 2 gráficas Recharts con datos
- Selector de período funciona (semana/mes/proyecto)
- Build y lint pasan sin errores nuevos
