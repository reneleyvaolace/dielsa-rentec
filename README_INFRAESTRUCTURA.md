# Infraestructura Activa - Dielsa Rentec Dashboard

## Qué funciona (INFRAESTRUCTURA ACTIVA)

Esta es la infraestructura en producción. No modificar sin coordinación.

La aplicación tiene una **única entrada**: `index.html` en la raíz del proyecto, servida por `server.py` en `http://localhost:8080/` (puerto configurable: `python server.py 8001`). La copia anterior en `public/dashboard.html` quedó retirada y eliminada del árbol de trabajo el 2026-10-23; se conserva únicamente en el historial de git (commit `6c3009a`).

| Archivo / Carpeta | Propósito |
|-------------------|-----------|
| `server.py` | Servidor HTTP estático (puerto 8080 por defecto, configurable por argumento). Sirve únicamente `/`, `/index.html` y `/public/*`; genera `public/config.js` desde `.env`, redirige `/dashboard.html` y `/public/dashboard.html` a `/`, y bloquea dotfiles (`.env`, `.git`, etc.) y el resto de archivos del proyecto. |
| `index.html` | **Única entrada de la aplicación.** Dashboard HTML con autenticación, KPIs, gráficas y tablas. Conecta a Supabase vía `@supabase/supabase-js@2` (CDN). |
| `public/config.js` | Configuración de Supabase generada por `server.py` (URL + ANON_KEY desde `.env`). `index.html` la referencia como `public/config.js`. |
| `public/logo-*.png` | Logos usados por `index.html`. |
| `public/icons/`, `public/manifest.json`, `public/sw.js` | Assets PWA heredados; `index.html` no registra el service worker ni enlaza el manifest actualmente. |
| `supabase/fix_semaforo_funcion.sql` | Corrige función `calcular_color_semaforo` (`COUNT()` → `COUNT(*)`). |
| `supabase/recalcular_semaforo.sql` | Recalcula `color_semaforo` en las tiendas existentes. |
| `supabase/verificar_dashboard.sql` | Verifica que `v_dashboard_renting` tenga los datos correctos. |
| `fuentes/Rene google form.xlsx` | Excel de referencia histórica (90 tiendas, plaza Coatzacoalcos). No se usa para sincronizar. |
| `.env` | Credenciales de Supabase (NO tocar, no versionar). |

## Cómo levantar el servidor

Desde la raíz del proyecto:

```bash
python server.py
```

Luego abrir: `http://localhost:8080/`

Las URLs antiguas `/dashboard.html` y `/public/dashboard.html` redirigen a `/`.

Credenciales de prueba: `supervisor / password123`, `operador / password123`, `finanzas / password123`.

## Base de datos

Supabase es la fuente de verdad operativa. Los cambios de tiendas, equipos y facturación se realizan desde la aplicación. Los Excel de `fuentes/` son solo referencia histórica y no se sincronizan.

Los scripts SQL de `supabase/` son mantenimiento puntual (semáforo y verificaciones). Antes de ejecutar cualquiera, revisarlo y aplicarlo en **Supabase Dashboard > SQL Editor**.

## Qué es LEGACY (no se usa)

- `public/dashboard.html` (eliminado) — copia anterior del dashboard. Se eliminó tras verificar que no contenía funciones, tablas ni lógica exclusiva. Recuperable con `git show 6c3009a:public/dashboard.html`.
- `legacy_nextjs/` — respaldo de configuración de la versión Next.js (`package.json`, `tsconfig*.json`, `next.config.js`, `tailwind.config.ts`, etc.). No contiene el código `src/`.
- `src/` — código fuente de la versión Next.js anterior; no participa en la aplicación servida por `server.py`.
- `.next/` — artefactos de build de Next.js; no se usan.
- `package.json`, `next.config.js`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `vercel.json` — configuración de la versión Next.js anterior.

El dashboard actual es HTML estático servido por `server.py`, no Next.js.
