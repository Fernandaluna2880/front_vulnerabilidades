import type { Severity } from '../types'

const styles: Record<Severity, string> = {
  info: 'bg-sky-500/10 text-sky-300 ring-1 ring-inset ring-sky-400/20',
  low: 'bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/20',
  medium: 'bg-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-400/20',
  high: 'bg-orange-500/10 text-orange-300 ring-1 ring-inset ring-orange-400/20',
  critical: 'bg-rose-500/10 text-rose-300 ring-1 ring-inset ring-rose-400/20',
}

const labels: Record<Severity, string> = {
  info: 'Info',
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
}

export function SeverityBadge({ severity }: { severity: string }) {
  const key = (severity in styles ? severity : 'info') as Severity
  return <span className={`badge ${styles[key]}`}>{labels[key]}</span>
}
