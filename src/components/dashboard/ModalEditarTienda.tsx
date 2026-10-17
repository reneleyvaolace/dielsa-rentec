'use client'

import { useCallback, useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { createClient } from '@/lib/supabase/client'
import { puedeEditar, NOMBRE_ROL } from '@/lib/permisos'
import { UserRole, Tienda, TiendaEstado } from '@/types/database'

type TipoEquipo = 'UPS' | 'REGULADOR'

interface EquipoFila {
  id?: string
  tipo: TipoEquipo
  descripcion: string
  serie: string
  placa: string
  obs: string
}

interface FormState {
  fechaInstalacion: string
  estado: TiendaEstado
  obsGenerales: string
  equipos: EquipoFila[]
  folio: string
  fechaFactura: string
  monto: string
  estadoFactura: string
}

const ESTADOS_FACTURA = [
  { value: 'Pendiente', label: 'Pendiente' },
  { value: 'Emitida', label: 'Emitida' },
  { value: 'Pagada', label: 'Pagada' },
]

const ESTADOS_TIENDA = [
  { value: 'no_empezada', label: 'No empezada' },
  { value: 'en_proceso', label: 'En proceso' },
  { value: 'incidencia', label: 'Incidencia / Garantía' },
  { value: 'terminada', label: 'Terminada' },
]

const TIPOS_EQUIPO = [
  { value: 'UPS', label: 'UPS' },
  { value: 'REGULADOR', label: 'Regulador' },
]

interface ModalEditarTiendaProps {
  tienda: Tienda
  role: UserRole
  onClose: () => void
  onSaved: () => void
}

export function ModalEditarTienda({ tienda, role, onClose, onSaved }: ModalEditarTiendaProps) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [form, setForm] = useState<FormState>({
    fechaInstalacion: tienda.fecha_instalacion || '',
    estado: tienda.estado,
    obsGenerales: tienda.observaciones || '',
    equipos: [],
    folio: '',
    fechaFactura: '',
    monto: '0',
    estadoFactura: 'Pendiente',
  })
  const [equiposOriginales, setEquiposOriginales] = useState<string[]>([])

  const puedeGenerales = puedeEditar(role, 'generales')
  const puedeEquipos = puedeEditar(role, 'equipos')
  const puedeFacturacion = puedeEditar(role, 'facturacion')
  const puedeTodo = puedeGenerales || puedeEquipos || puedeFacturacion
  const modoDev = process.env.NEXT_PUBLIC_DEV_AUTH === 'true'

  const cargarDatos = useCallback(async () => {
    setLoading(true)
    try {
      const supabase = createClient()

      const { data: equipos } = await supabase
        .from('equipos_instalados')
        .select('*')
        .eq('sitio_id', tienda.id)
        .order('tipo_equipo')

      const { data: factura } = await supabase
        .from('facturacion_sitios')
        .select('*')
        .eq('sitio_id', tienda.id)
        .maybeSingle()

      const filas: EquipoFila[] = (equipos || []).map(e => ({
        id: e.id,
        tipo: e.tipo_equipo,
        descripcion: e.descripcion || '',
        serie: e.numero_serie || '',
        placa: e.placa_activo_fijo || '',
        obs: e.observaciones || '',
      }))

      setEquiposOriginales(filas.map(f => String(f.id)))
      setForm(prev => ({
        ...prev,
        equipos: filas,
        folio: factura?.numero_factura || '',
        fechaFactura: factura?.fecha_emision || '',
        monto: factura?.monto_factura != null ? String(factura.monto_factura) : '0',
        estadoFactura: factura?.estado_factura || 'Pendiente',
      }))
    } catch (err) {
      console.error('Error cargando datos de la tienda:', err)
    } finally {
      setLoading(false)
    }
  }, [tienda.id])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const setCampo = (campo: keyof FormState, valor: string) => {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  const setEquipo = (index: number, campo: keyof EquipoFila, valor: string) => {
    setForm(prev => ({
      ...prev,
      equipos: prev.equipos.map((eq, i) => (i === index ? { ...eq, [campo]: valor } : eq)),
    }))
  }

  const agregarEquipo = () => {
    setForm(prev => ({
      ...prev,
      equipos: [
        ...prev.equipos,
        { tipo: 'UPS', descripcion: '', serie: '', placa: '', obs: '' },
      ],
    }))
  }

  const eliminarEquipo = (index: number) => {
    setForm(prev => ({
      ...prev,
      equipos: prev.equipos.filter((_, i) => i !== index),
    }))
  }

  const guardar = async () => {
    setSaving(true)
    setError('')
    setExito('')
    try {
      const supabase = createClient()

      // 1) Datos generales -> tiendas
      if (puedeGenerales) {
        const { error: errGen } = await supabase
          .from('tiendas')
          .update({
            fecha_instalacion: form.fechaInstalacion || null,
            estado: form.estado,
            observaciones: form.obsGenerales || null,
          })
          .eq('id', tienda.id)
        if (errGen) throw errGen
      }

      // 2) Equipos instalados -> equipos_instalados
      if (puedeEquipos) {
        const idsActuales = form.equipos.filter(e => e.id).map(e => String(e.id))
        const idsABorrar = equiposOriginales.filter(id => !idsActuales.includes(id))
        if (idsABorrar.length > 0) {
          const { error: errDel } = await supabase
            .from('equipos_instalados')
            .delete()
            .in('id', idsABorrar)
          if (errDel) throw errDel
        }

        for (const eq of form.equipos) {
          if (!eq.descripcion.trim() && !eq.serie.trim()) continue

          if (eq.id) {
            const { error: errUpd } = await supabase
              .from('equipos_instalados')
              .update({
                tipo_equipo: eq.tipo,
                descripcion: eq.descripcion || 'SIN DESCRIPCIÓN',
                numero_serie: eq.serie || null,
                placa_activo_fijo: eq.placa || null,
                observaciones: eq.obs || null,
              })
              .eq('id', eq.id)
            if (errUpd) throw errUpd
          } else {
            const { error: errIns } = await supabase
              .from('equipos_instalados')
              .insert({
                sitio_id: tienda.id,
                tipo_equipo: eq.tipo,
                descripcion: eq.descripcion || 'SIN DESCRIPCIÓN',
                numero_serie: eq.serie || null,
                placa_activo_fijo: eq.placa || null,
                observaciones: eq.obs || null,
              })
            if (errIns) throw errIns
          }
        }
      }

      // 3) Facturación -> facturacion_sitios (UNIQUE sitio_id)
      if (puedeFacturacion) {
        const { error: errFac } = await supabase
          .from('facturacion_sitios')
          .upsert(
            {
              sitio_id: tienda.id,
              estado_factura: form.estadoFactura,
              numero_factura: form.folio || null,
              fecha_emision: form.fechaFactura || null,
              monto_factura: parseFloat(form.monto) || 0,
            },
            { onConflict: 'sitio_id' }
          )
        if (errFac) throw errFac

        // Se refleja también en tiendas: el trigger del semáforo lee
        // tiendas.factura_emitida_pagada y los reportes Excel leen estos campos.
        // Así las dos tablas no divergen.
        const { error: errTie } = await supabase
          .from('tiendas')
          .update({
            factura_emitida_pagada: form.estadoFactura === 'Pagada',
            fecha_factura: form.fechaFactura || null,
            folio_factura: form.folio || null,
            monto_factura: parseFloat(form.monto) || 0,
          })
          .eq('id', tienda.id)
        if (errTie) throw errTie
      }

      setExito('Cambios guardados. El semáforo se recalculó automáticamente.')
      onSaved()
    } catch (err) {
      const mensaje = (err as Error).message || 'Error desconocido'
      setError(`No se pudieron guardar los cambios: ${mensaje}`)
    } finally {
      setSaving(false)
    }
  }

  const tituloSeccion = (seccion: string, editable: boolean) => (
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
        {seccion}
      </h3>
      {!editable && (
        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-500">
          Solo lectura para {NOMBRE_ROL[role]}
        </span>
      )}
    </div>
  )

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Editar tienda: ${tienda.nombre_tienda}`}
      subtitle={`CR: ${tienda.cr} · Energía: ${tienda.energia} · Perfil: ${NOMBRE_ROL[role]}`}
      size="xl"
    >
      {modoDev && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Modo desarrollo activo (NEXT_PUBLIC_DEV_AUTH): los cambios no se persisten en base de datos.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* ---------- SECCIÓN GENERALES ---------- */}
          <section className="space-y-4 border-b border-gray-200 pb-6">
            {tituloSeccion('Datos generales', puedeGenerales)}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Fecha de instalación"
                type="date"
                value={form.fechaInstalacion}
                onChange={e => setCampo('fechaInstalacion', e.target.value)}
                disabled={!puedeGenerales}
              />
              <Select
                label="Estatus de servicio"
                value={form.estado}
                onChange={e => setCampo('estado', e.target.value)}
                options={ESTADOS_TIENDA}
                disabled={!puedeGenerales}
              />
            </div>
            <Textarea
              label="Observaciones generales"
              value={form.obsGenerales}
              onChange={e => setCampo('obsGenerales', e.target.value)}
              rows={3}
              disabled={!puedeGenerales}
            />
          </section>

          {/* ---------- SECCIÓN EQUIPOS ---------- */}
          <section className="space-y-4 border-b border-gray-200 pb-6">
            {tituloSeccion('Equipos instalados', puedeEquipos)}
            {form.equipos.length === 0 && (
              <p className="text-sm text-gray-500">
                Sin equipos registrados{puedeEquipos ? '. Agrega uno con el botón.' : '.'}
              </p>
            )}
            {form.equipos.map((eq, index) => (
              <div key={index} className="rounded-lg border border-gray-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    Equipo #{index + 1}
                    {eq.id ? '' : ' (nuevo)'}
                  </span>
                  {puedeEquipos && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => eliminarEquipo(index)}
                    >
                      Eliminar
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Select
                    label="Tipo"
                    value={eq.tipo}
                    onChange={e => setEquipo(index, 'tipo', e.target.value)}
                    options={TIPOS_EQUIPO}
                    disabled={!puedeEquipos}
                  />
                  <Input
                    label="Descripción"
                    value={eq.descripcion}
                    onChange={e => setEquipo(index, 'descripcion', e.target.value)}
                    disabled={!puedeEquipos}
                  />
                  <Input
                    label="Número de serie"
                    value={eq.serie}
                    onChange={e => setEquipo(index, 'serie', e.target.value)}
                    disabled={!puedeEquipos}
                  />
                  <Input
                    label="Placa activo fijo"
                    value={eq.placa}
                    onChange={e => setEquipo(index, 'placa', e.target.value)}
                    disabled={!puedeEquipos}
                  />
                  <Textarea
                    label="Observaciones"
                    value={eq.obs}
                    onChange={e => setEquipo(index, 'obs', e.target.value)}
                    rows={2}
                    disabled={!puedeEquipos}
                  />
                </div>
              </div>
            ))}
            {puedeEquipos && (
              <Button type="button" size="sm" variant="outline" onClick={agregarEquipo}>
                + Agregar equipo
              </Button>
            )}
          </section>

          {/* ---------- SECCIÓN FACTURACIÓN ---------- */}
          <section className="space-y-4">
            {tituloSeccion('Facturación', puedeFacturacion)}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Folio de factura"
                value={form.folio}
                onChange={e => setCampo('folio', e.target.value)}
                disabled={!puedeFacturacion}
              />
              <Input
                label="Fecha de emisión"
                type="date"
                value={form.fechaFactura}
                onChange={e => setCampo('fechaFactura', e.target.value)}
                disabled={!puedeFacturacion}
              />
              <Input
                label="Monto factura (MXN)"
                type="number"
                step="0.01"
                value={form.monto}
                onChange={e => setCampo('monto', e.target.value)}
                disabled={!puedeFacturacion}
              />
              <Select
                label="Estado de factura"
                value={form.estadoFactura}
                onChange={e => setCampo('estadoFactura', e.target.value)}
                options={ESTADOS_FACTURA}
                disabled={!puedeFacturacion}
              />
            </div>
          </section>

          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {exito && (
            <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
              {exito}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-5">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              {exito ? 'Cerrar' : 'Cancelar'}
            </Button>
            {!exito && puedeTodo && (
              <Button type="button" onClick={guardar} loading={saving}>
                Guardar cambios
              </Button>
            )}
            {!puedeTodo && (
              <p className="text-sm text-gray-500">
                Tu perfil no tiene permisos de edición en esta tienda.
              </p>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
