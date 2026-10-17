'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { useAuth } from '@/lib/auth/AuthContext'

interface LoginFormProps {
  redirect: string
}

export function LoginForm({ redirect }: LoginFormProps) {
  const router = useRouter()
  const { signIn, loading: authLoading, profile } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Si ya hay sesión activa, redirigir al dashboard
    if (!authLoading && profile) {
      router.push(redirect)
    }
  }, [authLoading, profile, redirect, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await signIn(email, password)
    if (error) {
      setError(error.message || 'Credenciales inválidas. Verifica tu email y contraseña.')
      setLoading(false)
    } else {
      router.push(redirect)
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Dielsa - Rentec</CardTitle>
          <p className="text-gray-500 mt-1">Inicia sesión para continuar</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg" role="alert">
                {error}
              </div>
            )}
            <Input
              label="Usuario"
              type="text"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="supervisor"
              required
              autoComplete="username"
            />
            <Input
              label="Contraseña"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
            <Button type="submit" className="w-full" loading={loading || authLoading}>
              Iniciar Sesión
            </Button>
          </form>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
            <p className="font-medium mb-2">Usuarios de prueba (usuario / contraseña):</p>
            <ul className="space-y-1">
              <li><strong>supervisor</strong> / password123 (Supervisor - ve todo)</li>
              <li><strong>operador</strong> / password123 (Operador - Poza Rica)</li>
              <li><strong>finanzas</strong> / password123 (Finanzas - Poza Rica)</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}