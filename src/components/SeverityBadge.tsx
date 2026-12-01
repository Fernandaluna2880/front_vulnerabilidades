import type { Severity } from '../types'

const styles: Record<Severity, string> = {
  info: 'bg-info-500/10 text-info-300',
  low: 'bg-sage-500/10 text-sage-300',
  medium: 'bg-warm-500/10 text-warm-300',
  high: 'bg-warm-500/10 text-warm-300',
  critical: 'bg-critical-500/10 text-critical-300',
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
