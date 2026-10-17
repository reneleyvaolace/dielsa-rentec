// ============================================================================
// PERMISOS Y ESPACIO ÚNICO POR USUARIO
// Matriz definida por el cliente:
//   operador    -> solo equipos instalados de SU plaza
//   finanzas    -> solo facturación de SUS plazas asignadas
//   coordinador -> todo (general, equipos, facturación)
//   supervisor  -> todo
// ============================================================================

import { UserRole } from '@/types/database'

export type Seccion = 'generales' | 'equipos' | 'facturacion'

/** Secciones que cada rol puede EDITAR. Lo demás se muestra en solo lectura. */
const PERMISOS_EDICION: Record<UserRole, Seccion[]> = {
  operador: ['equipos'],
  finanzas: ['facturacion'],
  coordinador: ['generales', 'equipos', 'facturacion'],
  supervisor: ['generales', 'equipos', 'facturacion'],
}

/** Roles que ven todas las plazas. El resto queda restringido a su asignación. */
const ROLES_ALCANCE_TOTAL: UserRole[] = ['supervisor', 'coordinador']

export function seccionesPermitidas(role: UserRole | null | undefined): Seccion[] {
  if (!role) return []
  return PERMISOS_EDICION[role] || []
}

export function puedeEditar(role: UserRole | null | undefined, seccion: Seccion): boolean {
  return seccionesPermitidas(role).includes(seccion)
}

/** Espacio único: true si el rol no debe filtrarse por plaza. */
export function tieneAlcanceTotal(role: UserRole | null | undefined): boolean {
  if (!role) return false
  return ROLES_ALCANCE_TOTAL.includes(role)
}

export const NOMBRE_ROL: Record<UserRole, string> = {
  supervisor: 'Supervisor',
  coordinador: 'Coordinador',
  operador: 'Operador',
  finanzas: 'Finanzas',
}
