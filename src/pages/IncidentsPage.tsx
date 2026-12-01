import { CheckCircle2, CircleDot, MessageSquare, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { assetApi, incidentApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { IncidentModal } from '../components/IncidentModal'
import { PageHeader } from '../components/PageHeader'
import { SeverityBadge } from '../components/SeverityBadge'
import { useAuth } from '../context/AuthContext'
import { actionLabel, statusLabel } from '../lib/labels'
import type { Asset, Incident, IncidentDetail, Severity } from '../types'

const statuses = ['open', 'investigating', 'contained', 'resolved', 'closed']
const severities = ['low', 'medium', 'high', 'critical']
const noteActions = ['comment', 'assigned', 'status_changed', 'escalated']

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
    if (!detail) return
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
    if (!window.confirm(`¿Eliminar el incidente "${incident.title}"?`)) return
    setError('')
    try {
      await incidentApi.remove(incident.id)
      setIncidents((current) => current.filter((item) => item.id !== incident.id))
      if (detail?.incident.id === incident.id) setDetail(null)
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
      <PageHeader
        title="Incidentes"
        description="Registra, investiga y cierra casos con un historial claro de lo que ocurrió y quién hizo qué."
        actions={
          <>
            <button className="btn-secondary" onClick={load}>
              <RefreshCw className="h-4 w-4" /> Actualizar
            </button>
            {canEdit && (
              <button className="btn-primary" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> Nuevo incidente
              </button>
            )}
          </>
        }
      />

      <div className="card flex flex-wrap items-end gap-5 p-5">
        <div>
          <label className="label" htmlFor="severity-filter">Severidad</label>
          <select id="severity-filter" className="input !w-40" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}>
            <option value="all">Todas</option>
            {severities.map((severity) => <option key={severity} value={severity}>{severity}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status-filter">Estado</label>
          <select id="status-filter" className="input !w-44" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Todos</option>
            {statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
          </select>
        </div>
        <p className="ml-auto pb-2 text-xs text-slate-500">
          {filtered.length} de {incidents.length} incidentes
        </p>
      </div>

      {error && <p role="alert" className="rounded-lg bg-critical-500/10 px-4 py-3 text-xs text-critical-300">{error}</p>}

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <div className="card overflow-hidden">
          {filtered.length === 0 && !loading ? (
            <EmptyState
              icon={CircleDot}
              title="No hay incidentes con estos filtros"
              description="Prueba con otros filtros o registra un nuevo incidente."
              action={canEdit ? <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Nuevo incidente</button> : undefined}
            />
          ) : (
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
                      className={`cursor-pointer transition-colors hover:bg-white/[0.03] ${detail?.incident.id === incident.id ? 'bg-accent-500/[0.06]' : ''}`}
                      onClick={() => select(incident.id)}
                    >
                      <td>
                        <p className="font-medium text-slate-100">{incident.title}</p>
                        <p className="line-clamp-1 text-[11px] text-slate-500">{incident.description}</p>
                      </td>
                      <td><SeverityBadge severity={incident.severity} /></td>
                      <td className="text-xs text-slate-400">{statusLabel(incident.status)}</td>
                      <td className="text-xs text-slate-500">{new Date(incident.created_at).toLocaleDateString('es-MX')}</td>
                      {canEdit && (
                        <td>
                          <button
                            className="btn-danger h-8 w-8 !px-0"
                            onClick={(event) => {
                              event.stopPropagation()
                              remove(incident)
                            }}
                            aria-label={`Eliminar ${incident.title}`}
                          >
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

        <div className="card p-6">
          {!detail ? (
            <EmptyState
              icon={CircleDot}
              title="Selecciona un incidente"
              description="Al elegir uno verás su descripción, su estado y la bitácora de seguimiento."
            />
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-medium leading-snug text-slate-100">{detail.incident.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Creado el {new Date(detail.incident.created_at).toLocaleString('es-MX')}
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
                      {statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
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
                      {severities.map((severity) => <option key={severity} value={severity}>{severity}</option>)}
                    </select>
                  </div>
                  <button className="btn-secondary sm:col-span-2" onClick={() => resolve(detail.incident.id)}>
                    <CheckCircle2 className="h-4 w-4" /> Marcar como resuelto
                  </button>
                </div>
              )}

              <div>
                <h3 className="font-display text-base font-medium text-slate-100">Seguimiento</h3>
                <p className="mt-1 text-xs text-slate-500">Cada cambio deja constancia.</p>
                <div className="mt-3 max-h-52 space-y-2 overflow-y-auto">
                  {detail.events.map((event) => (
                    <div key={event.id} className="surface-muted p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="badge bg-accent-500/10 text-accent-300">{actionLabel(event.action)}</span>
                        <span className="text-[10px] text-slate-500">{new Date(event.created_at).toLocaleString('es-MX')}</span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{event.note}</p>
                    </div>
                  ))}
                  {detail.events.length === 0 && (
                    <p className="text-xs text-slate-500">Aún no hay notas. La primera puedes escribirla tú.</p>
                  )}
                </div>
              </div>

              {canEdit && (
                <form onSubmit={addNote} className="space-y-3 border-t border-white/10 pt-4">
                  <div>
                    <label className="label" htmlFor="note-type">Tipo de entrada</label>
                    <select id="note-type" className="input" value={action} onChange={(event) => setAction(event.target.value)}>
                      {noteActions.map((item) => <option key={item} value={item}>{actionLabel(item)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="note-text">Nota</label>
                    <input
                      id="note-text"
                      className="input"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Qué hiciste o qué descubriste"
                      required
                      minLength={2}
                    />
                  </div>
                  <button type="submit" className="btn-secondary w-full">
                    <MessageSquare className="h-4 w-4" /> Registrar en la bitácora
                  </button>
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
