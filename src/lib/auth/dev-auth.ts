'use client'

import { User, Session } from '@supabase/supabase-js'
import { Usuario, UserRole } from '@/types/database'

export interface DevUser {
  id: string
  email: string
  password: string
  role: UserRole
  nombre_completo: string
  plaza_id: string | null
  cuadrilla_id: string | null
}

export const DEV_USERS: DevUser[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'supervisor@local.test',
    password: 'password123',
    role: 'supervisor',
    nombre_completo: 'Supervisor General',
    plaza_id: null,
    cuadrilla_id: null,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'operador@local.test',
    password: 'password123',
    role: 'operador',
    nombre_completo: 'Operador Dielsa - Rentec',
    plaza_id: 'plaza-poza-rica',
    cuadrilla_id: null,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'finanzas@local.test',
    password: 'password123',
    role: 'finanzas',
    nombre_completo: 'Finanzas Dielsa - Rentec',
    plaza_id: 'plaza-poza-rica',
    cuadrilla_id: null,
  },
]

export function authenticateDevUser(email: string, password: string): DevUser | null {
  return DEV_USERS.find(u => u.email === email && u.password === password) || null
}

export function devUserToProfile(devUser: DevUser): Usuario {
  return {
    id: devUser.id,
    supabase_auth_id: devUser.id,
    email: devUser.email,
    nombre_completo: devUser.nombre_completo,
    role: devUser.role,
    plaza_id: devUser.plaza_id,
    cuadrilla_id: devUser.cuadrilla_id,
    activo: true,
    ultimo_acceso: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

export function makeDevUser(devUser: DevUser): User {
  return {
    id: devUser.id,
    email: devUser.email,
    email_confirmed_at: new Date().toISOString(),
    phone: null,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    aud: 'authenticated',
    confirmation_token: null,
    confirmation_sent_at: null,
    recovery_token: null,
    recovery_sent_at: null,
    email_change_token: null,
    email_change_sent_at: null,
    phone_change_token: '',
    phone_change: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    identities: [],
    is_anonymous: false,
    role: 'authenticated',
  } as unknown as User
}

export function makeDevSession(devUser: DevUser): Session {
  return {
    access_token: 'dev-access-token',
    refresh_token: 'dev-refresh-token',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: 'bearer',
    user: makeDevUser(devUser),
  } as unknown as Session
}
