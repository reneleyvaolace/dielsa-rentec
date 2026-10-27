# Dielsa - Rentec 2026 - Dashboard Multi-Plaza

> **Estado actual (2026-10-23):** La aplicación activa es `index.html` en la raíz, servida por `server.py` en `http://localhost:8080/` (puerto configurable: `python server.py 8001`). El stack Next.js descrito en este documento (`src/`, `package.json`) es legacy y no está en uso. Ver `README_INFRAESTRUCTURA.md`.

Sistema de gestión de instalaciones energéticas para plazas comerciales, desarrollado con **Next.js 14**, **Supabase (PostgreSQL)** y **Tailwind CSS**.

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                        VERCEL                                │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Next.js App (React + TS)               │    │
│  │  • App Router + Server Components                   │    │
│  │  • API Routes (serverless functions)                │    │
│  │  • Auth: Supabase SSR (cookies + middleware)        │    │
│  │  • UI: Tailwind + shadcn/ui + Recharts              │    │
│  │  • Excel export: SheetJS (xlsx)                     │    │
│  └─────────────────────────────────────────────────────┘    │
│                              │                               │
│                    ┌─────────┴─────────┐                     │
│                    ▼                   ▼                     │
│           ┌─────────────┐      ┌─────────────┐              │
│           │  Supabase   │      │  Supabase   │              │
│           │  Postgres   │      │  Auth       │              │
│           │  + RLS      │      │  (JWT +     │              │
│           │  + Realtime │      │   roles)    │              │
│           └─────────────┘      └─────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

## 🎯 Funcionalidades MVP

### Roles y Permisos
| Rol | Acceso |
|-----|--------|
| **Supervisor** | Dashboard global, KPIs, CRUD cuadrillas/responsables, reportes, admin users |
| **Operador** | Sus tiendas asignadas, captura progreso (fecha, equipos, series, obs) |
| **Finanzas** | Plazas asignadas, marcar factura emitida/pagada, reportes facturación |

### Estados de Tienda (Semáforo)
- 🔴 **Rojo** - No Empezada (sin fecha instalación)
- 🟠 **Naranja** - En Proceso (visitada, equipos parciales)
- 🟡 **Amarillo** - Incidencia (dañado, serie no coincide, placa faltante)
- 🟢 **Verde** - Terminada (facturada O equipos completos + series OK)

### KPIs Principales
- **Avance Global**: Tiendas Verdes / Total Tiendas
- **Facturación Global**: Tiendas Facturadas / Total Tiendas
- **Eficiencia Cuadrilla**: Tiendas Terminadas / Tiendas Asignadas
- **Productividad Responsable**: % Terminadas por responsable

### Reportes Excel
- **Cliente**: Plaza, Tienda, CR, Equipos (UPS/Regulador), Series, Placas, Fecha Inst., Estatus
- **Interno**: Todo lo anterior + Encargado Cuadrilla, Facturación, Monto, Equipos Retirados

## 🚀 Deploy Gratis (Vercel + Supabase)

