import { X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { incidentApi } from '../api/endpoints'
import { extractErrorMessage } from '../api/client'
import type { Asset, Incident, Severity } from '../types'

interface IncidentModalProps {
  open: boolean
  assets: Asset[]
  onClose: () => void
  onCreated: (incident: Incident) => void
}

const initial = {
  title: '',
  description: '',
  severity: 'medium' as Severity,
  asset_id: '',
}

export function IncidentModal({ open, assets, onClose, onCreated }: IncidentModalProps) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setForm(initial)
      setError('')
    }
  }, [open])

  if (!open) {
    return null
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const response = await incidentApi.create({
        title: form.title,
        description: form.description,
        severity: form.severity,
        ...(form.asset_id ? { asset_id: form.asset_id } : {}),
      })
      onCreated(response.data)
      onClose()
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form onSubmit={submit} className="card w-full max-w-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-medium text-slate-100">Nuevo incidente</h2>
            <p className="mt-1 text-xs text-slate-500">Cuéntanos qué pasó y qué tanto afecta.</p>
          </div>
          <button type="button" className="btn-secondary h-8 w-8 !px-0" onClick={onClose} aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="incident-title">Título</label>
            <input
              id="incident-title"
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Ej. Credencial expuesta en un dominio corporativo"
              required
              minLength={5}
            />
          </div>
          <div>
            <label className="label" htmlFor="incident-description">Descripción</label>
            <textarea
              id="incident-description"
              className="input min-h-24 resize-y"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="¿Qué ocurrió, cómo lo detectaste y qué podría afectar?"
              required
              minLength={10}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="incident-severity">Severidad</label>
              <select
                id="incident-severity"
                className="input"
                value={form.severity}
                onChange={(event) => setForm({ ...form, severity: event.target.value as Severity })}
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="incident-asset">Activo relacionado</label>
              <select
                id="incident-asset"
                className="input"
                value={form.asset_id}
                onChange={(event) => setForm({ ...form, asset_id: event.target.value })}
              >
                <option value="">Sin activo</option>
                {assets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="rounded-lg bg-critical-500/10 px-3 py-2 text-xs text-critical-300">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Creando...' : 'Crear incidente'}
          </button>
        </div>
      </form>
    </div>
  )
}
