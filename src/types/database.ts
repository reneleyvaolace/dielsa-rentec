// ============================================================================
// TIPOS DE BASE DE DATOS - Generados desde Supabase
// Ejecutar: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
// ============================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'supervisor' | 'operador' | 'finanzas' | 'coordinador'
export type TiendaEstado = 'no_empezada' | 'en_proceso' | 'incidencia' | 'terminada'
export type PlazaEstado = 'pendiente' | 'en_progreso' | 'terminada' | 'facturada'
export type CuadrillaEstado = 'activa' | 'pausada' | 'inactiva'
export type ResponsablePuesto = 'jefe' | 'tecnico' | 'ayudante'

export interface Database {
  public: {
    Tables: {
      plazas: {
        Row: {
          id: string
          nombre: string
          region: string
          estado: PlazaEstado
          fecha_inicio: string | null
          fecha_fin_estimada: string | null
          fecha_fin_real: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nombre: string
          region: string
          estado?: PlazaEstado
          fecha_inicio?: string | null
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nombre?: string
          region?: string
          estado?: PlazaEstado
          fecha_inicio?: string | null
          fecha_fin_estimada?: string | null
          fecha_fin_real?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      cuadrillas: {
        Row: {
          id: string
          nombre: string
          plaza_id: string
          estado: CuadrillaEstado
          capacidad_maxima: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nombre: string
          plaza_id: string
          estado?: CuadrillaEstado
          capacidad_maxima?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nombre?: string
          plaza_id?: string
          estado?: CuadrillaEstado
          capacidad_maxima?: number
          created_at?: string
          updated_at?: string
        }
      }
      responsables: {
        Row: {
          id: string
          nombre: string
          apellido: string
          puesto: ResponsablePuesto
          cuadrilla_id: string | null
          telefono: string | null
          email: string | null
          estado: CuadrillaEstado
          fecha_ingreso: string
          fecha_baja: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          nombre: string
          apellido: string
          puesto: ResponsablePuesto
          cuadrilla_id?: string | null
          telefono?: string | null
          email?: string | null
          estado?: CuadrillaEstado
          fecha_ingreso?: string
          fecha_baja?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          nombre?: string
          apellido?: string
          puesto?: ResponsablePuesto
          cuadrilla_id?: string | null
          telefono?: string | null
          email?: string | null
          estado?: CuadrillaEstado
          fecha_ingreso?: string
          fecha_baja?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      responsable_cuadrilla_historial: {
        Row: {
          id: string
          responsable_id: string
          cuadrilla_id: string
          fecha_inicio: string
          fecha_fin: string | null
          motivo_cambio: string | null
          created_at: string
        }
        Insert: {
          id?: string
          responsable_id: string
          cuadrilla_id: string
          fecha_inicio: string
          fecha_fin?: string | null
          motivo_cambio?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          responsable_id?: string
          cuadrilla_id?: string
          fecha_inicio?: string
          fecha_fin?: string | null
          motivo_cambio?: string | null
          created_at?: string
        }
      }
      tiendas: {
        Row: {
          id: string
          plaza_id: string
          cuadrilla_id: string | null
          responsable_id: string | null
          numero_orden: number
          cr: string
          nombre_tienda: string
          energia: string
          estado: TiendaEstado
          fecha_instalacion: string | null
          observaciones: string | null
          factura_emitida_pagada: boolean
          fecha_factura: string | null
          folio_factura: string | null
          monto_factura: number | null
          ups_descripcion: string | null
          ups_serie: string | null
          ups_placa_activo: string | null
          ups_observaciones: string | null
          regulador_descripcion: string | null
          regulador_serie: string | null
          regulador_placa_activo: string | null
          regulador_observaciones: string | null
          retirados: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          plaza_id: string
          cuadrilla_id?: string | null
          responsable_id?: string | null
          numero_orden: number
          cr: string
          nombre_tienda: string
          energia: string
          estado?: TiendaEstado
          fecha_instalacion?: string | null
          observaciones?: string | null
          factura_emitida_pagada?: boolean
          fecha_factura?: string | null
          folio_factura?: string | null
          monto_factura?: number | null
          ups_descripcion?: string | null
          ups_serie?: string | null
          ups_placa_activo?: string | null
          ups_observaciones?: string | null
          regulador_descripcion?: string | null
          regulador_serie?: string | null
          regulador_placa_activo?: string | null
          regulador_observaciones?: string | null
          retirados?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          plaza_id?: string
          cuadrilla_id?: string | null
          responsable_id?: string | null
          numero_orden?: number
          cr?: string
          nombre_tienda?: string
          energia?: string
          estado?: TiendaEstado
          fecha_instalacion?: string | null
          observaciones?: string | null
          factura_emitida_pagada?: boolean
          fecha_factura?: string | null
          folio_factura?: string | null
          monto_factura?: number | null
          ups_descripcion?: string | null
          ups_serie?: string | null
          ups_placa_activo?: string | null
          ups_observaciones?: string | null
          regulador_descripcion?: string | null
          regulador_serie?: string | null
          regulador_placa_activo?: string | null
          regulador_observaciones?: string | null
          retirados?: Json
          created_at?: string
          updated_at?: string
        }
      }
      usuarios: {
        Row: {
          id: string
          supabase_auth_id: string | null
          email: string
          nombre_completo: string
          role: UserRole
          plaza_id: string | null
          cuadrilla_id: string | null
          activo: boolean
          ultimo_acceso: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          supabase_auth_id?: string | null
          email: string
          nombre_completo: string
          role?: UserRole
          plaza_id?: string | null
          cuadrilla_id?: string | null
          activo?: boolean
          ultimo_acceso?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          supabase_auth_id?: string | null
          email?: string
          nombre_completo?: string
          role?: UserRole
          plaza_id?: string | null
          cuadrilla_id?: string | null
          activo?: boolean
          ultimo_acceso?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      presupuestos: {
        Row: {
          id: string
          plaza_id: string
          monto: number
          periodo: string
          fecha_inicio: string | null
          fecha_fin: string | null
          creado_por: string | null
          creado_en: string
          actualizado_en: string
        }
        Insert: {
          id?: string
          plaza_id: string
          monto: number
          periodo: string
          fecha_inicio?: string | null
          fecha_fin?: string | null
          creado_por?: string | null
          creado_en?: string
          actualizado_en?: string
        }
        Update: {
          id?: string
          plaza_id?: string
          monto?: number
          periodo?: string
          fecha_inicio?: string | null
          fecha_fin?: string | null
          creado_por?: string | null
          creado_en?: string
          actualizado_en?: string
        }
      }
      costes: {
        Row: {
          id: string
          plaza_id: string
          concepto: string
          monto: number
          categoria: string
          fecha: string
          factura_ref: string | null
          creado_por: string | null
          creado_en: string
        }
        Insert: {
          id?: string
          plaza_id: string
          concepto: string
          monto: number
          categoria: string
          fecha: string
          factura_ref?: string | null
          creado_por?: string | null
          creado_en?: string
        }
        Update: {
          id?: string
          plaza_id?: string
          concepto?: string
          monto?: number
          categoria?: string
          fecha?: string
          factura_ref?: string | null
          creado_por?: string | null
          creado_en?: string
        }
      }
    }
    Views: {
      v_kpis_plaza: {
        Row: {
          plaza_id: string
          plaza_nombre: string
          region: string
          plaza_estado: PlazaEstado
          total_tiendas: number
          tiendas_terminadas: number
          tiendas_en_proceso: number
          tiendas_incidencia: number
          tiendas_no_empezadas: number
          tiendas_facturadas: number
          pct_avance: number
          pct_facturacion: number
        }
      }
      v_kpis_cuadrilla: {
        Row: {
          cuadrilla_id: string
          cuadrilla_nombre: string
          plaza_id: string
          plaza_nombre: string
          cuadrilla_estado: CuadrillaEstado
          capacidad_maxima: number
          tiendas_asignadas: number
          tiendas_terminadas: number
          tiendas_en_proceso: number
          tiendas_incidencia: number
          tiendas_no_empezadas: number
          tiendas_facturadas: number
          eficiencia_terminadas: number
          eficiencia_facturadas: number
        }
      }
      v_kpis_responsable: {
        Row: {
          responsable_id: string
          responsable_nombre: string
          puesto: ResponsablePuesto
          cuadrilla_id: string | null
          cuadrilla_nombre: string | null
          plaza_id: string | null
          plaza_nombre: string | null
          tiendas_asignadas: number
          tiendas_terminadas: number
          tiendas_facturadas: number
          productividad: number
        }
      }
      v_kpis_economico: {
        Row: {
          plaza_id: string
          plaza_nombre: string
          presupuesto_total: number
          gasto_total: number
          variacion: number
          margen_porcentaje: number
        }
      }
    }
  }
}

// ============================================================================
// TIPOS DERIVADOS PARA LA APP
// ============================================================================

export type Plaza = Database['public']['Tables']['plazas']['Row']
export type PlazaInsert = Database['public']['Tables']['plazas']['Insert']
export type PlazaUpdate = Database['public']['Tables']['plazas']['Update']

export type Cuadrilla = Database['public']['Tables']['cuadrillas']['Row']
export type CuadrillaInsert = Database['public']['Tables']['cuadrillas']['Insert']
export type CuadrillaUpdate = Database['public']['Tables']['cuadrillas']['Update']

export type Responsable = Database['public']['Tables']['responsables']['Row']
export type ResponsableInsert = Database['public']['Tables']['responsables']['Insert']
export type ResponsableUpdate = Database['public']['Tables']['responsables']['Update']

export type Tienda = Database['public']['Tables']['tiendas']['Row']
export type TiendaInsert = Database['public']['Tables']['tiendas']['Insert']
export type TiendaUpdate = Database['public']['Tables']['tiendas']['Update']

export type Usuario = Database['public']['Tables']['usuarios']['Row']
export type UsuarioInsert = Database['public']['Tables']['usuarios']['Insert']
export type UsuarioUpdate = Database['public']['Tables']['usuarios']['Update']

export type KpiPlaza = Database['public']['Views']['v_kpis_plaza']['Row']
export type KpiCuadrilla = Database['public']['Views']['v_kpis_cuadrilla']['Row']
export type KpiResponsable = Database['public']['Views']['v_kpis_responsable']['Row']
export type KpiEconomico = Database['public']['Views']['v_kpis_economico']['Row']

export type Presupuesto = Database['public']['Tables']['presupuestos']['Row']
export type PresupuestoInsert = Database['public']['Tables']['presupuestos']['Insert']
export type PresupuestoUpdate = Database['public']['Tables']['presupuestos']['Update']

export type Coste = Database['public']['Tables']['costes']['Row']
export type CosteInsert = Database['public']['Tables']['costes']['Insert']
export type CosteUpdate = Database['public']['Tables']['costes']['Update']

// Tipos para retirados JSONB
export interface EquipoRetirado {
  descripcion: string
  serie: string
  placa: string
  estado: string
}

export interface TiendaRetirados {
  ups_1?: EquipoRetirado
  ups_2?: EquipoRetirado
  ups_3?: EquipoRetirado
  ups_4?: EquipoRetirado
  regulador_1?: EquipoRetirado
  regulador_2?: EquipoRetirado
}