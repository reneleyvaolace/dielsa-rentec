# Directiva: Arquitectura de Dashboard - DIELSA RENTEC
## Versión: 1.0.0 | Última actualización: 2026-10-17

## Objetivo
Definir la arquitectura de datos y UI para el dashboard de gestión de tiendas/cuadrillas de Dielsa-Rentec.

## Reglas

### 1. Páginas de datos dinámicos -> Client Components
Cualquier página que consulte datos de Supabase en tiempo de ejecución debe ser un Client Component (`'use client'`) que use `useEffect` + `useState` para cargar datos. Evitar Server Components en estas páginas para prevenir errores de webpack lazy-loading de React Server Components en Next.js 14.2.

### 2. Cliente de Supabase
Usar `createBrowserClient` de `@supabase/ssr` en el cliente. Para operaciones de admin que requieran bypassear RLS, usar `createAdminClient` con `service_role_key` exclusivamente en Server Components o API routes del servidor.

### 3. RLS y políticas
- Nunca crear políticas RLS que autoconsultan la misma tabla (causa recursión infinita 42P17).
- Políticas basadas en `supabase_auth_id = auth.uid()` para acceso a propios registros.
- `service_role_key` para operaciones de servidor (admin).

### 4. Enums de Supabase
- `tienda_estado`: `no_empezada`, `en_proceso`, `incidencia`, `terminada`
- `cuadrilla_estado`: `activa`, `pausada`, `inactiva`
- `responsable_puesto`: `jefe`, `tecnico`, `ayudante`
- `user_role`: `supervisor`, `operador`, `finanzas`

### 5. Manejo de errores de Supabase
Implementar retry automático en fetch a Supabase para errores transitorios (ej. 521 service unavailable), siguiendo el patrón de OXEN Produccion.

### 6. Build y despliegue
- `npm run build` para build de producción.
- `npm start` para servir en producción.
- `npm run dev` puede fallar con RSC lazy-loading; usar producción para desarrollo estable.

### 7. Memoria del agente
- `learning.md`: registro de aprendizajes técnicos y errores superados.
- `directivas/`: SOPs con versión para decisiones arquitectónicas.
- `agents.md`: clon maestro para arneses de IA agéntica.
