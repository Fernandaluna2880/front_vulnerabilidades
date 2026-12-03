import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Database,
  FileSearch,
  Fingerprint,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Play,
  Radar,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { scanApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { SeverityBadge } from '../components/SeverityBadge'
import { providerLabel, statusLabel } from '../lib/labels'
import type { ProviderResult, Scan, ScanDetail, ScanTriggerResponse, Severity } from '../types'

type ProviderId = 'all' | 'leakcheck' | 'shodan' | 'virustotal'

interface ProviderMeta {
  id: ProviderId
  label: string
  detail: string
  accepts: string
  icon: LucideIcon
  tone: string
}

const providers: ProviderMeta[] = [
  {
    id: 'all',
    label: 'Todos los archivos',
    detail: 'Una pasada por las tres fuentes',
    accepts: 'Credenciales, infraestructura y reputación en un solo folio.',
    icon: Layers,
    tone: 'text-accent-300',
  },
  {
    id: 'leakcheck',
    label: 'LeakCheck',
    detail: 'Credenciales filtradas · sin clave',
    accepts: 'Correo, usuario o hash SHA-256 de correo. API pública gratuita (1 req/s).',
    icon: KeyRound,
    tone: 'text-sage-300',
  },
  {
    id: 'shodan',
    label: 'Shodan',
    detail: 'Exposición de activos',
    accepts: 'Funciona mejor con una IP o un dominio.',
    icon: Server,
    tone: 'text-info-300',
  },
  {
    id: 'virustotal',
    label: 'VirusTotal',
    detail: 'Reputación de indicadores',
    accepts: 'URL, dominio, IP o hash de archivo.',
    icon: ShieldAlert,
    tone: 'text-warm-300',
  },
]

const severityTone: Record<Severity, string> = {
  info: 'text-info-300',
  low: 'text-sage-300',
  medium: 'text-warm-300',
  high: 'text-warm-300',
  critical: 'text-critical-300',
}

const fieldNames: Record<string, string> = {
  email: 'correo',
  password: 'contraseña',
  username: 'usuario',
  first_name: 'nombre',
  last_name: 'apellido',
  name: 'nombre completo',
  address: 'dirección',
  phone: 'teléfono',
  dob: 'fecha de nacimiento',
  ip: 'IP',
  domain: 'dominio',
  url: 'URL',
  hash: 'hash',
}

function providerMeta(provider: string): ProviderMeta {
  return providers.find((item) => item.id === provider) ?? providers[1]
}

function providerDisplayName(provider: string): string {
  return providerLabel(provider)
}

function isLeakCheck(provider: string): boolean {
  return provider === 'leakcheck' || provider === 'hibp'
}

function leakSources(raw: Record<string, unknown>): { name: string; date?: string }[] {
  const source = raw?.sources
  if (!Array.isArray(source)) return []
  return source
    .map((entry) => {
      if (typeof entry === 'string') return { name: entry }
      if (entry && typeof entry === 'object') {
        const record = entry as Record<string, unknown>
        const name = String(record.name ?? '').trim()
        if (!name) return null
        const date = String(record.date ?? record.breach_date ?? '').trim()
        return date ? { name, date } : { name }
      }
      return null
    })
    .filter((entry): entry is { name: string; date?: string } => Boolean(entry))
}

function leakFields(raw: Record<string, unknown>): string[] {
  const fields = raw?.fields
  if (!Array.isArray(fields)) return []
  return fields
    .map((field) => String(field ?? '').trim())
    .filter(Boolean)
    .slice(0, 10)
}

function sourceModeLabel(source: string): string {
  return statusLabel(source)
}

function formatDate(value: string): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
}

