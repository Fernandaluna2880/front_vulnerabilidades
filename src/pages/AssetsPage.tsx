import { Plus, Server, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { assetApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { statusLabel } from '../lib/labels'
import type { Asset, AssetCreatePayload } from '../types'

const types = [
  { value: 'domain', label: 'Dominio' },
  { value: 'ip', label: 'Dirección IP' },
  { value: 'email', label: 'Correo' },
  { value: 'url', label: 'URL' },
  { value: 'credential', label: 'Credencial' },
]
const statuses = ['active', 'monitoring', 'inactive']

const emptyForm: AssetCreatePayload = {
  type: 'domain',
  value: '',
  label: '',
  criticality: 3,
  tags: [],
}

export function AssetsPage() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('admin', 'analyst')
  const [assets, setAssets] = useState<Asset[]>([])
  const [form, setForm] = useState<AssetCreatePayload>(emptyForm)
  const [tagText, setTagText] = useState('')
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(() => {
    assetApi
      .list(200, 0)
      .then((response) => setAssets(response.data))
      .catch((reason) => setError(extractErrorMessage(reason)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const response = await assetApi.create({
        ...form,
        tags: tagText.split(',').map((tag) => tag.trim()).filter(Boolean),
      })
      setAssets((current) => [response.data, ...current])
      setForm(emptyForm)
      setTagText('')
      setCreating(false)
      setMessage('Activo guardado. Los datos sensibles quedan cifrados.')
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const update = async (asset: Asset, changes: Partial<Asset>) => {
    setError('')
    try {
      const response = await assetApi.update(asset.id, changes)
      setAssets((current) => current.map((item) => (item.id === asset.id ? response.data : item)))
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const remove = async (asset: Asset) => {
    if (!window.confirm(`¿Eliminar "${asset.label}" del inventario?`)) return
    setError('')
    try {
      await assetApi.remove(asset.id)
      setAssets((current) => current.filter((item) => item.id !== asset.id))
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activos monitoreados"
        description="Todo lo que vigila el equipo: dominios, IPs, correos y credenciales. Los valores sensibles se guardan cifrados y se muestran ocultos."
        actions={
          canEdit && (
            <button className="btn-primary" onClick={() => setCreating(!creating)}>
              <Plus className="h-4 w-4" />
              {creating ? 'Cerrar formulario' : 'Añadir activo'}
            </button>
          )
        }
      />

      {creating && canEdit && (
        <form onSubmit={create} className="card grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="label" htmlFor="asset-type">Tipo de activo</label>
            <select
              id="asset-type"
              className="input"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              {types.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="asset-value">Valor</label>
            <input
              id="asset-value"
              className="input"
              value={form.value}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              placeholder="ej. empresa.com"
              required
              maxLength={253}
            />
          </div>
          <div>
            <label className="label" htmlFor="asset-label">Nombre visible</label>
            <input
              id="asset-label"
              className="input"
              value={form.label}
              onChange={(event) => setForm({ ...form, label: event.target.value })}
              placeholder="ej. Sitio principal"
              required
              minLength={2}
            />
          </div>
          <div>
            <label className="label" htmlFor="asset-criticality">Criticidad</label>
            <select
              id="asset-criticality"
              className="input"
              value={form.criticality}
              onChange={(event) => setForm({ ...form, criticality: Number(event.target.value) })}
            >
              {[1, 2, 3, 4, 5].map((level) => (
                <option key={level} value={level}>{level} · {['Muy baja', 'Baja', 'Media', 'Alta', 'Muy alta'][level - 1]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="asset-tags">Etiquetas</label>
            <input
              id="asset-tags"
              className="input"
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              placeholder="producción, externo"
            />
            <p className="hint">Separa cada etiqueta con una coma.</p>
          </div>
          <div className="md:col-span-2 xl:col-span-5 flex justify-end">
            <button type="submit" className="btn-primary">Guardar activo</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="rounded-lg bg-critical-500/10 px-4 py-3 text-xs text-critical-300">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-sage-500/10 px-4 py-3 text-xs text-sage-300">{message}</p>}

      <div className="card overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-base font-medium text-slate-100">Inventario · {assets.length} activos</h2>
          <p className="mt-1 text-xs text-slate-500">Solo ves los activos permitidos para tu rol.</p>
        </div>
        {assets.length === 0 && !loading ? (
          <EmptyState
            icon={Server}
            title="El inventario está vacío"
            description="Añade tu primer activo para empezar a vigilar dominios, IPs o credenciales."
            action={canEdit ? <button className="btn-primary" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Añadir activo</button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Activo</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Criticidad</th>
                  <th>Estado</th>
                  <th>Etiquetas</th>
                  {canEdit && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => (
                  <tr key={asset.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <Server className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <span className="font-medium text-slate-100">{asset.label}</span>
                      </div>
                    </td>
                    <td className="text-xs text-slate-400">{types.find((type) => type.value === asset.type)?.label ?? asset.type}</td>
                    <td className="font-mono text-xs text-slate-400">{asset.masked_value}</td>
                    <td>
                      <span className="badge bg-white/[0.05] text-slate-300">{asset.criticality}/5</span>
                    </td>
                    <td>
                      {canEdit ? (
                        <select
                          className="input !w-auto !py-1 text-xs"
                          value={asset.status}
                          onChange={(event) => update(asset, { status: event.target.value })}
                          aria-label={`Estado de ${asset.label}`}
                        >
                          {statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                        </select>
                      ) : (
                        <span className="text-xs text-slate-400">{statusLabel(asset.status)}</span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {asset.tags.map((tag) => (
                          <span key={tag} className="rounded bg-white/[0.05] px-2 py-0.5 text-[11px] text-slate-400">{tag}</span>
                        ))}
                        {asset.tags.length === 0 && <span className="text-xs text-slate-600">—</span>}
                      </div>
                    </td>
                    {canEdit && (
                      <td>
                        <button className="btn-danger h-8 w-8 !px-0" onClick={() => remove(asset)} aria-label={`Eliminar ${asset.label}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
