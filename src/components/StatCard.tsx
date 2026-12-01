import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle: string
  icon: LucideIcon
  accent?: 'cyan' | 'rose' | 'emerald' | 'amber'
  featured?: boolean
}

const dots = {
  cyan: 'bg-accent-400',
  rose: 'bg-critical-400',
  emerald: 'bg-sage-400',
  amber: 'bg-warm-400',
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan', featured = false }: StatCardProps) {
  return (
    <div
      className={`px-5 py-4 lg:first:pl-6 lg:last:pr-6 ${
        featured ? 'bg-warm-500/[0.04]' : ''
      } border-b border-white/10 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs text-slate-400">
          <span className={`h-1.5 w-1.5 rounded-full ${dots[accent]}`} />
          {title}
        </p>
        <Icon className="h-3.5 w-3.5 shrink-0 text-slate-600" />
      </div>
      <p className={`mt-2 font-display tracking-tight text-slate-100 ${featured ? 'text-4xl' : 'text-3xl'}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>
    </div>
  )
}
