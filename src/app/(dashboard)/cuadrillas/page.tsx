'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { DataTable, KpiCard } from '@/components/dashboard/common'
import { CuadrillaForm, ResponsableForm } from '@/components/cuadrillas/forms'
import { Cuadrilla, Responsable, Plaza, CuadrillaEstado, ResponsablePuesto } from '@/types/database'

export default function CuadrillasPage() {
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([])
  const [responsables, setResponsables] = useState<Responsable[]>([])
  const [plazas, setPlazas] = useState<Plaza[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'cuadrillas' | 'responsables'>('cuadrillas')
  const [editingCuadrilla, setEditingCuadrilla] = useState<Cuadrilla | null>(null)
  const [editingResponsable, setEditingResponsable] = useState<Responsable | null>(null)
  const [showForm, setShowForm] = useState<'cuadrilla' | 'responsable' | null>(null)

  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    async function fetchData() {
      const [c, r, p] = await Promise.all([
        supabase.from('cuadrillas').select('*').order('nombre'),
        supabase.from('responsables').select('*').order('nombre'),
        supabase.from('plazas').select('*'),
      ])
      setCuadrillas(c.data || [])
      setResponsables(r.data || [])
      setPlazas(p.data || [])
      setLoading(false)
    }
    fetchData()
  }, [supabase])

  const handleSaveCuadrilla = async (data: Partial<Cuadrilla>) => {
    if (editingCuadrilla) {
      const { error } = await supabase
        .from('cuadrillas')
        .update(data)
        .eq('id', editingCuadrilla.id)
      if (error) return alert(error.message)
      setCuadrillas(prev => prev.map(c => c.id === editingCuadrilla.id ? { ...c, ...data } : c))
    } else {
      const { error, data: newC } = await supabase
        .from('cuadrillas')
        .insert(data)
        .select()
        .single()
      if (error) return alert(error.message)
      setCuadrillas(prev => [...prev, newC!])
    }
    setEditingCuadrilla(null)
    setShowForm(null)
  }

  const handleSaveResponsable = async (data: Partial<Responsable>) => {
    if (editingResponsable) {
      const { error } = await supabase
        .from('responsables')
        .update(data)
        .eq('id', editingResponsable.id)
      if (error) return alert(error.message)
      setResponsables(prev => prev.map(r => r.id === editingResponsable.id ? { ...r, ...data } : r))
    } else {
      const { error, data: newR } = await supabase
        .from('responsables')
        .insert(data)
        .select()
        .single()
      if (error) return alert(error.message)
      setResponsables(prev => [...prev, newR!])
    }
    setEditingResponsable(null)
    setShowForm(null)
  }

  const handleDeleteCuadrilla = async (id: string) => {
    if (!confirm('¿Eliminar esta cuadrilla?')) return
    const { error } = await supabase.from('cuadrillas').delete().eq('id', id)
    if (error) return alert(error.message)
    setCuadrillas(prev => prev.filter(c => c.id !== id))
  }

  const handleDeleteResponsable = async (id: string) => {
    if (!confirm('¿Dar de baja a este responsable?')) return
    const { error } = await supabase
      .from('responsables')
      .update({ estado: 'inactiva', fecha_baja: new Date().toISOString().split('T')[0] })
      .eq('id', id)
    if (error) return alert(error.message)
    setResponsables(prev => prev.map(r => r.id === id ? { ...r, estado: 'inactiva' as CuadrillaEstado } : r))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  const totalCuadrillas = cuadrillas.length
  const activas = cuadrillas.filter(c => c.estado === 'activa').length
  const totalResponsables = responsables.filter(r => r.estado === 'activa').length
  const totalCapacidad = cuadrillas.reduce((s, c) => s + c.capacidad_maxima, 0)

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard title="Cuadrillas Totales" value={totalCuadrillas} subtitle={`${activas} activas`} color="blue" />
        <KpiCard title="Responsables Activos" value={totalResponsables} color="green" />
        <KpiCard title="Capacidad Total" value={totalCapacidad} subtitle="tiendas máximas" color="purple" />
        <KpiCard title="Plazas" value={plazas.length} color="orange" />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4" aria-label="Tabs">
          {[
            { id: 'cuadrillas', label: 'Cuadrillas' },
            { id: 'responsables', label: 'Responsables' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id as any); setShowForm(null); }}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'cuadrillas' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle>Cuadrillas</CardTitle>
              <Button onClick={() => { setEditingCuadrilla(null); setShowForm('cuadrilla'); }}>
                Nueva Cuadrilla
              </Button>
            </CardHeader>
            <CardContent>
              {showForm === 'cuadrilla' ? (
                <CuadrillaForm
                  cuadrilla={editingCuadrilla || undefined}
                  plazas={plazas.map(p => ({ id: p.id, nombre: p.nombre }))}
                  onSave={handleSaveCuadrilla}
                  onCancel={() => { setEditingCuadrilla(null); setShowForm(null); }}
                />
              ) : (
                <DataTable
                  columns={[
                    { key: 'nombre', header: 'Nombre' },
                    { key: 'plaza_id', header: 'Plaza', render: (c) => plazas.find(p => p.id === c.plaza_id)?.nombre || '' },
                    { key: 'estado', header: 'Estado', render: (c) => (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        c.estado === 'activa' ? 'bg-green-100 text-green-800' :
                        c.estado === 'pausada' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>{c.estado}</span>
                    )},
                    { key: 'capacidad_maxima', header: 'Capacidad Máx.' },
                    { 
                      key: 'actions', 
                      header: 'Acciones',
                      render: (c) => (
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => { setEditingCuadrilla(c); setShowForm('cuadrilla'); }}>
                            Editar
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDeleteCuadrilla(c.id)}>
                            Eliminar
                          </Button>
                        </div>
                      )
                    },
                  ]}
                  data={cuadrillas}
                  keyExtractor={c => c.id}
                />
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'responsables' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle>Responsables</CardTitle>
              <Button onClick={() => { setEditingResponsable(null); setShowForm('responsable'); }}>
                Nuevo Responsable
              </Button>
            </CardHeader>
            <CardContent>
              {showForm === 'responsable' ? (
                <ResponsableForm
                  responsable={editingResponsable || undefined}
                  cuadrillas={cuadrillas}
                  onSave={handleSaveResponsable}
                  onCancel={() => { setEditingResponsable(null); setShowForm(null); }}
                />
              ) : (
                <DataTable
                  columns={[
                    { key: 'nombre', header: 'Nombre', render: (r) => `${r.nombre} ${r.apellido}` },
                    { key: 'puesto', header: 'Puesto', render: (r) => r.puesto.charAt(0).toUpperCase() + r.puesto.slice(1) },
                    { key: 'cuadrilla_id', header: 'Cuadrilla', render: (r) => cuadrillas.find(c => c.id === r.cuadrilla_id)?.nombre || 'Sin asignar' },
                    { key: 'telefono', header: 'Teléfono' },
                    { key: 'email', header: 'Email' },
                    { key: 'estado', header: 'Estado', render: (r) => (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        r.estado === 'activa' ? 'bg-green-100 text-green-800' :
                        r.estado === 'pausada' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>{r.estado}</span>
                    )},
                    { key: 'fecha_ingreso', header: 'Ingreso' },
                    { 
                      key: 'actions', 
                      header: 'Acciones',
                      render: (r) => (
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => { setEditingResponsable(r); setShowForm('responsable'); }}>
                            Editar
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDeleteResponsable(r.id)}>
                            Dar de Baja
                          </Button>
                        </div>
                      )
                    },
                  ]}
                  data={responsables}
                  keyExtractor={r => r.id}
                />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}