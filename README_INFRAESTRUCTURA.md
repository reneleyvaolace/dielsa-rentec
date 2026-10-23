# Infraestructura Activa - Dielsa Rentec Dashboard

## Qué funciona (INFRAESTRUCTURA ACTIVA)

Esta es la infraestructura en producción. No modificar sin coordinación.

La aplicación tiene una **única entrada**: `index.html` en la raíz del proyecto, servida por `server.py` en `http://localhost:8000/`. La copia anterior en `public/dashboard.html` quedó retirada y eliminada del árbol de trabajo el 2026-10-23; se conserva únicamente en el historial de git (commit `6c3009a`).

| Archivo / Carpeta | Propósito |
|-------------------|-----------|
| `server.py` | Servidor HTTP estático (puerto 8000). Sirve únicamente `/`, `/index.html` y `/public/*`; genera `public/config.js` desde `.env`, redirige `/dashboard.html` y `/public/dashboard.html` a `/`, y bloquea dotfiles (`.env`, `.git`, etc.) y el resto de archivos del proyecto. |
| `index.html` | **Única entrada de la aplicación.** Dashboard HTML con autenticación, KPIs, gráficas y tablas. Conecta a Supabase vía `@supabase/supabase-js@2` (CDN). |
| `public/config.js` | Configuración de Supabase generada por `server.py` (URL + ANON_KEY desde `.env`). `index.html` la referencia como `public/config.js`. |
| `public/logo-*.png` | Logos usados por `index.html`. |
| `public/icons/`, `public/manifest.json`, `public/sw.js` | Assets PWA heredados; `index.html` no registra el service worker ni enlaza el manifest actualmente. |
| `supabase/fix_semaforo_funcion.sql` | Corrige función `calcular_color_semaforo` (`COUNT()` → `COUNT(*)`). |
| `supabase/sync_tiendas_excel.sql` | Sincroniza 90 tiendas desde `Rene google form.xlsx` a Supabase. |
| `supabase/recalcular_semaforo.sql` | Recalcula `color_semaforo` en las tiendas existentes. |
| `supabase/sync_equipos_excel.sql` | Inserta 180 equipos instalados + 435 retirados en tablas 1:N. |
| `supabase/verificar_dashboard.sql` | Verifica que `v_dashboard_renting` tenga los datos correctos. |
| `fuentes/Rene google form.xlsx` | Excel fuente de verdad (90 tiendas, plaza Coatzacoalcos). |
| `fuentes/sitios_tiendas_limpio.csv` | 90 tiendas limpias (regeneradas desde Excel). |
| `fuentes/equipos_instalados_limpio.csv` | 180 equipos instalados limpios. |
| `fuentes/equipos_retirados_limpio.csv` | 435 equipos retirados limpios. |
| `scripts/generar_sync_tiendas.py` | Genera el SQL de sincronización de tiendas. |
| `scripts/generar_sync_equipos.py` | Genera el SQL de sincronización de equipos. |
| `scripts/regenerar_csvs_desde_excel.py` | Regenera los 3 CSVs limpios desde el Excel. |
| `.env` | Credenciales de Supabase (NO tocar, no versionar). |

## Cómo levantar el servidor

Desde la raíz del proyecto:

```bash
python server.py
```

Luego abrir: `http://localhost:8000/`

Las URLs antiguas `/dashboard.html` y `/public/dashboard.html` redirigen a `/`.

Credenciales de prueba: `supervisor / password123`, `operador / password123`, `finanzas / password123`.

## Cómo sincronizar datos a Supabase

En **Supabase Dashboard > SQL Editor**, ejecutar en este orden:

1. `supabase/fix_semaforo_funcion.sql`
2. `supabase/sync_tiendas_excel.sql`
3. `supabase/recalcular_semaforo.sql`
4. `supabase/sync_equipos_excel.sql`
5. `supabase/verificar_dashboard.sql`

## Qué es LEGACY (no se usa)

- `public/dashboard.html` (eliminado) — copia anterior del dashboard. Se eliminó tras verificar que no contenía funciones, tablas ni lógica exclusiva. Recuperable con `git show 6c3009a:public/dashboard.html`.
- `legacy_nextjs/` — respaldo de configuración de la versión Next.js (`package.json`, `tsconfig*.json`, `next.config.js`, `tailwind.config.ts`, etc.). No contiene el código `src/`.
- `src/` — código fuente de la versión Next.js anterior; no participa en la aplicación servida por `server.py`.
- `.next/` — artefactos de build de Next.js; no se usan.
- `package.json`, `next.config.js`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `vercel.json` — configuración de la versión Next.js anterior.

El dashboard actual es HTML estático servido por `server.py`, no Next.js.
