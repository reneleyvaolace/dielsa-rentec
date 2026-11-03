# Dielsa - Rentec 2026 - Dashboard Multi-Plaza

> **Estado actual (2026-11-02):** La aplicación activa es `index.html` en la raíz, servida por `server.py` en `http://localhost:8080/` (puerto configurable: `python server.py 8001`). Es una SPA monolítica estática (HTML/JS puro) que lee directamente de Supabase. No hay build de frontend ni Next.js.

Sistema de gestión de instalaciones energéticas para plazas comerciales, desarrollado como **SPA estática (HTML/JS puro)** con **Supabase (PostgreSQL)** como fuente de verdad operativa.

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                     NAVEGADOR (Cliente)                     │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              index.html (SPA monolítica)            │    │
│  │  • Login con roles (SUPERVISOR, OPERADOR, FINANZAS, │    │
│  │    COORDINADOR, GERENCIA)                            │    │
│  │  • Dashboard con KPIs, gráficas y tablas             │    │
│  │  • Módulo de captura de tiendas y equipos            │    │
│  │  • Módulo de catálogos (estados, localidades, plazas,│    │
│  │    tiendas con campos del cronograma Excel)          │    │
│  │  • Módulo de facturación por rol                     │    │
│  │  • Corrección de incidencias de equipos              │    │
│  └─────────────────────────────────────────────────────┘    │
│                              │                               │
│                    HTTP REST (Supabase)                     │
│                              ▼                               │
│           ┌────────────────────────────────────┐            │
│           │       Supabase PostgreSQL          │            │
│           │  (cwddttdpifkchcnmiidh.supabase.co)│            │
│           │  Tablas: plazas, tiendas,          │            │
│           │  equipos_instalados, equipos_retirados,│       │
│           │  facturacion_sitios, perfiles, etc.│            │
│           └────────────────────────────────────┘            │
```

## 🚀 Servidor Local (`server.py`)

`server.py` es un servidor HTTP ligero (Python) que sirve `index.html` y los assets públicos.

```bash
# Iniciar servidor (puerto 8080 por defecto)
python server.py

# Puerto personalizado
python server.py 8001

# Abrir en el navegador
# http://localhost:8080/   (luego Ctrl+F5 tras cada cambio)
```

**Configuración del servidor:**
- Escucha solo en `127.0.0.1` (no expuesto a la LAN)
- Puerto por defecto: `8080`
- Solo expone `/`, `/index.html` y `/public/*`
- Bloquea dotfiles (`.env`, `.git`)
- Sin listado de directorios
- Headers `no-cache`

## 🎯 Funcionalidades

### Roles y Permisos
| Rol | Acceso |
|-----|--------|
| **Supervisor** | Dashboard completo, KPIs, CRUD cuadrillas/catálogos, reportes, admin users |
| **Operador** | Sus tiendas asignadas, captura progreso (fecha, equipos, series, obs) |
| **Finanzas** | Plazas asignadas, marcar factura emitida/pagada, reportes facturación |
| **Coordinador** | Supervisión, catálogos |
| **Gerencia** | Dashboard solo lectura |

### Estados de Tienda (Semáforo)
- 🔴 **Rojo** - No Empezada
- 🟠 **Naranja** - En Proceso
- 🟡 **Amarillo** - Incidencia
- 🟢 **Verde** - Terminada (facturada O equipos completos + series OK)

## 📁 Estructura del Proyecto

```
.
├── index.html              # SPA monolítica (única entrada)
├── server.py               # Servidor HTTP local (Python)
├── .env                    # Credenciales Supabase (no commitear)
├── public/
│   ├── config.js           # Config Supabase (generada por server.py)
│   ├── config.example.js   # Ejemplo de configuración
│   ├── logo-*.png          # Logos
│   ├── manifest.json       # PWA manifest
│   └── sw.js               # Service Worker
├── supabase/               # Esquema y migraciones SQL
│   ├── schema.sql          # Esquema BD v2.0.0
│   ├── add_campos_tiendas_excel.sql  # Migración campos cronograma
│   ├── crear_catalogos.sql
│   ├── seed_*.sql
│   └── fix_*.sql
├── scripts/
│   ├── importar_tiendas_excel.mjs
│   ├── importar_plazas_faltantes.mjs
│   └── deploy.py
├── fuentes/                # Archivos de referencia histórica (Excel)
│   ├── Cronograma TiendasEnergía2026_DIELSA.xlsx
│   ├── Informacion de los Activos Energía 2026 - *.xlsx
│   └── etl_rentec.py       # Referencia histórica del cliente
├── .tmp/                   # Archivos temporales (detalles de importación, etc.)
├── learning.md             # Memoria de mejora continua del agente
├── agents.md / claude.md / gemini.md  # Clones del ADN del agente
├── activity.log            # Registro de ejecución
├── historial.md            # Hitos del proyecto
└── README.md               # Este archivo
```

## 📦 Datos del Cronograma Excel

El archivo `fuentes/Cronograma TiendasEnergía2026_DIELSA.xlsx` contiene 3.026 CR en 12 regiones. Actualmente el proyecto cubre:

| Región | Plazas | Tiendas |
|--------|--------|---------|
| Veracruz | Poza Rica, Coatzacoalcos, Boca Del Río, Córdoba, Xalapa | 443 |

Los 12 campos del cronograma se almacenan en la tabla `tiendas`: `latitud`, `longitud`, `calle`, `numero_exterior`, `entre_callas`, `colonia`, `cp`, `scouting`, `fecha_cronograma`, `historico_estado`, `comentarios_cronograma`, `my_maps_url`.

Supabase es la fuente de verdad operativa; los Excel de `fuentes/` son referencia histórica.

## 🛠️ Desarrollo Local

```bash
# Iniciar servidor
python server.py
# http://localhost:8080/

# Importar tiendas desde el cronograma Excel
node scripts/importar_tiendas_excel.mjs

# Crear plazas e importar tiendas faltantes
node scripts/importar_plazas_faltantes.mjs
```

**Nota:** Tras cada cambio en `index.html`, hacer **Ctrl+F5** en el navegador para limpiar caché.

## 📄 Licencia

Proyecto interno Dielsa - Rentec - Todos los derechos reservados.
