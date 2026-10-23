# Historial del Proyecto

## 2026-10-14 - Proyecto Inicializado
- Estructura de directorios creada
- Archivos base creados (.gitignore, .env, requirements.txt, activity.log, historial.md, learning.md)
- Instrucciones maestras clonadas a claude.md, gemini.md, agents.md
- Arquitectura DOE de 3 capas definida
## 2026-10-16 - Fase 2: Tendencias y Módulo Económico
- **Opción 2 - Tendencias con Recharts**: Componente `TendenciasGraficas.tsx` con 2 gráficas (avance y facturación por período), selector semana/mes/proyecto, tabla de respaldo
- **Opción 6 - Módulo Económico**: SQL (`supabase/economico.sql`) con tablas `presupuestos` y `costes` + RLS + vista `v_kpis_economico`; API routes `/api/economico/presupuestos` y `/api/economico/costes`; página `/economico` con KPIs y tablas; protección en middleware y sidebar
- **Supabase Schema**: Esquema completo con 6 tablas, 3 vistas KPI, RLS policies, triggers, enums
- **Seed Data**: 98 tiendas Poza Rica (desde Excel hoja ACTIVOS) + 6 cuadrillas + 5 responsables
- **ETL Script**: Parser idempotente Excel → Supabase (scripts/etl.ts)
- **Next.js App**: App Router con 7 páginas protegidas por middleware
  - `/login` - Auth Supabase SSR
  - `/dashboard` - Supervisor: KPIs globales, plazas, cuadrillas, responsables, tendencias
  - `/operador` - Captura progreso tiendas asignadas (editable)
  - `/finanzas` - Control facturación + exportación Excel
  - `/cuadrillas` - CRUD cuadrillas y responsables (modales)
  - `/reportes` - Filtros + descarga Reporte Cliente / Interno
  - `/admin` - Gestión usuarios (roles, plazas, activo/inactivo)
- **Componentes UI**: Button, Input, Select, Textarea, Card, DataTable, KpiCard, EstadoBadge, Forms
- **Lógica Negocio**: colors.ts (estados semáforo), kpis.ts (cálculos deterministas), export.ts (SheetJS)
- **Auth**: Supabase SSR + Middleware RBAC + AuthContext React
- **Realtime**: Hook useRealtime para suscripciones live
- **Deploy Config**: vercel.json, .env.example, tailwind.config.ts
- **Documentación**: README.md completo, directivas/dashboard-dielsa.md

## 2026-10-14 - Auth: Usuarios sin dominio externo
- **Cambio**: Credenciales demo usan solo username (supervisor, operador, finanzas)
- **Supabase Auth**: Usa emails ficticios @local.test para autenticación
- **Tabla usuarios**: Campo `email` almacena solo username (sin dominio)
- **Archivos actualizados**: README.md, src/app/(auth)/login/page.tsx, supabase/seed.sql

## 2026-10-23 - Acceso único en raíz
- **Decisión**: La aplicación se sirve desde la raíz con `index.html` como única entrada; se abandona `public/dashboard.html`.
- **Cambios**: `server.py` redirige `/dashboard.html` y `/public/dashboard.html` a `/` y solo expone `/`, `/index.html` y `/public/*`, bloqueando dotfiles y el resto del proyecto; la copia duplicada se movió a `legacy_static/dashboard.html` y luego se eliminó; se actualizaron `README.md`, `README_INFRAESTRUCTURA.md` y la memoria del agente.
- **Limpieza**: `legacy_static/dashboard.html` eliminado tras verificar 0 funciones exclusivas y las mismas 12 tablas/vistas que `index.html`; recuperable con `git show 6c3009a:public/dashboard.html`.
- **Verificación**: `/`, `/index.html` y `/public/config.js` responden 200; las URLs antiguas responden 302 hacia `/`; `/.env`, `/server.py` y `/fuentes/` responden 404.
