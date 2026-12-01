import { CheckCircle2, Loader2, Play, Radar, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { scanApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { SeverityBadge } from '../components/SeverityBadge'
import { statusLabel } from '../lib/labels'
import type { ProviderResult, Scan, ScanDetail, ScanTriggerResponse } from '../types'

const providers = [
  { id: 'all', label: 'Todos', detail: 'Consulta las tres fuentes a la vez' },
  { id: 'hibp', label: 'Have I Been Pwned', detail: 'Credenciales filtradas' },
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

  const selectedProvider = providers.find((item) => item.id === provider)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escáner de amenazas"
        description="Consulta un indicador al momento o programa un análisis completo. Si no hay claves de proveedor, el sistema usa datos simulados."
      />

      <div className="card p-6">
        <form onSubmit={lookup} className="grid gap-4 lg:grid-cols-[1fr_auto]">
          <div>
            <label className="label" htmlFor="target">¿Qué quieres revisar?</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="target"
                className="input pl-10"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                placeholder="Dominio, IP, URL o correo"
                required
                maxLength={253}
              />
            </div>
            <p className="hint">Puedes usar un dominio, una dirección IP, una URL o un correo electrónico.</p>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              Consultar ahora
            </button>
            <button type="button" className="btn-secondary" onClick={trigger} disabled={loading} title="Encola un análisis en segundo plano">
              <Play className="h-4 w-4" />
              Analizar
            </button>
          </div>
        </form>

        <div className="mt-6">
          <p className="label">Fuentes de información</p>
          <div className="flex flex-wrap gap-2">
            {providers.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProvider(item.id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  provider === item.id
                    ? 'border-accent-400/40 bg-accent-500/10 text-accent-200'
                    : 'border-white/10 text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="hint">{selectedProvider?.detail}</p>
          <p className="hint">
            <span className="font-medium text-slate-400">Consultar ahora</span> muestra el resultado al instante;{' '}
            <span className="font-medium text-slate-400">Analizar</span> lo deja en cola y actualiza la tabla automáticamente.
          </p>
        </div>

        {notice && (
          <div role="status" className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-sage-500/10 px-4 py-3 text-xs text-sage-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice.queued} análisis en cola.</span>
            <span className="badge bg-white/[0.08]">{statusLabel(notice.sandbox ? 'sandbox' : 'live')}</span>
          </div>
        )}
        {error && <p role="alert" className="mt-5 rounded-lg bg-critical-500/10 px-4 py-3 text-xs text-critical-300">{error}</p>}
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-base font-medium text-slate-100">Resultados</h2>
          {results.map((result, index) => (
            <div key={`${result.provider}-${index}`} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-slate-400" />
                    <p className="text-sm font-medium text-slate-100">{result.provider.toUpperCase()}</p>
                    <span className="badge bg-white/[0.05] text-slate-400">{result.source}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Objetivo: <span className="font-mono text-slate-300">{result.target}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <SeverityBadge severity={result.severity} />
                  <span className="text-lg font-semibold text-slate-100">{result.score.toFixed(0)}</span>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">{result.summary}</p>
              {result.indicators.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {result.indicators.map((indicator) => (
                    <span key={indicator} className="rounded bg-white/[0.05] px-2 py-1 font-mono text-[11px] text-slate-400">
                      {indicator}
                    </span>
                  ))}
                </div>
              )}
              {result.findings.length > 0 && (
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {result.findings.map((finding, findingIndex) => (
                    <div key={`${finding.title}-${findingIndex}`} className="surface-muted p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-slate-200">{finding.title}</p>
                        <SeverityBadge severity={finding.severity} />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{finding.description}</p>
                      {finding.cve && <p className="mt-2 font-mono text-[10px] text-accent-300">{finding.cve}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-medium text-slate-100">Análisis recientes</h2>
              <p className="mt-1 text-xs text-slate-500">Se actualizan solos cada 15 segundos</p>
            </div>
            <button className="btn-ghost h-8 w-8 !px-0" onClick={loadScans} aria-label="Actualizar análisis">
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
          {scans.length === 0 && !loadingScans ? (
            <EmptyState
              compact
              icon={Radar}
              title="Todavía no hay análisis"
              description="Programa uno con el botón «Analizar» para verlo aparecer aquí."
            />
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Objetivo</th>
                    <th>Fuente</th>
                    <th>Estado</th>
                    <th>Riesgo</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((scan) => (
                    <tr key={scan.id} className="cursor-pointer hover:bg-white/[0.03]" onClick={() => openScan(scan.id)}>
                      <td className="font-mono text-xs text-slate-200">{scan.target}</td>
                      <td className="text-xs uppercase text-slate-400">{scan.provider}</td>
                      <td className="text-xs text-slate-400">{statusLabel(scan.status)}</td>
                      <td className="text-xs font-medium text-slate-200">{scan.risk_score.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-medium text-slate-100">Detalle del análisis</h2>
          {!detail ? (
            <EmptyState
              compact
              icon={Search}
              title="Elige un análisis"
              description="Selecciona una fila de la tabla para ver sus hallazgos."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="surface-muted p-3">
                  <p className="text-xs text-slate-500">Fuente</p>
                  <p className="mt-1 text-xs font-medium uppercase text-slate-200">{detail.scan.provider}</p>
                </div>
                <div className="surface-muted p-3">
                  <p className="text-xs text-slate-500">Origen</p>
                  <p className="mt-1 text-xs font-medium text-slate-200">{detail.scan.source}</p>
                </div>
              </div>
              <p className="font-mono text-xs text-accent-300">{detail.scan.target}</p>
              <div className="space-y-2">
                {detail.findings.map((finding) => (
                  <div key={finding.id} className="surface-muted p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-slate-200">{finding.title}</p>
                      <SeverityBadge severity={finding.severity} />
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{finding.description}</p>
                  </div>
                ))}
                {detail.findings.length === 0 && (
                  <p className="text-xs text-slate-500">Este análisis no encontró hallazgos.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
