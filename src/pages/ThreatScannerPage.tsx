import { CheckCircle2, Loader2, Play, Radar, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { scanApi } from '../api/endpoints'
import { SeverityBadge } from '../components/SeverityBadge'
import type { ProviderResult, Scan, ScanDetail, ScanTriggerResponse } from '../types'

const providers = [
  { id: 'all', label: 'Todos los proveedores', detail: 'Have I Been Pwned + Shodan + VirusTotal' },
  { id: 'hibp', label: 'Have I Been Pwned', detail: 'Credenciales comprometidas' },
  { id: 'shodan', label: 'Shodan', detail: 'Exposición de activos' },
  { id: 'virustotal', label: 'VirusTotal', detail: 'Reputación de indicadores' },
]

export function ThreatScannerPage() {
  const [target, setTarget] = useState('cyberpulse.local')
  const [provider, setProvider] = useState('all')
  const [results, setResults] = useState<ProviderResult[]>([])
  const [scans, setScans] = useState<Scan[]>([])
  const [detail, setDetail] = useState<ScanDetail | null>(null)
  const [notice, setNotice] = useState<ScanTriggerResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingScans, setLoadingScans] = useState(true)

  const loadScans = useCallback(() => {
    scanApi
      .list(50, 0)
      .then((response) => setScans(response.data))
      .catch((reason) => setError(extractErrorMessage(reason)))
      .finally(() => setLoadingScans(false))
  }, [])

  useEffect(() => {
    loadScans()
    const timer = window.setInterval(loadScans, 15000)
    return () => window.clearInterval(timer)
  }, [loadScans])

  const lookup = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResults([])
    try {
      const response = await scanApi.lookup(target, provider)
      setResults(response.data)
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  const trigger = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await scanApi.trigger(target, provider === 'all' ? ['all'] : [provider])
      setNotice(response.data)
      window.setTimeout(loadScans, 1200)
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  const openScan = async (id: string) => {
    setLoading(true)
    setError('')
    try {
      const response = await scanApi.get(id)
      setDetail(response.data)
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Inteligencia de amenazas</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Threat Scanner</h2>
        <p className="mt-1 text-sm text-slate-500">Consultas síncronas y análisis asíncronos con conmutación automática a sandbox</p>
      </div>

      <div className="card p-6">
        <form onSubmit={lookup} className="grid gap-4 lg:grid-cols-[1fr_260px_auto]">
          <div>
            <label className="label" htmlFor="target">Dominio, IP, URL o correo</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="target"
                className="input pl-10"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                required
                maxLength={253}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="provider">Proveedor</label>
            <select id="provider" className="input" value={provider} onChange={(event) => setProvider(event.target.value)}>
              {providers.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              Consultar
            </button>
            <button type="button" className="btn-secondary" onClick={trigger} disabled={loading}>
              <Play className="h-4 w-4" />
              Analizar
            </button>
          </div>
        </form>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {providers.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setProvider(item.id)}
              className={`rounded-xl border p-3 text-left transition ${
                provider === item.id
                  ? 'border-cyan-400/40 bg-cyan-500/10'
                  : 'border-white/10 bg-white/5 hover:border-cyan-400/20'
              }`}
            >
              <p className="text-xs font-semibold text-slate-100">{item.label}</p>
              <p className="mt-1 text-[11px] text-slate-500">{item.detail}</p>
            </button>
          ))}
        </div>

        {notice && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice.queued} análisis encolados correctamente.</span>
            <span className="badge bg-white/10 text-emerald-200">
              {notice.sandbox ? 'modo sandbox' : 'proveedores reales'}
            </span>
          </div>
        )}
        {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{error}</p>}
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white">Resultados de consulta</h3>
          {results.map((result, index) => (
            <div key={`${result.provider}-${index}`} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-cyan-400" />
                    <p className="text-sm font-semibold text-white">{result.provider.toUpperCase()}</p>
                    <span className="badge bg-white/5 text-slate-400">{result.source}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Objetivo: <span className="font-mono text-slate-300">{result.target}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={result.severity} />
                  <span className="text-sm font-bold text-white">{result.score.toFixed(0)}</span>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-300">{result.summary}</p>
              {result.indicators.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {result.indicators.map((indicator) => (
                    <span key={indicator} className="rounded-lg bg-white/5 px-2 py-1 font-mono text-[11px] text-slate-400">
                      {indicator}
                    </span>
                  ))}
                </div>
              )}
              {result.findings.length > 0 && (
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {result.findings.map((finding, findingIndex) => (
                    <div key={`${finding.title}-${findingIndex}`} className="rounded-xl border border-white/5 bg-white/5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-200">{finding.title}</p>
                        <SeverityBadge severity={finding.severity} />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{finding.description}</p>
                      {finding.cve && <p className="mt-2 font-mono text-[10px] text-cyan-400">{finding.cve}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Análisis recientes</h3>
              <p className="text-xs text-slate-500">Actualización automática cada 15 segundos</p>
            </div>
            <button className="btn-secondary h-8 w-8 !px-0" onClick={loadScans} aria-label="Actualizar">
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Objetivo</th>
                  <th>Proveedor</th>
                  <th>Estado</th>
                  <th>Riesgo</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((scan) => (
                  <tr key={scan.id} className="cursor-pointer hover:bg-white/5" onClick={() => openScan(scan.id)}>
                    <td className="font-mono text-xs text-slate-200">{scan.target}</td>
                    <td className="text-xs uppercase text-slate-400">{scan.provider}</td>
                    <td><span className="badge bg-white/5 text-slate-300">{scan.status}</span></td>
                    <td className="text-xs font-semibold text-slate-200">{scan.risk_score.toFixed(0)}</td>
                  </tr>
                ))}
                {scans.length === 0 && !loadingScans && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">Todavía no hay análisis</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-white">Detalle de análisis</h3>
          {!detail && <p className="mt-6 text-center text-xs text-slate-500">Selecciona un análisis de la tabla para ver sus hallazgos.</p>}
          {detail && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-slate-500">Proveedor</p>
                  <p className="mt-1 font-semibold uppercase text-slate-200">{detail.scan.provider}</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-slate-500">Origen</p>
                  <p className="mt-1 font-semibold text-slate-200">{detail.scan.source}</p>
                </div>
              </div>
              <p className="font-mono text-xs text-cyan-300">{detail.scan.target}</p>
              <div className="space-y-2">
                {detail.findings.map((finding) => (
                  <div key={finding.id} className="rounded-xl border border-white/5 bg-white/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-200">{finding.title}</p>
                      <SeverityBadge severity={finding.severity} />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{finding.description}</p>
                  </div>
                ))}
                {detail.findings.length === 0 && <p className="text-xs text-slate-500">Sin hallazgos para este análisis.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
