import { Plus, Server, ShieldCheck, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { assetApi } from '../api/endpoints'
import { useAuth } from '../context/AuthContext'
import type { Asset, AssetCreatePayload } from '../types'

const types = ['domain', 'ip', 'email', 'url', 'credential']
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
      setMessage('Activo registrado y cifrado correctamente.')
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
    if (!window.confirm(`¿Eliminar el activo "${asset.label}"?`)) {
      return
    }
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Inventario</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Activos monitoreados</h2>
          <p className="mt-1 text-sm text-slate-500">Los valores sensibles se cifran en reposo con AES-256-GCM</p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setCreating(!creating)}>
            <Plus className="h-4 w-4" />
            {creating ? 'Ocultar formulario' : 'Nuevo activo'}
          </button>
        )}
      </div>

      {creating && canEdit && (
        <form onSubmit={create} className="card grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="label" htmlFor="asset-type">Tipo</label>
            <select
              id="asset-type"
              className="input"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              {types.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="asset-value">Valor</label>
            <input
              id="asset-value"
              className="input"
              value={form.value}
              onChange={(event) => setForm({ ...form, value: event.target.value })}
              required
              maxLength={253}
            />
          </div>
          <div>
            <label className="label" htmlFor="asset-label">Etiqueta</label>
            <input
              id="asset-label"
              className="input"
              value={form.label}
              onChange={(event) => setForm({ ...form, label: event.target.value })}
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
              {[1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="asset-tags">Etiquetas (separadas por coma)</label>
            <input
              id="asset-tags"
              className="input"
              value={tagText}
              onChange={(event) => setTagText(event.target.value)}
              placeholder="produccion, externo"
            />
          </div>
          <div className="md:col-span-2 xl:col-span-5">
            <button type="submit" className="btn-primary">Guardar activo</button>
          </div>
        </form>
      )}

      {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{error}</p>}
      {message && <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">{message}</p>}

      <div className="card overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4">
          <h3 className="text-sm font-semibold text-white">Inventario ({assets.length})</h3>
          <p className="text-xs text-slate-500">Visibilidad restringida por propietario y rol</p>
        </div>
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
                  <td className="font-semibold text-slate-100">
                    <div className="flex items-center gap-2">
                      <Server className="h-3.5 w-3.5 text-cyan-400" />
                      {asset.label}
                    </div>
                  </td>
                  <td className="text-xs uppercase text-slate-400">{asset.type}</td>
                  <td className="font-mono text-xs text-slate-400">{asset.masked_value}</td>
                  <td>
                    <span className="badge bg-cyan-500/10 text-cyan-300">
                      <ShieldCheck className="h-3 w-3" />
                      {asset.criticality}/5
                    </span>
                  </td>
                  <td>
                    {canEdit ? (
                      <select
                        className="input !w-auto !py-1 text-xs"
                        value={asset.status}
                        onChange={(event) => update(asset, { status: event.target.value })}
                      >
                        {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    ) : (
                      <span className="badge bg-white/5 text-slate-300">{asset.status}</span>
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {asset.tags.map((tag) => (
                        <span key={tag} className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">{tag}</span>
                      ))}
                    </div>
                  </td>
                  {canEdit && (
                    <td>
                      <button className="btn-danger h-8 w-8 !px-0" onClick={() => remove(asset)} aria-label="Eliminar">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {assets.length === 0 && !loading && (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="py-10 text-center text-xs text-slate-500">
                    No hay activos registrados para tu ámbito de acceso.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
