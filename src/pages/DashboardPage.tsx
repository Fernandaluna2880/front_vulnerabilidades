import { Activity, AlertTriangle, ArrowRight, Radar, Server, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { extractErrorMessage } from '../api/client'
import { metricsApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { RiskGauge } from '../components/RiskGauge'
import { SeverityBadge } from '../components/SeverityBadge'
import { StatCard } from '../components/StatCard'
import { useAuth } from '../context/AuthContext'
import { providerLabel, statusLabel } from '../lib/labels'
import type { DashboardMetrics } from '../types'

const chartColors = ['#5C88B5', '#639C7B', '#D99A45', '#2F9E8F', '#CC6262']
const lineColors = { risk: '#2F9E8F', incidents: '#CC6262', scans: '#639C7B' }
const tooltipStyle = {
  background: '#121820',
  border: '1px solid rgba(233,237,241,0.14)',
  borderRadius: 10,
  fontSize: 12,
}

export function DashboardPage() {
  const { user } = useAuth()
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    metricsApi
      .dashboard()
      .then((response) => {
        if (active) setMetrics(response.data)
      })
      .catch((reason) => {
        if (active) setError(extractErrorMessage(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const firstName = user?.full_name?.split(' ')[0] || 'equipo'
  const today = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
  const dateLabel = today.charAt(0).toUpperCase() + today.slice(1)

  if (loading) {
    return <p className="py-20 text-center text-sm text-slate-400">Preparando tu resumen...</p>
  }

  if (error || !metrics) {
    return (
      <div className="card p-6 text-sm text-critical-300">
        {error || 'No pudimos cargar el resumen. Intenta recargar la página.'}
      </div>
    )
  }

  const providers = metrics.provider_breakdown.length
    ? metrics.provider_breakdown
    : [{ name: 'Sin datos', value: 0 }]
  const maxProvider = Math.max(...providers.map((item) => item.value), 1)

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={dateLabel}
        title={`Hola, ${firstName}`}
        description="Así está tu entorno hoy. Esta vista reúne riesgos, amenazas y respuesta en un solo lugar."
        actions={
          <span className="inline-flex items-center gap-2 rounded-lg border border-sage-500/20 bg-sage-500/10 px-3 py-2 text-xs text-sage-300">
            <span className="h-1.5 w-1.5 rounded-full bg-sage-400" />
            Datos al día
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Riesgo global"
          value={metrics.risk_score.toFixed(1)}
          subtitle="Índice general de 0 a 100"
          icon={ShieldAlert}
          accent="rose"
        />
        <StatCard
          title="Incidentes abiertos"
          value={metrics.open_incidents}
          subtitle="Esperando una respuesta"
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          title="Hallazgos críticos"
          value={metrics.critical_findings}
          subtitle="Requieren revisión"
          icon={Activity}
          accent="rose"
        />
        <StatCard
          title="Análisis recientes"
          value={metrics.scans_last_7_days}
          subtitle={`${metrics.monitored_assets} activos vigilados`}
          icon={Radar}
          accent="emerald"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <h2 className="font-display text-base font-medium text-slate-100">Actividad de los últimos 7 días</h2>
          <p className="mt-1 text-xs text-slate-500">Incidentes, análisis y nivel de riesgo</p>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.10)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#6D7985', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6D7985', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="risk" name="Riesgo" stroke={lineColors.risk} fill="transparent" strokeWidth={2} />
                <Area type="monotone" dataKey="incidents" name="Incidentes" stroke={lineColors.incidents} fill="transparent" strokeWidth={2} />
                <Area type="monotone" dataKey="scans" name="Análisis" stroke={lineColors.scans} fill="transparent" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-accent-400" /> Riesgo</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-critical-400" /> Incidentes</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-sage-400" /> Análisis</span>
          </div>
        </div>

        <div className="card flex flex-col p-6">
          <h2 className="font-display text-base font-medium text-slate-100">Índice de riesgo</h2>
          <p className="mt-1 text-xs text-slate-500">Valor agregado de la plataforma</p>
          <div className="flex flex-1 items-center justify-center py-4">
            <RiskGauge score={metrics.risk_score} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="surface-muted p-3">
              <p className="text-lg font-semibold text-slate-100">{metrics.mttd_hours.toFixed(1)}h</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Tiempo en detectar</p>
            </div>
            <div className="surface-muted p-3">
              <p className="text-lg font-semibold text-slate-100">{metrics.mttr_hours.toFixed(1)}h</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Tiempo en resolver</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card p-6">
          <h2 className="font-display text-base font-medium text-slate-100">Hallazgos por severidad</h2>
          <p className="mt-1 text-xs text-slate-500">Distribución de los resultados activos</p>
          <div className="mt-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.severity_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.10)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#6D7985', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6D7985', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(233,237,241,0.03)' }} />
                <Bar dataKey="value" name="Hallazgos" fill={lineColors.risk} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-medium text-slate-100">Fuentes de inteligencia</h2>
          <p className="mt-1 text-xs text-slate-500">De dónde vienen los datos</p>
          <div className="mt-5 space-y-4">
            {providers.map((entry, index) => (
              <div key={entry.name}>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: chartColors[index % chartColors.length] }} />
                    {providerLabel(entry.name)}
                  </span>
                  <span className="font-medium text-slate-200">{entry.value.toFixed(0)}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(entry.value / maxProvider) * 100}%`,
                      background: chartColors[index % chartColors.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-medium text-slate-100">Últimas alertas</h2>
          <p className="mt-1 text-xs text-slate-500">Señales detectadas recientemente</p>
          <div className="mt-4 space-y-2">
            {metrics.recent_threats.slice(0, 4).map((threat) => (
              <div key={threat.id} className="surface-muted flex items-start gap-3 p-3">
                <Radar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-200">{threat.title}</p>
                  <p className="truncate font-mono text-[11px] text-slate-500">{threat.indicator}</p>
                </div>
                <SeverityBadge severity={threat.severity} />
              </div>
            ))}
            {metrics.recent_threats.length === 0 && (
              <EmptyState
                compact
                icon={Radar}
                title="Sin alertas nuevas"
                description="Cuando detectemos una señal, aparecerá aquí."
              />
            )}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-medium text-slate-100">Incidentes recientes</h2>
            <p className="mt-1 text-xs text-slate-500">Últimos casos registrados</p>
          </div>
          <Link to="/incidents" className="inline-flex items-center gap-1 text-xs text-accent-300 hover:text-accent-200">
            Ver todos <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Incidente</th>
                <th>Severidad</th>
                <th>Estado</th>
                <th>Actualizado</th>
              </tr>
            </thead>
            <tbody>
              {metrics.recent_incidents.map((incident) => (
                <tr key={incident.id}>
                  <td className="font-medium text-slate-200">{incident.title}</td>
                  <td><SeverityBadge severity={incident.severity} /></td>
                  <td className="text-xs text-slate-400">{statusLabel(incident.status)}</td>
                  <td className="text-xs text-slate-500">{new Date(incident.updated_at).toLocaleString('es-MX')}</td>
                </tr>
              ))}
              {metrics.recent_incidents.length === 0 && (
                <tr>
                  <td colSpan={4}>
                    <EmptyState compact icon={Server} title="Todavía no hay incidentes" description="Los casos que registres aparecerán aquí." />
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
