import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle: string
  icon: LucideIcon
  accent?: 'cyan' | 'rose' | 'emerald' | 'amber'
}

const accents = {
  cyan: 'text-cyan-300 bg-cyan-500/10 border-cyan-400/20',
  rose: 'text-rose-300 bg-rose-500/10 border-rose-400/20',
  emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20',
  amber: 'text-amber-300 bg-amber-500/10 border-amber-400/20',
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan' }: StatCardProps) {
  return (
    <div className="card card-hover flex items-start justify-between gap-4 p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold text-white">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${accents[accent]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  )
}
