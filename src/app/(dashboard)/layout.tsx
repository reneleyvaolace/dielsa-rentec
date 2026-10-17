'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { useAuth } from '@/lib/auth/AuthContext'
import { UserRole } from '@/types/database'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', roles: ['supervisor', 'operador', 'finanzas', 'coordinador'] as UserRole[] },
  { name: 'Operador', href: '/operador', roles: ['supervisor', 'operador', 'coordinador'] as UserRole[] },
  { name: 'Finanzas', href: '/finanzas', roles: ['supervisor', 'finanzas', 'coordinador'] as UserRole[] },
  { name: 'Cuadrillas', href: '/cuadrillas', roles: ['supervisor', 'operador', 'coordinador'] as UserRole[] },
  { name: 'Reportes', href: '/reportes', roles: ['supervisor', 'finanzas', 'coordinador'] as UserRole[] },
  { name: 'Economico', href: '/economico', roles: ['supervisor', 'finanzas', 'coordinador'] as UserRole[] },
  { name: 'Admin', href: '/admin', roles: ['supervisor'] as UserRole[] },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { profile, user, loading, signOut, hasRole } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  // Si hay usuario autenticado pero aún no se carga el perfil, seguir mostrando loading
  if (!profile && !user) {
    return null // Middleware redirige a login
  }

  const userRole = profile?.role || 'supervisor'

  const filteredNav = navigation.filter(item =>
    item.roles.includes(userRole)
  )

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 hidden lg:block">
        <div className="flex h-16 items-center px-6 border-b border-gray-200">
          <span className="text-xl font-bold text-primary-600">Dielsa - Rentec</span>
        </div>
        <nav className="p-4 space-y-1" aria-label="Main navigation">
          {filteredNav.map(item => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname === item.href
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{profile?.nombre_completo || 'Usuario'}</p>
              <p className="text-xs text-gray-500 capitalize">{profile?.role || ''}</p>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleSignOut}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Cerrar sesión"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-16 bg-white border-b border-gray-200">
        <div className="flex h-full items-center justify-between px-4">
          <span className="text-lg font-bold text-primary-600">Dielsa - Rentec</span>
        </div>
      </header>

      {/* Main content */}
      <main className="lg:pl-64 pt-16 lg:pt-0 min-h-screen">
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  )
}