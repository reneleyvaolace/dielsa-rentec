'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { RealtimeChannel } from '@supabase/supabase-js'
import { Tienda, Cuadrilla, Responsable, Plaza } from '@/types/database'

interface UseRealtimeOptions<T> {
  table: string
  filter?: string
  onInsert?: (payload: { new: T }) => void
  onUpdate?: (payload: { new: T; old: T }) => void
  onDelete?: (payload: { old: T }) => void
  enabled?: boolean
}

export function useRealtime<T>({
  table,
  filter,
  onInsert,
  onUpdate,
  onDelete,
  enabled = true,
}: UseRealtimeOptions<T>) {
  const [channel, setChannel] = useState<RealtimeChannel | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!enabled) return

    const supabase = createClient()
    const newChannel = supabase
      .channel(`realtime:${table}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter,
        },
        (payload) => {
          switch (payload.eventType) {
            case 'INSERT':
              onInsert?.(payload as unknown as { new: T })
              break
            case 'UPDATE':
              onUpdate?.(payload as unknown as { new: T; old: T })
              break
            case 'DELETE':
              onDelete?.(payload as unknown as { old: T })
              break
          }
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    setChannel(newChannel)

    return () => {
      supabase.removeChannel(newChannel)
    }
  }, [table, filter, onInsert, onUpdate, onDelete, enabled])

  return { isConnected }
}

// Hooks especializados para cada entidad
export function useTiendasRealtime(
  plazaId: string,
  callbacks: {
    onInsert?: (payload: { new: Tienda }) => void
    onUpdate?: (payload: { new: Tienda; old: Tienda }) => void
    onDelete?: (payload: { old: Tienda }) => void
  }
) {
  return useRealtime<Tienda>({
    table: 'tiendas',
    filter: `plaza_id=eq.${plazaId}`,
    ...callbacks,
  })
}

export function useCuadrillasRealtime(
  plazaId: string,
  callbacks: {
    onInsert?: (payload: { new: Cuadrilla }) => void
    onUpdate?: (payload: { new: Cuadrilla; old: Cuadrilla }) => void
    onDelete?: (payload: { old: Cuadrilla }) => void
  }
) {
  return useRealtime<Cuadrilla>({
    table: 'cuadrillas',
    filter: `plaza_id=eq.${plazaId}`,
    ...callbacks,
  })
}

export function useResponsablesRealtime(
  cuadrillaId: string,
  callbacks: {
    onInsert?: (payload: { new: Responsable }) => void
    onUpdate?: (payload: { new: Responsable; old: Responsable }) => void
    onDelete?: (payload: { old: Responsable }) => void
  }
) {
  return useRealtime<Responsable>({
    table: 'responsables',
    filter: `cuadrilla_id=eq.${cuadrillaId}`,
    ...callbacks,
  })
}

export function usePlazasRealtime(
  callbacks: {
    onInsert?: (payload: { new: Plaza }) => void
    onUpdate?: (payload: { new: Plaza; old: Plaza }) => void
    onDelete?: (payload: { old: Plaza }) => void
  }
) {
  return useRealtime<Plaza>({
    table: 'plazas',
    ...callbacks,
  })
}