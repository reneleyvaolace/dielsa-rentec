'use client'

import { createClient } from '@/lib/supabase/client'
import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EstadoBadge } from '@/components/dashboard/EstadoBadge'
import { ModalEditarTienda } from '@/components/dashboard/ModalEditarTienda'
import { useAuth } from '@/lib/auth/AuthContext'
import { calcularEstadoTienda } from '@/lib/colors'
import { tieneAlcanceTotal, NOMBRE_ROL } from '@/lib/permisos'
import { Tienda } from '@/types/database'

async function getTiendas() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('tiendas')
    .select('*')
    .order('numero_orden')

  if (error) throw error
  return (data || []) as Tienda[]
}

export default function OperadorPage() {
  const { profile, user, loading: authLoading } = useAuth()
  const [tiendas, setTiendas] = useState<Tienda[]>([])
  const [tiendaSeleccionada, setTiendaSeleccionada] = useState<Tienda | null>(null)
  const [loading, setLoading] = useState(true)

  const cargar = useCallback(() => {
    setLoading(true)
    return getTiendas()
      .then(setTiendas)
      .catch(err => console.error('Error cargando tiendas:', err))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!profile && !user) {
    return null // Middleware redirige a login
  }

  const role = profile?.role
  const alcanceTotal = tieneAlcanceTotal(role)

  // Espacio único: quien no tiene alcance total solo ve su plaza asignada
  const tiendasVisibles = alcanceTotal
    ? tiendas
    : tiendas.filter(t => t.plaza_id === profile?.plaza_id)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {role ? NOMBRE_ROL[role] : 'Usuario'} — Captura y edición
          </h1>
          <p className="text-gray-600">
            {alcanceTotal
              ? 'Ves todas las plazas del proyecto.'
              : 'Ves únicamente las tiendas de tu plaza asignada.'}
          </p>
        </div>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
          {tiendasVisibles.length} tienda{tiendasVisibles.length === 1 ? '' : 's'} visible
          {tiendasVisibles.length === 1 ? '' : 's'}
        </span>
      </header>

      {tiendasVisibles.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            No hay tiendas asignadas a tu espacio. Contacta a tu supervisor.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiendasVisibles.map(tienda => (
            <Card key={tienda.id}>
              <CardHeader>
                <CardTitle className="text-base">{tienda.nombre_tienda}</CardTitle>
                <p className="text-xs text-gray-500">CR: {tienda.cr}</p>
              </CardHeader>
              <CardContent>
                <div className="mb-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Estado:</span>
                    <EstadoBadge estado={calcularEstadoTienda(tienda)} size="sm" />
                  </div>
                  <p className="text-sm text-gray-600">
                    Fecha instalación: {tienda.fecha_instalacion || '—'}
                  </p>
                  <p className="text-sm text-gray-600">
                    Factura:{' '}
                    {tienda.factura_emitida_pagada ? (
                      <span className="font-medium text-green-700">Emitida y pagada</span>
                    ) : (
                      <span className="font-medium text-amber-700">Pendiente</span>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => setTiendaSeleccionada(tienda)}
                >
                  Editar tienda
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tiendaSeleccionada && role && (
        <ModalEditarTienda
          tienda={tiendaSeleccionada}
          role={role}
          onClose={() => setTiendaSeleccionada(null)}
          onSaved={() => {
            cargar()
            setTiendaSeleccionada(null)
          }}
        />
      )}
    </div>
  )
}