export function ThreatScannerPage() {
  const [target, setTarget] = useState('soc@cyberpulse.local')
  const [provider, setProvider] = useState<ProviderId>('all')
  const [results, setResults] = useState<ProviderResult[]>([])
  const [scans, setScans] = useState<Scan[]>([])
  const [detail, setDetail] = useState<ScanDetail | null>(null)
  const [notice, setNotice] = useState<ScanTriggerResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingScans, setLoadingScans] = useState(true)

  const selectedProvider = useMemo(() => providerMeta(provider), [provider])

  const folio = useMemo(() => {
    const now = new Date()
    const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const time = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
    return `SOC-${date}-${time}`
  }, [])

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
    setNotice(null)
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
    <div className="art-board space-y-6 p-5 sm:p-7 lg:p-9">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b border-white/[0.07] pb-6">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="art-eyebrow">Cuaderno de campo · OSINT</p>
            <span className="text-slate-700">/</span>
            <p className="font-mono text-[10px] tracking-[0.18em] text-slate-500">FOLIO {folio}</p>
          </div>
          <h1 className="mt-2 font-display text-[32px] leading-[1.05] tracking-tight text-slate-100 sm:text-[42px]">
            Mesa de investigación
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Una ficha, tres fuentes y una pregunta: ¿qué sabe internet de este objetivo? Consulta al
            instante o deja el caso en la bitácora para que los workers lo trabajen.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="art-stamp">
            <Fingerprint className="h-3 w-3" />
            Revisión manual
          </span>
          <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-sage-400" />
            LeakCheck público · sin clave
          </span>
        </div>
      </header>

      <section className="art-paper overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-white/10 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <FileSearch className="h-4 w-4 text-accent-300" />
            <p className="art-eyebrow text-slate-400">Ficha de consulta</p>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
            {selectedProvider.label} · {selectedProvider.detail}
          </p>
        </div>

        <form onSubmit={lookup} className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <label className="label" htmlFor="target">
              ¿A quién estamos buscando?
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                id="target"
                className="input h-11 rounded-xl border-white/10 bg-black/25 pl-10 font-mono text-[13px] tracking-[0.01em] placeholder:font-sans placeholder:tracking-normal"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                placeholder="correo@dominio.com, usuario, IP o dominio"
                required
                maxLength={253}
              />
            </div>
            <p className="art-hand mt-2 text-[13px] text-slate-500">
              {selectedProvider.accepts}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className="btn-primary h-11 rounded-xl px-4 shadow-[0_10px_24px_-14px_rgba(47,158,143,0.9)]" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
              Consultar ahora
            </button>
            <button
              type="button"
              className="btn-secondary h-11 rounded-xl px-4"
              onClick={trigger}
              disabled={loading}
              title="Encola un análisis en segundo plano"
            >
              <Play className="h-4 w-4" />
              Dejar en cola
            </button>
          </div>
        </form>

        <div className="border-t border-dashed border-white/10 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="label !mb-0">Fuentes del expediente</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-600">Elige con intención</p>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {providers.map((item) => {
              const Icon = item.icon
              const active = provider === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProvider(item.id)}
                  aria-pressed={active}
                  className={`art-tab ${active ? 'art-tab-active' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-black/20 ${item.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    {active && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-500/15 text-accent-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[13px] font-medium text-slate-100">{item.label}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{item.detail}</p>
                  {item.id === 'leakcheck' && (
                    <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-sage-300/80">
                      Powered by LeakCheck <ArrowUpRight className="h-3 w-3" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {provider === 'leakcheck' && (
            <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-400/80" />
              LeakCheck no recibe ni devuelve contraseñas: solo fuentes y categorías de datos expuestos.
            </p>
          )}
        </div>

        {(notice || error || loading) && (
          <div className="border-t border-white/10 px-5 py-4 sm:px-6">
            {loading && (
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-400" />
                Consultando el archivo…
              </p>
            )}
            {notice && !loading && (
              <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-sage-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>{notice.queued} análisis en cola. La bitácora se actualizará sola.</span>
                <span className="badge bg-white/[0.07] text-slate-400">{statusLabel(notice.sandbox ? 'sandbox' : 'live')}</span>
              </div>
            )}
            {error && !loading && (
              <p role="alert" className="flex items-start gap-2 text-xs leading-relaxed text-critical-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
          </div>
        )}
      </section>

      {results.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <p className="art-eyebrow text-accent-300/80">Evidencia recogida</p>
              <h2 className="mt-1 font-display text-xl text-slate-100">Resultados de la consulta</h2>
            </div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-600">
              {results.length} {results.length === 1 ? 'fuente consultada' : 'fuentes consultadas'}
            </p>
          </div>

          <div className="space-y-3">
            {results.map((result, index) => {
              const meta = providerMeta(result.provider)
              const Icon = meta.icon
              const sources = isLeakCheck(result.provider) ? leakSources(result.raw) : []
              const fields = isLeakCheck(result.provider) ? leakFields(result.raw) : []
              const tone = severityTone[(result.severity in severityTone ? result.severity : 'info') as Severity]

              return (
                <article
                  key={`${result.provider}-${index}`}
                  className="art-paper animate-ink-in overflow-hidden"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-white/10 px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/25 ${meta.tone}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg leading-tight text-slate-100">{providerDisplayName(result.provider)}</h3>
                          <span className="badge bg-white/[0.06] text-slate-400">{sourceModeLabel(result.source)}</span>
                        </div>
                        <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                          Objetivo enmascarado · <span className="text-slate-300">{result.target}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <SeverityBadge severity={result.severity} />
                      <div className="text-right">
                        <p className={`font-display text-[26px] leading-none ${tone}`}>{result.score.toFixed(0)}</p>
                        <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-slate-600">Riesgo</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-5 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_260px]">
                    <div className="space-y-4">
                      <p className="art-hand text-[15px] leading-relaxed text-slate-300">{result.summary}</p>

                      {fields.length > 0 && (
                        <div>
                          <p className="art-eyebrow mb-2 text-slate-500">Datos que quedaron expuestos</p>
                          <div className="flex flex-wrap gap-1.5">
                            {fields.map((field) => (
                              <span key={field} className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-slate-300">
                                {fieldNames[field] ?? field}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {sources.length > 0 && (
                        <div>
                          <p className="art-eyebrow mb-2 text-slate-500">Fuentes donde aparece</p>
                          <ul className="space-y-1.5">
                            {sources.slice(0, 6).map((source, sourceIndex) => (
                              <li key={`${source.name}-${sourceIndex}`} className="flex items-center justify-between gap-3 text-[11px]">
                                <span className="flex min-w-0 items-center gap-2 text-slate-300">
                                  <span className="h-1 w-1 shrink-0 rounded-full bg-accent-400" />
                                  <span className="truncate">{source.name}</span>
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-slate-600">{source.date ?? 'sin fecha'}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {result.findings.length > 0 && (
                        <div className="grid gap-2.5 md:grid-cols-2">
                          {result.findings.map((finding, findingIndex) => (
                            <div key={`${finding.title}-${findingIndex}`} className="art-paper-soft p-3.5">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-medium leading-snug text-slate-200">{finding.title}</p>
                                <SeverityBadge severity={finding.severity} />
                              </div>
                              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{finding.description}</p>
                              {finding.cve && <p className="mt-2 font-mono text-[10px] text-accent-300">{finding.cve}</p>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <aside className="space-y-3">
                      <div className="art-paper-soft p-3.5">
                        <p className="art-eyebrow text-slate-500">Confianza de la fuente</p>
                        <div className="mt-2 flex items-end justify-between gap-2">
                          <p className="font-display text-2xl text-slate-100">{result.confidence.toFixed(0)}%</p>
                          <Sparkles className="h-3.5 w-3.5 text-accent-300/70" />
                        </div>
                        <div className="art-score-track mt-2">
                          <div className={`art-score-fill ${tone}`} style={{ width: `${Math.min(result.confidence, 100)}%` }} />
                        </div>
                      </div>

                      {result.indicators.length > 0 && (
                        <div className="art-paper-soft p-3.5">
                          <p className="art-eyebrow text-slate-500">Señales</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {result.indicators.slice(0, 8).map((indicator) => (
                              <span key={indicator} className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                                {indicator}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {isLeakCheck(result.provider) && (
                        <a
                          href="https://leakcheck.io"
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-2 rounded-lg border border-sage-500/20 bg-sage-500/[0.06] px-3 py-2 text-[11px] text-sage-300 transition-colors hover:bg-sage-500/10"
                        >
                          <span className="flex items-center gap-1.5">
                            <Database className="h-3.5 w-3.5" />
                            Powered by LeakCheck
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </aside>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="art-paper overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-dashed border-white/10 px-5 py-4">
            <div>
              <p className="art-eyebrow text-slate-500">Bitácora</p>
              <h2 className="mt-1 font-display text-lg text-slate-100">Análisis recientes</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 text-[10px] text-slate-600 sm:inline-flex">
                <Clock3 className="h-3 w-3" />
                cada 15 s
              </span>
              <button className="btn-ghost h-8 w-8 !px-0" onClick={loadScans} aria-label="Actualizar análisis">
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {scans.length === 0 && !loadingScans ? (
            <EmptyState
              compact
              icon={Radar}
              title="La bitácora está en blanco"
              description="Deja un caso en cola con «Dejar en cola» y aparecerá aquí en unos segundos."
            />
          ) : (
            <div className="max-h-[420px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 z-10 bg-[#111820]/95 backdrop-blur">
                  <tr>
                    <th className="px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">N.º</th>
                    <th className="px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">Objetivo</th>
                    <th className="px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">Fuente</th>
                    <th className="px-3 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">Estado</th>
                    <th className="px-4 py-2.5 text-right text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">Riesgo</th>
                  </tr>
                </thead>
                <tbody>
                  {scans.map((scan, index) => {
                    const active = detail?.scan.id === scan.id
                    return (
                      <tr
                        key={scan.id}
                        className={`art-log-row cursor-pointer ${active ? 'art-log-row-selected' : ''}`}
                        onClick={() => openScan(scan.id)}
                      >
                        <td className="px-4 py-3 font-mono text-[10px] text-slate-600">{String(index + 1).padStart(2, '0')}</td>
                        <td className="max-w-[190px] truncate px-3 py-3 font-mono text-[11px] text-slate-200">{scan.target}</td>
                        <td className="px-3 py-3 text-[10px] text-slate-400">{providerLabel(scan.provider)}</td>
                        <td className="px-3 py-3 text-[10px] text-slate-400">{statusLabel(scan.status)}</td>
                        <td className="px-4 py-3 text-right font-display text-sm text-slate-200">{scan.risk_score.toFixed(0)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="art-paper p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="art-eyebrow text-slate-500">Expediente</p>
              <h2 className="mt-1 font-display text-lg text-slate-100">Detalle del análisis</h2>
            </div>
            <ShieldCheck className="h-5 w-5 text-slate-600" />
          </div>

          {!detail ? (
            <EmptyState
              compact
              icon={Search}
              title="Elige una hoja de la bitácora"
              description="Al seleccionar un análisis verás sus hallazgos y su origen, como una nota al margen."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <div className="art-paper-soft p-3.5">
                <p className="art-eyebrow text-slate-500">Objetivo</p>
                <p className="mt-1 break-all font-mono text-[11px] text-accent-300">{detail.scan.target}</p>
                <div className="art-rule my-3" />
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <p className="text-slate-600">Fuente</p>
                    <p className="mt-0.5 text-slate-200">{providerLabel(detail.scan.provider)}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Origen</p>
                    <p className="mt-0.5 text-slate-200">{statusLabel(detail.scan.source)}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Riesgo</p>
                    <p className="mt-0.5 font-display text-base text-slate-100">{detail.scan.risk_score.toFixed(0)} / 100</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Cierre</p>
                    <p className="mt-0.5 text-slate-200">{formatDate(detail.scan.finished_at ?? detail.scan.created_at)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {detail.findings.map((finding) => (
                  <div key={finding.id} className="art-paper-soft p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium leading-snug text-slate-200">{finding.title}</p>
                      <SeverityBadge severity={finding.severity} />
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{finding.description}</p>
                  </div>
                ))}
                {detail.findings.length === 0 && (
                  <p className="art-hand px-1 text-[13px] text-slate-500">
                    Esta hoja no tiene hallazgos. A veces el silencio también es una respuesta.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-[10px] text-slate-600">
        <p className="flex items-center gap-2">
          <Fingerprint className="h-3.5 w-3.5" />
          CyberPulse · archivo de inteligencia · datos enmascarados en pantalla
        </p>
        <a
          href="https://leakcheck.io"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-sage-300"
        >
          Powered by LeakCheck
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </footer>
    </div>
  )
}
