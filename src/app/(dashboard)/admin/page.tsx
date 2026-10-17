'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { DataTable, KpiCard } from '@/components/dashboard/common'
import { Usuario, UserRole, Plaza } from '@/types/database'

export default function AdminPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [plazas, setPlazas] = useState<Plaza[]>([])
  const [loading, setLoading] = useState(true)
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    nombre_completo: '',
    role: 'operador' as UserRole,
    plaza_id: '',
    cuadrilla_id: '',
  })
  const [formLoading, setFormLoading] = useState(false)

  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    async function fetchData() {
      const [u, p] = await Promise.all([
        supabase.from('usuarios').select('*').order('created_at', { ascending: false }),
        supabase.from('plazas').select('*'),
      ])
      setUsuarios(u.data || [])
      setPlazas(p.data || [])
      setLoading(false)
    }
    fetchData()
  }, [supabase])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormLoading(true)
    
    const data = {
      ...formData,
      plaza_id: formData.plaza_id || null,
      cuadrilla_id: formData.cuadrilla_id || null,
    }

    if (editingUsuario) {
      const { error } = await supabase
        .from('usuarios')
        .update(data)
        .eq('id', editingUsuario.id)
      if (error) return alert(error.message)
      setUsuarios(prev => prev.map(u => u.id === editingUsuario.id ? { ...u, ...data } : u))
    } else {
      const { error, data: newU } = await supabase
        .from('usuarios')
        .insert(data)
        .select()
        .single()
      if (error) return alert(error.message)
      setUsuarios(prev => [newU!, ...prev])
    }
    setEditingUsuario(null)
    setShowForm(false)
    setFormData({ email: '', nombre_completo: '', role: 'operador', plaza_id: '', cuadrilla_id: '' })
    setFormLoading(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Desactivar este usuario?')) return
    const { error } = await supabase
      .from('usuarios')
      .update({ activo: false })
      .eq('id', id)
    if (error) return alert(error.message)
    setUsuarios(prev => prev.map(u => u.id === id ? { ...u, activo: false } : u))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Administración de Usuarios</h1>
          <p className="text-gray-500">Gestiona accesos y roles del sistema</p>
        </div>
        <Button onClick={() => { setEditingUsuario(null); setFormData({ email: '', nombre_completo: '', role: 'operador', plaza_id: '', cuadrilla_id: '' }); setShowForm(true); }}>
          Nuevo Usuario
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4 max-w-md">
              <Input
                label="Email"
                type="email"
                value={formData.email}
                onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                required
              />
              <Input
                label="Nombre Completo"
                value={formData.nombre_completo}
                onChange={e => setFormData(prev => ({ ...prev, nombre_completo: e.target.value }))}
                required
              />
              <Select
                label="Rol"
                value={formData.role}
                onChange={e => setFormData(prev => ({ ...prev, role: e.target.value as UserRole }))}
                options={[
                  { value: 'supervisor', label: 'Supervisor (Acceso Total)' },
                  { value: 'operador', label: 'Operador (Su Plaza)' },
                  { value: 'finanzas', label: 'Finanzas (Facturación)' },
                ]}
              />
              <Select
                label="Plaza (opcional para Supervisor)"
                value={formData.plaza_id}
                onChange={e => setFormData(prev => ({ ...prev, plaza_id: e.target.value }))}
                options={[{ value: '', label: 'Todas (Solo Supervisor)' }, ...plazas.map(p => ({ value: p.id, label: p.nombre }))]}
              />
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => { setEditingUsuario(null); setShowForm(false); }} disabled={formLoading}>
                  Cancelar
                </Button>
                <Button type="submit" loading={formLoading}>
                  {editingUsuario ? 'Actualizar' : 'Crear'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Usuarios del Sistema ({usuarios.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={[
              { key: 'nombre_completo', header: 'Nombre' },
              { key: 'email', header: 'Email' },
              { key: 'role', header: 'Rol', render: (u) => (
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  u.role === 'supervisor' ? 'bg-purple-100 text-purple-800' :
                  u.role === 'operador' ? 'bg-blue-100 text-blue-800' :
                  'bg-green-100 text-green-800'
                }`}>{u.role}</span>
              )},
              { key: 'plaza_id', header: 'Plaza', render: (u) => u.plaza_id ? plazas.find(p => p.id === u.plaza_id)?.nombre : 'Todas' },
              { key: 'activo', header: 'Estado', render: (u) => (
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  u.activo ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>{u.activo ? 'Activo' : 'Inactivo'}</span>
              )},
              { key: 'ultimo_acceso', header: 'Último Acceso', render: (u) => u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleDateString('es-MX') : 'Nunca' },
              { 
                key: 'actions', 
                header: 'Acciones',
                render: (u) => (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setFormData({ email: u.email, nombre_completo: u.nombre_completo, role: u.role, plaza_id: u.plaza_id || '', cuadrilla_id: u.cuadrilla_id || '' }); setEditingUsuario(u); setShowForm(true); }}>
                      Editar
                    </Button>
                    {u.activo && (
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(u.id)}>
                        Desactivar
                      </Button>
                    )}
                  </div>
                )
              },
            ]}
            data={usuarios}
            keyExtractor={u => u.id}
          />
        </CardContent>
      </Card>
    </div>
  )
}