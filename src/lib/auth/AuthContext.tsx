'use client'

import { createContext, useContext, useCallback, useEffect, useMemo, useState, ReactNode } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { Usuario, UserRole } from '@/types/database'
import {
  authenticateDevUser,
  devUserToProfile,
  makeDevUser,
  makeDevSession,
  DEV_USERS,
} from '@/lib/auth/dev-auth'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Usuario | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  hasRole: (roles: UserRole[]) => boolean
  canAccess: (plazaId?: string, cuadrillaId?: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const IS_DEV_AUTH = process.env.NEXT_PUBLIC_DEV_AUTH === 'true'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = useMemo(() => createClient(), [])

  const fetchProfile = useCallback(async (userId: string) => {
    if (IS_DEV_AUTH) {
      const devUser = DEV_USERS.find(u => u.id === userId)
      if (devUser) {
        setProfile(devUserToProfile(devUser))
      } else {
        setProfile(null)
      }
      setLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('supabase_auth_id', userId)
        .single()

      if (error) throw error
      setProfile(data)
    } catch (err) {
      console.error('Error fetching profile:', err)
      setProfile(null)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    if (IS_DEV_AUTH) {
      // Modo desarrollo: no hay sesión persistente, se requiere login explícito
      setLoading(false)
      return
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setLoading(false)
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        await fetchProfile(session.user.id)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [supabase, fetchProfile])

  const signIn = async (email: string, password: string) => {
    if (IS_DEV_AUTH) {
      // Los usuarios del sistema usan solo username (ej: 'supervisor')
      // Supabase Auth espera email ficticio (ej: 'supervisor@local.test')
      const supabaseEmail = email.includes('@') ? email : `${email}@local.test`
      const devUser = authenticateDevUser(supabaseEmail, password)
      if (devUser) {
        const devSession = makeDevSession(devUser)
        const devUserObj = makeDevUser(devUser)
        setUser(devUserObj)
        setSession(devSession)
        setProfile(devUserToProfile(devUser))
        setLoading(false)
        return { error: null as Error | null }
      }
      return { error: new Error('Credenciales inválidas. Verifica tu usuario y contraseña.') }
    }

    // Supabase Auth espera email ficticio (ej: 'supervisor@local.test')
    const supabaseEmail = email.includes('@') ? email : `${email}@local.test`
    const { error } = await supabase.auth.signInWithPassword({ email: supabaseEmail, password })
    return { error: error as Error | null }
  }

  const signOut = async () => {
    if (!IS_DEV_AUTH) {
      await supabase.auth.signOut()
    }
    setUser(null)
    setSession(null)
    setProfile(null)
    setLoading(false)
  }

  const hasRole = (roles: UserRole[]) => {
    return profile ? roles.includes(profile.role) : false
  }

  const canAccess = (plazaId?: string, cuadrillaId?: string) => {
    if (!profile) return false
    if (profile.role === 'supervisor') return true
    if (plazaId && profile.plaza_id !== plazaId) return false
    if (cuadrillaId && profile.cuadrilla_id !== cuadrillaId) return false
    return true
  }

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signIn, signOut, hasRole, canAccess }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}