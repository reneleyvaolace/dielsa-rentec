# Directiva Fase 3: Modal de Edición por Rol + Espacio Único por Usuario

Versión: 1.0.0 | Fecha: 2026-10-16

## Objetivo
Cerrar los 2 requisitos pendientes del proyecto:
1. Modal de edición por rol (requisito 3 del cliente)
2. Espacio único por usuario: filtrar datos por plaza/cuadrilla asignada (requisito "cada usuario su espacio")

## Hallazgo de arquitectura (verificado en código, no supuesto)
El proyecto tiene dos modelos de datos conviviendo:

- Modelo LEGACY (schema.sql): columnas planas `tiendas.ups_descripcion`, `ups_serie`, `ups_placa_activo`, `regulador_*`.
- Modelo CANÓNICO (esquema_operativo.sql): tablas `equipos_instalados` / `equipos_retirados` (1:N por `sitio_id -> tiendas.id`) y `facturacion_sitios` (1:1).

Evidencia de que el canónico es el correcto:
- `calcular_color_semaforo()` cuenta equipos desde `equipos_instalados` (esquema_operativo.sql:106-110), NO desde las columnas planas.
- El trigger `trigger_semaforo_equipos_instalados` (líneas 157-161) recalcula el semáforo al insertar/actualizar en `equipos_instalados`.
- El ETL real del cliente (fuentes/etl_rentec.py:48-66) genera `equipos_instalados_limpio.csv`.

Consecuencia: el `TiendaForm.tsx` actual escribe en columnas planas que NO alimentan el semáforo.
Sus cambios no se reflejan en el dashboard. Se reemplaza por el modal nuevo.

## Matriz de permisos (definida por el cliente)
| Rol | Datos generales (fecha instalación, estatus, observaciones) | Equipos instalados | Facturación (folio, monto, estado, fecha) |
|-----|------|------|------|
| operador | NO | SÍ (sus tiendas) | NO |
| finanzas | NO | NO | SÍ |
| coordinador | SÍ | SÍ | SÍ |
| supervisor | SÍ | SÍ | SÍ |

Todos los roles: solo lectura de lo que no les corresponde (campos deshabilitados visibles).

## Espacio único (filtrado, definido por el cliente)
Filtrar en cliente/servidor, no solo confiar en RLS:
- supervisor y coordinador: ven todo
- operador: solo su plaza (`usuarios.plaza_id`)
- finanzas: solo sus plazas asignadas

## Alcance técnico

### 1. Helper de permisos — `src/lib/permisos.ts`
Funciones puras y testeables:
- `seccionesPermitidas(role)` -> qué secciones muestra el modal
- `puedeEditar(role, seccion)` -> booleano
- `filtrarPorAlcance(role, plazaId, filas)` -> filas según espacio único

### 2. Componente Modal — `src/components/ui/Modal.tsx`
- Overlay fijo, cierre por Escape y por click fuera
- `role="dialog"`, `aria-modal`, foco atrapado
- Sin dependencias externas (solo React + Tailwind)

### 3. Modal de edición — `src/components/dashboard/ModalEditarTienda.tsx`
- Secciones renderizadas según `seccionesPermitidas(role)`
- Campos no permitidos: visibles pero `disabled`
- Escritura en las tablas canónicas:
  - generales -> `tiendas`
  - equipos -> `equipos_instalados` (upsert por `sitio_id` + `tipo_equipo`, no insert duplicado)
  - facturación -> `facturacion_sitios` (upsert por `sitio_id`)
- El semáforo se recalcula solo vía trigger existente
- Toast/feedback de error claro si RLS bloquea la escritura

### 4. Integración
- `src/app/operador/page.tsx`: reemplazar el panel por el modal + filtrar por rol
- `src/app/(dashboard)/finanzas/page.tsx`: botón "Editar facturación" por fila con modal
- `src/app/dashboard/page.tsx`: filtrado por alcance en el servidor (vía `auth.getUser()` + perfil)

### 5. No hacer
- NO tocar TiendaForm.tsx legacy (queda sin uso; se elimina su referencia de /operador)
- NO modificar tablas existentes
- NO cambiar RLS

## Criterios de éxito
- `npm run build` y `npm run lint` en verde
- Operador ve solo equipos y solo su plaza; finanzas solo facturación
- Guardar equipos actualiza el semáforo (vía trigger) sin recargar manual
- Supervisor/coordinador ven las 3 secciones
- Build genera las 14 rutas igual que ahora

## Nota de dependencia externa
La vista `v_dashboard_renting` no expone descripción/serie/placa de equipos, por lo que el
dashboard muestra esos campos vacíos. El modal los lee directo de `equipos_instalados`,
así que funciona sin cambios en BD. Si se quiere verlos también en el dashboard,
requiere un SQL adicional (vista extendida) que el cliente ejecutaría en Supabase.
Eso queda FUERA de esta fase.
