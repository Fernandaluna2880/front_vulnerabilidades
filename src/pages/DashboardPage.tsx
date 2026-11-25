import { AlertTriangle, Activity, Radar, Server, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { metricsApi } from '../api/endpoints'
import { extractErrorMessage } from '../api/client'
import { RiskGauge } from '../components/RiskGauge'
import { SeverityBadge } from '../components/SeverityBadge'
import { StatCard } from '../components/StatCard'
import type { DashboardMetrics } from '../types'

const pieColors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185']

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    metricsApi
      .dashboard()
      .then((response) => {
        if (active) {
          setMetrics(response.data)
        }
      })
      .catch((reason) => {
        if (active) {
          setError(extractErrorMessage(reason))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return <p className="py-20 text-center text-sm text-slate-400">Cargando telemetría del SOC...</p>
  }

  if (error || !metrics) {
    return (
      <div className="card p-6 text-sm text-rose-300">{error || 'No fue posible cargar los indicadores.'}</div>
    )
  }

  const providers = metrics.provider_breakdown.length
    ? metrics.provider_breakdown
    : [{ name: 'sin datos', value: 0 }]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Panel ejecutivo</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Postura de seguridad</h2>
          <p className="mt-1 text-sm text-slate-500">Indicadores consolidados de riesgos, amenazas y respuesta</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-emerald-300">Datos actualizados</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Riesgo global" value={metrics.risk_score.toFixed(1)} subtitle="Índice ponderado 0-100" icon={ShieldAlert} accent="rose" />
        <StatCard title="Incidentes abiertos" value={metrics.open_incidents} subtitle="Requieren atención" icon={AlertTriangle} accent="amber" />
        <StatCard title="Hallazgos críticos" value={metrics.critical_findings} subtitle="Severidad crítica activa" icon={Activity} accent="rose" />
        <StatCard title="Análisis 7 días" value={metrics.scans_last_7_days} subtitle={`${metrics.monitored_assets} activos vigilados`} icon={Radar} accent="emerald" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Evolución de la actividad</h3>
              <p className="text-xs text-slate-500">Incidentes, análisis y riesgo en los últimos 7 días</p>
            </div>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0a1120', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                <Area type="monotone" dataKey="risk" name="Riesgo" stroke="#38bdf8" fill="url(#riskFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="incidents" name="Incidentes" stroke="#fb7185" fill="transparent" strokeWidth={2} />
                <Area type="monotone" dataKey="scans" name="Análisis" stroke="#34d399" fill="transparent" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col items-center justify-center p-6">
          <h3 className="self-start text-sm font-semibold text-white">Índice de riesgo</h3>
          <p className="self-start text-xs text-slate-500">Valor agregado de la plataforma</p>
          <div className="mt-4">
            <RiskGauge score={metrics.risk_score} />
          </div>
          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/5 p-3 text-center">
              <p className="text-lg font-bold text-white">{metrics.mttd_hours.toFixed(1)}h</p>
              <p className="text-[10px] uppercase trackingwide text-slate-500">MTTD</p>
            </div>
            <div className="rounded-xl bg-white/5 p-3 text-center">
              <p className="text-lg font-bold text-white">{metrics.mttr_hours.toFixed(1)}h</p>
              <p className="text-[10px] uppercase trackingwide text-slate-500">MTTR</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-white">Severidad de hallazgos</h3>
          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.severity_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0a1120', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                <Bar dataKey="value" name="Hallazgos" radius={[6, 6, 0, 0]}>
                  {metrics.severity_breakdown.map((_, index) => (
                    <Cell key={index} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-white">Proveedores de inteligencia</h3>
          <div className="mt-2 flex h-56 items-center">
            <ResponsiveContainer width="45%" height="100%">
              <PieChart>
                <Pie data={providers} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3}>
                  {providers.map((_, index) => (
                    <Cell key={index} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0a1120', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {providers.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-slate-400">
                    <span className="h-2 w-2 rounded-full" style={{ background: pieColors[index % pieColors.length] }} />
                    {entry.name}
                  </span>
                  <span className="font-semibold text-slate-200">{entry.value.toFixed(0)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-white">Actividad reciente</h3>
          <div className="mt-4 space-y-3">
            {metrics.recent_threats.slice(0, 4).map((threat) => (
              <div key={threat.id} className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/5 p-3">
                <Radar className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-200">{threat.title}</p>
                  <p className="truncate text-[11px] text-slate-500">{threat.indicator}</p>
                </div>
                <SeverityBadge severity={threat.severity} />
              </div>
            ))}
            {metrics.recent_threats.length === 0 && <p className="text-xs text-slate-500">Sin amenazas recientes</p>}
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Incidentes recientes</h3>
            <p className="text-xs text-slate-500">Últimos casos registrados en la plataforma</p>
          </div>
          <Server className="h-4 w-4 text-cyan-400" />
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
                  <td><span className="badge bg-white/5 text-slate-300">{incident.status}</span></td>
                  <td className="text-xs text-slate-500">{new Date(incident.updated_at).toLocaleString('es-MX')}</td>
                </tr>
              ))}
              {metrics.recent_incidents.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-slate-500">Sin incidentes registrados</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
