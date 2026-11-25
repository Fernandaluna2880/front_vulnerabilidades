import { CheckCircle2, CircleDot, MessageSquare, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { assetApi, incidentApi } from '../api/endpoints'
import { IncidentModal } from '../components/IncidentModal'
import { SeverityBadge } from '../components/SeverityBadge'
import { useAuth } from '../context/AuthContext'
import type { Asset, Incident, IncidentDetail, Severity } from '../types'

const statuses = ['open', 'investigating', 'contained', 'resolved', 'closed']

export function IncidentsPage() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('admin', 'analyst')
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [detail, setDetail] = useState<IncidentDetail | null>(null)
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [note, setNote] = useState('')
  const [action, setAction] = useState('comment')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    Promise.all([incidentApi.list(200, 0), assetApi.list(200, 0)])
      .then(([incidentResponse, assetResponse]) => {
        setIncidents(incidentResponse.data)
        setAssets(assetResponse.data)
      })
      .catch((reason) => setError(extractErrorMessage(reason)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const select = async (id: string) => {
    setError('')
    try {
      const response = await incidentApi.get(id)
      setDetail(response.data)
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const update = async (id: string, changes: Partial<Incident>) => {
    setError('')
    try {
      const response = await incidentApi.update(id, changes)
      setIncidents((current) => current.map((item) => (item.id === id ? response.data : item)))
      setDetail((current) => (current ? { ...current, incident: response.data } : current))
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const resolve = async (id: string) => {
    setError('')
    try {
      const response = await incidentApi.resolve(id)
      setIncidents((current) => current.map((item) => (item.id === id ? response.data : item)))
      setDetail((current) => (current ? { ...current, incident: response.data } : current))
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const addNote = async (event: FormEvent) => {
    event.preventDefault()
    if (!detail) {
      return
    }
    setError('')
    try {
      await incidentApi.addEvent(detail.incident.id, action, note)
      const response = await incidentApi.get(detail.incident.id)
      setDetail(response.data)
      setNote('')
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const remove = async (incident: Incident) => {
    if (!window.confirm(`¿Eliminar el incidente "${incident.title}"?`)) {
      return
    }
    setError('')
    try {
      await incidentApi.remove(incident.id)
      setIncidents((current) => current.filter((item) => item.id !== incident.id))
      if (detail?.incident.id === incident.id) {
        setDetail(null)
      }
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const filtered = incidents.filter((incident) => {
    const severityMatch = severityFilter === 'all' || incident.severity === severityFilter
    const statusMatch = statusFilter === 'all' || incident.status === statusFilter
    return severityMatch && statusMatch
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Respuesta a incidentes</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Gestión de incidentes</h2>
          <p className="mt-1 text-sm text-slate-500">Ciclo de vida, bitácora y escalado con trazabilidad</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={load}><RefreshCw className="h-4 w-4" /> Actualizar</button>
          {canEdit && (
            <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Nuevo incidente</button>
          )}
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-4 p-4">
        <div>
          <label className="label" htmlFor="severity-filter">Severidad</label>
          <select id="severity-filter" className="input !w-40" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}>
            <option value="all">Todas</option>
            {['low', 'medium', 'high', 'critical'].map((severity) => (
              <option key={severity} value={severity}>{severity}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status-filter">Estado</label>
          <select id="status-filter" className="input !w-48" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Todos</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>
        <p className="ml-auto text-xs text-slate-500">{filtered.length} de {incidents.length} incidentes</p>
      </div>

      {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{error}</p>}

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Incidente</th>
                  <th>Severidad</th>
                  <th>Estado</th>
                  <th>Creado</th>
                  {canEdit && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((incident) => (
                  <tr
                    key={incident.id}
                    className={`cursor-pointer transition hover:bg-white/5 ${detail?.incident.id === incident.id ? 'bg-cyan-500/5' : ''}`}
                    onClick={() => select(incident.id)}
                  >
                    <td>
                      <p className="font-semibold text-slate-100">{incident.title}</p>
                      <p className="line-clamp-1 text-[11px] text-slate-500">{incident.description}</p>
                    </td>
                    <td><SeverityBadge severity={incident.severity} /></td>
                    <td>
                      <span className={`badge ${incident.status === 'resolved' || incident.status === 'closed' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
                        {incident.status}
                      </span>
                    </td>
                    <td className="text-xs text-slate-500">{new Date(incident.created_at).toLocaleDateString('es-MX')}</td>
                    {canEdit && (
                      <td>
                        <button
                          className="btn-danger h-8 w-8 !px-0"
                          onClick={(event) => {
                            event.stopPropagation()
                            remove(incident)
                          }}
                          aria-label="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && !loading && (
                  <tr>
                    <td colSpan={canEdit ? 5 : 4} className="py-10 text-center text-xs text-slate-500">Sin incidentes que coincidan con los filtros.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-6">
          {!detail && (
            <div className="flex h-full min-h-72 flex-col items-center justify-center text-center">
              <CircleDot className="h-8 w-8 text-slate-600" />
              <p className="mt-3 text-sm text-slate-400">Selecciona un incidente para ver su detalle</p>
            </div>
          )}
          {detail && (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">{detail.incident.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Creado {new Date(detail.incident.created_at).toLocaleString('es-MX')}
                  </p>
                </div>
                <SeverityBadge severity={detail.incident.severity as Severity} />
              </div>
              <p className="text-sm leading-relaxed text-slate-300">{detail.incident.description}</p>

              {canEdit && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="incident-status">Estado</label>
                    <select
                      id="incident-status"
                      className="input"
                      value={detail.incident.status}
                      onChange={(event) => update(detail.incident.id, { status: event.target.value })}
                    >
                      {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="incident-severity-detail">Severidad</label>
                    <select
                      id="incident-severity-detail"
                      className="input"
                      value={detail.incident.severity}
                      onChange={(event) => update(detail.incident.id, { severity: event.target.value as Severity })}
                    >
                      {['low', 'medium', 'high', 'critical'].map((severity) => (
                        <option key={severity} value={severity}>{severity}</option>
                      ))}
                    </select>
                  </div>
                  <button className="btn-secondary" onClick={() => resolve(detail.incident.id)}>
                    <CheckCircle2 className="h-4 w-4" /> Resolver
                  </button>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bitácora</h4>
                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {detail.events.map((event) => (
                    <div key={event.id} className="rounded-xl border border-white/5 bg-white/5 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="badge bg-cyan-500/10 text-cyan-300">{event.action}</span>
                        <span className="text-[10px] text-slate-500">{new Date(event.created_at).toLocaleString('es-MX')}</span>
                      </div>
                      <p className="mt-2 text-xs text-slate-300">{event.note}</p>
                    </div>
                  ))}
                  {detail.events.length === 0 && <p className="text-xs text-slate-500">Sin entradas en la bitácora.</p>}
                </div>
              </div>

              {canEdit && (
                <form onSubmit={addNote} className="space-y-3 border-t border-white/10 pt-4">
                  <div className="grid grid-cols-[140px_1fr] gap-3">
                    <select className="input" value={action} onChange={(event) => setAction(event.target.value)}>
                      <option value="comment">Comentario</option>
                      <option value="assigned">Asignación</option>
                      <option value="status_changed">Cambio de estado</option>
                      <option value="escalated">Escalado</option>
                    </select>
                    <input
                      className="input"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Añadir nota a la bitácora"
                      required
                      minLength={2}
                    />
                  </div>
                  <button type="submit" className="btn-secondary w-full"><MessageSquare className="h-4 w-4" /> Registrar entrada</button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <IncidentModal
        open={modalOpen}
        assets={assets}
        onClose={() => setModalOpen(false)}
        onCreated={(incident) => {
          setIncidents((current) => [incident, ...current])
          select(incident.id)
        }}
      />
    </div>
  )
}