### Prerrequisitos
1. Cuenta en [Supabase](https://supabase.com) (Free tier: 500MB DB, 50k MAU)
2. Cuenta en [Vercel](https://vercel.com) (Hobby: gratis)
3. Repo GitHub (público o privado)

### Pasos

#### 1. Crear proyecto Supabase
```bash
# En Supabase Dashboard > SQL Editor, ejecutar:
supabase/schema.sql
supabase/seed.sql
```

#### 2. Configurar Auth
- Authentication > Providers > Email: **Enable**
- Authentication > Settings > Site URL: `https://tu-app.vercel.app`
- Crear 3 usuarios en Authentication > Users (usar email ficticio para Supabase Auth):
  - `supervisor@local.test` / password123
  - `operador@local.test` / password123
  - `finanzas@local.test` / password123
- Copiar UUIDs y ejecutar en SQL Editor (usuarios del sistema usan solo username):
```sql
INSERT INTO usuarios (supabase_auth_id, email, nombre_completo, role, plaza_id) VALUES
('UUID_SUPERVISOR', 'supervisor', 'Supervisor General', 'supervisor', NULL),
('UUID_OPERADOR', 'operador', 'Operador Poza Rica', 'operador', (SELECT id FROM plazas WHERE nombre='Poza Rica')),
('UUID_FINANZAS', 'finanzas', 'Finanzas Poza Rica', 'finanzas', (SELECT id FROM plazas WHERE nombre='Poza Rica'))
ON CONFLICT (email) DO NOTHING;
```

#### 3. Deploy en Vercel
1. Importar repo en Vercel
2. Framework Preset: **Next.js**
3. Environment Variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```
4. Deploy

#### 4. Datos de referencia
Los archivos de `fuentes/` son material de referencia histórica. No se sincronizan con la base de datos: Supabase es la fuente de verdad operativa y los cambios se realizan desde la aplicación.

## 📁 Estructura del Proyecto

```
.
├── supabase/
│   ├── schema.sql          # Esquema BD + RLS + Vistas KPI
│   └── seed.sql            # 98 tiendas Poza Rica + cuadrillas
├── src/
│   ├── app/
│   │   ├── (auth)/login/   # Login page
│   │   ├── (dashboard)/    # Rutas protegidas
│   │   │   ├── page.tsx           # Dashboard Supervisor
│   │   │   ├── operador/page.tsx  # Captura operador
│   │   │   ├── finanzas/page.tsx  # Facturación
│   │   │   ├── cuadrillas/page.tsx# CRUD cuadrillas/responsables
│   │   │   ├── reportes/page.tsx  # Export Excel
│   │   │   └── admin/page.tsx     # Gestión usuarios
│   │   ├── api/            # API Routes (futuro)
│   │   ├── layout.tsx      # Root layout + AuthProvider
│   │   ├── globals.css     # Tailwind + variables CSS
│   │   └── page.tsx        # Redirect → /dashboard
│   ├── components/
│   │   ├── ui/             # Button, Input, Select, Card, etc.
│   │   ├── dashboard/      # KpiCard, DataTable, TiendaForm
│   │   └── cuadrillas/     # Forms CRUD
│   ├── lib/
│   │   ├── supabase/       # Client/Server/Middleware clients
│   │   ├── auth/           # AuthContext (React)
│   │   ├── colors.ts       # Lógica estados semáforo
│   │   ├── kpis.ts         # Cálculos deterministas
│   │   └── export.ts       # Generación Excel (SheetJS)
│   ├── hooks/
│   │   └── useRealtime.ts  # Suscripciones Supabase Realtime
│   └── types/
│       └── database.ts     # Tipos TypeScript generados
├── middleware.ts           # Auth SSR + RBAC
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
├── vercel.json
└── .env.example
```

## 🛠️ Desarrollo Local

```bash
# Instalar dependencias
npm install

# Variables de entorno
cp .env.example .env
# Editar .env con credenciales Supabase local/remoto

# Dev server
npm run dev
# http://localhost:3000

# Type check
npm run type-check

# Lint
npm run lint
```

## 🔄 Flujo de Datos

1. **Supabase Postgres** es la fuente de verdad operativa; los Excel de `fuentes/` son solo referencia histórica.
2. **Supabase** → **Next.js Server Components** → **Dashboard UI**
3. **Operador/Finanzas** editan → **Supabase** (RLS protege por rol)
4. **Reportes** → **SheetJS** → **Excel Download**

## 📝 Reglas de Negocio Clave

```typescript
// Estado calculado automáticamente (src/lib/colors.ts)
function calcularEstadoTienda(tienda) {
  if (tienda.factura_emitida_pagada) return 'verde'
  if (tienda.fecha_instalacion && equiposCompletos) return 'verde'
  if (tienda.fecha_instalacion) return 'naranja'
  if (tieneIncidencia(tienda.observaciones)) return 'amarillo'
  return 'rojo'
}

// Plaza Terminada = 100% tiendas verdes
// Plaza Facturada = 100% tiendas factura_emitida_pagada = true
// Eficiencia Cuadrilla = Tiendas Terminadas / Tiendas Asignadas
```

## 🔮 Próximos Pasos (Fase 2)

- [ ] Módulo captura móvil operador (PWA/React Native)
- [ ] Notificaciones (email/Slack/Telegram) via Supabase pg_cron + Edge Functions
- [ ] Dashboard tendencias históricas (Recharts)
- [ ] API pública para BI externo (Power BI/Metabase)
- [ ] Módulo económico costes/presupuesto
- [ ] Sync automático Excel (watch folder / Supabase Storage trigger)

## 📄 Licencia

Proyecto interno Dielsa - Rentec - Todos los derechos reservados.