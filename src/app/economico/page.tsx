'use client'

import { useState, useEffect } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth/AuthContext'

interface Presupuesto {
  id: string
  plaza_id: string
  monto: number
  periodo: string
  fecha_inicio: string | null
  fecha_fin: string | null
  creado_por: string | null
  creado_en: string
  plazas?: { nombre: string } | null
}

interface Coste {
  id: string
  plaza_id: string
  concepto: string
  monto: number
  categoria: string
  fecha: string
  factura_ref: string | null
  creado_por: string | null
  creado_en: string
  plazas?: { nombre: string } | null
}

interface Plaza {
  id: string
  nombre: string
}

export default function EconomicoPage() {
  const { profile, user, hasRole, signOut } = useAuth()
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([])
  const [costes, setCostes] = useState<Coste[]>([])
  const [plazas, setPlazas] = useState<Plaza[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mostrarFormPresupuesto, setMostrarFormPresupuesto] = useState(false)
  const [mostrarFormCoste, setMostrarFormCoste] = useState(false)
  const [formPresupuesto, setFormPresupuesto] = useState({
    plaza_id: '',
    monto: '',
    periodo: '',
    fecha_inicio: '',
    fecha_fin: '',
  })
  const [formCoste, setFormCoste] = useState({
    plaza_id: '',
    concepto: '',
    monto: '',
    categoria: 'equipos',
    fecha: '',
    factura_ref: '',
  })

  // Verificar acceso: usuario autenticado con rol supervisor o finanzas
  // Si profile no está cargado aún (usuarios tabla vacía), permitir acceso
  // basado en autenticación para no bloquear al usuario
  const puedeAcceder =
    profile ? hasRole(['supervisor', 'finanzas']) : !!user

  useEffect(() => {
    if (!puedeAcceder) {
      setError('No tiene permisos para acceder a este módulo')
      setLoading(false)
      return
    }
    setError(null)
    cargarDatos()
    cargarPlazas()
  }, [puedeAcceder, user])

  const cargarDatos = async () => {
    try {
      const [respPres, respCos] = await Promise.all([
        fetch('/api/economico/presupuestos'),
        fetch('/api/economico/costes'),
      ])
      const dataPres = await respPres.json()
      const dataCos = await respCos.json()
      setPresupuestos(dataPres.data || [])
      setCostes(dataCos.data || [])
    } catch (err) {
      setError('Error cargando datos: ' + (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const cargarPlazas = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('plazas')
        .select('id, nombre')
        .order('nombre')
      if (error) throw error
      setPlazas((data || []) as Plaza[])
    } catch (err) {
      console.error('Error cargando plazas:', err)
    }
  }

  const presupuestoTotal = presupuestos.reduce((sum, p) => sum + p.monto, 0)
  const gastoTotal = costes.reduce((sum, c) => sum + c.monto, 0)
  const variacion = presupuestoTotal - gastoTotal
  const margen = presupuestoTotal > 0 ? (variacion / presupuestoTotal) * 100 : 0

  const crearPresupuesto = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const resp = await fetch('/api/economico/presupuestos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plaza_id: formPresupuesto.plaza_id,
          monto: parseFloat(formPresupuesto.monto),
          periodo: formPresupuesto.periodo,
          fecha_inicio: formPresupuesto.fecha_inicio || null,
          fecha_fin: formPresupuesto.fecha_fin || null,
        }),
      })
      if (!resp.ok) throw new Error('Error creando presupuesto')
      setFormPresupuesto({ plaza_id: '', monto: '', periodo: '', fecha_inicio: '', fecha_fin: '' })
      setMostrarFormPresupuesto(false)
      cargarDatos()
    } catch (err) {
      alert('Error creando presupuesto: ' + (err as Error).message)
    }
  }

  const crearCoste = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const resp = await fetch('/api/economico/costes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plaza_id: formCoste.plaza_id,
          concepto: formCoste.concepto,
          monto: parseFloat(formCoste.monto),
          categoria: formCoste.categoria,
          fecha: formCoste.fecha,
          factura_ref: formCoste.factura_ref || null,
        }),
      })
      if (!resp.ok) throw new Error('Error creando coste')
      setFormCoste({ plaza_id: '', concepto: '', monto: '', categoria: 'equipos', fecha: '', factura_ref: '' })
      setMostrarFormCoste(false)
      cargarDatos()
    } catch (err) {
      alert('Error creando coste: ' + (err as Error).message)
    }
  }

  const categorias: { value: string; label: string }[] = [
    { value: 'equipos', label: 'Equipos' },
    { value: 'instalacion', label: 'Instalación' },
    { value: 'mantenimiento', label: 'Mantenimiento' },
    { value: 'otro', label: 'Otro' },
  ]

  if (!puedeAcceder || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {error ? (
          <div className="p-4 text-red-600 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        ) : (
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-600 border-t-transparent" />
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Módulo Económico</h1>
          <p className="text-gray-600">Control de presupuestos y costes por plaza</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setMostrarFormPresupuesto(true)}
            variant="outline"
          >
            + Presupuesto
          </Button>
          <Button
            onClick={() => setMostrarFormCoste(true)}
            variant="outline"
          >
            + Coste
          </Button>
          <Button onClick={signOut}>Cerrar sesión</Button>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-gray-600">Presupuesto Total</p>
            <p className="text-2xl font-bold text-gray-900">
              ${presupuestoTotal.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-gray-600">Gasto Total</p>
            <p className="text-2xl font-bold text-gray-900">
              ${gastoTotal.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-gray-600">Variación</p>
            <p className={`text-2xl font-bold ${
              variacion >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              ${variacion.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-gray-600">Margen</p>
            <p className={`text-2xl font-bold ${
              margen >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {margen.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Presupuestos */}
        <Card>
          <CardHeader>
            <CardTitle>Presupuestos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {presupuestos.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay presupuestos registrados
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                      <th className="px-4 py-3">Plaza</th>
                      <th className="px-4 py-3">Monto</th>
                      <th className="px-4 py-3">Período</th>
                      <th className="px-4 py-3">Fecha Inicio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {presupuestos.map(p => (
                      <tr key={p.id} className="text-gray-900">
                        <td className="px-4 py-3">
                          {p.plazas?.nombre || p.plaza_id}
                        </td>
                        <td className="px-4 py-3">
                          ${p.monto.toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-4 py-3">{p.periodo}</td>
                        <td className="px-4 py-3">
                          {p.fecha_inicio || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Costes */}
        <Card>
          <CardHeader>
            <CardTitle>Costes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {costes.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No hay costes registrados
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                      <th className="px-4 py-3">Plaza</th>
                      <th className="px-4 py-3">Concepto</th>
                      <th className="px-4 py-3">Monto</th>
                      <th className="px-4 py-3">Categoría</th>
                      <th className="px-4 py-3">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {costes.map(c => (
                      <tr key={c.id} className="text-gray-900">
                        <td className="px-4 py-3">
                          {c.plazas?.nombre || c.plaza_id}
                        </td>
                        <td className="px-4 py-3">{c.concepto}</td>
                        <td className="px-4 py-3">
                          ${c.monto.toLocaleString('es-MX', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-4 py-3">{c.categoria}</td>
                        <td className="px-4 py-3">{c.fecha}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CardContent>
        </Card>
      {/* Formulario Presupuesto */}
      {mostrarFormPresupuesto && (
        <Card className="mt-8 max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Nuevo Presupuesto</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={crearPresupuesto} className="space-y-4">
              <Select
                label="Plaza"
                value={formPresupuesto.plaza_id}
                onChange={(e) =>
                  setFormPresupuesto({
                    ...formPresupuesto,
                    plaza_id: (e.target as HTMLSelectElement).value,
                  })
                }
                options={plazas.map(p => ({ value: p.id, label: p.nombre }))}
                placeholder="Seleccionar plaza"
                required
              />
              <Input
                label="Monto (MXN)"
                type="number"
                step="0.01"
                value={formPresupuesto.monto}
                onChange={(e) =>
                  setFormPresupuesto({
                    ...formPresupuesto,
                    monto: e.target.value,
                  })
                }
                placeholder="0.00"
                required
              />
              <Input
                label="Período (ej: 2026-10)"
                value={formPresupuesto.periodo}
                onChange={(e) =>
                  setFormPresupuesto({
                    ...formPresupuesto,
                    periodo: e.target.value,
                  })
                }
                placeholder="2026-10"
                required
              />
              <Input
                label="Fecha Inicio"
                type="date"
                value={formPresupuesto.fecha_inicio}
                onChange={(e) =>
                  setFormPresupuesto({
                    ...formPresupuesto,
                    fecha_inicio: e.target.value,
                  })
                }
              />
              <Input
                label="Fecha Fin"
                type="date"
                value={formPresupuesto.fecha_fin}
                onChange={(e) =>
                  setFormPresupuesto({
                    ...formPresupuesto,
                    fecha_fin: e.target.value,
                  })
                }
              />
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMostrarFormPresupuesto(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit">Guardar Presupuesto</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Formulario Coste */}
      {mostrarFormCoste && (
        <Card className="mt-8 max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>Nuevo Coste</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={crearCoste} className="space-y-4">
              <Select
                label="Plaza"
                value={formCoste.plaza_id}
                onChange={(e) =>
                  setFormCoste({
                    ...formCoste,
                    plaza_id: (e.target as HTMLSelectElement).value,
                  })
                }
                options={plazas.map(p => ({ value: p.id, label: p.nombre }))}
                placeholder="Seleccionar plaza"
                required
              />
              <Input
                label="Concepto"
                value={formCoste.concepto}
                onChange={(e) =>
                  setFormCoste({ ...formCoste, concepto: e.target.value })
                }
                placeholder="Ej: Compra de UPS"
                required
              />
              <Input
                label="Monto (MXN)"
                type="number"
                step="0.01"
                value={formCoste.monto}
                onChange={(e) =>
                  setFormCoste({ ...formCoste, monto: e.target.value })
                }
                placeholder="0.00"
                required
              />
              <Select
                label="Categoría"
                value={formCoste.categoria}
                onChange={(e) =>
                  setFormCoste({ ...formCoste, categoria: e.target.value })
                }
                options={categorias}
                required
              />
              <Input
                label="Fecha"
                type="date"
                value={formCoste.fecha}
                onChange={(e) =>
                  setFormCoste({ ...formCoste, fecha: e.target.value })
                }
                required
              />
              <Input
                label="Referencia Factura (opcional)"
                value={formCoste.factura_ref}
                onChange={(e) =>
                  setFormCoste({ ...formCoste, factura_ref: e.target.value })
                }
              />
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMostrarFormCoste(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit">Guardar Coste</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  )
}
