import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description: string
  actions?: ReactNode
  eyebrow?: string
}

export function PageHeader({ title, description, actions, eyebrow }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-medium text-accent-300">{eyebrow}</p>}
        <h1 className={`font-display text-[30px] leading-tight tracking-tight text-slate-100 sm:text-[36px] ${eyebrow ? 'mt-1' : ''}`}>
          {title}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
