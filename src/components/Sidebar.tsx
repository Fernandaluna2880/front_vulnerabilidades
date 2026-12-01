import { AlertTriangle, LayoutDashboard, Radar, Server, ShieldCheck, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { roleLabel } from '../lib/labels'
import type { Role } from '../types'

interface SidebarProps {
  mobileOpen: boolean
  onNavigate: () => void
}

const items: { to: string; label: string; icon: typeof LayoutDashboard; roles?: Role[] }[] = [
  { to: '/', label: 'Resumen', icon: LayoutDashboard },
  { to: '/scanner', label: 'Escáner', icon: Radar },
  { to: '/assets', label: 'Activos', icon: Server },
  { to: '/incidents', label: 'Incidentes', icon: AlertTriangle },
  { to: '/rbac', label: 'Usuarios y permisos', icon: Users, roles: ['admin'] },
]

export function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const { user, hasRole } = useAuth()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-ink-900 transition-transform duration-200 lg:translate-x-0 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500/10 text-accent-300">
          <ShieldCheck className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-slate-100">CyberPulse</p>
          <p className="text-[10px] text-slate-500">Centro de operaciones</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Navegación principal">
        <p className="px-3 pb-2 text-[11px] font-medium text-slate-500">Espacio de trabajo</p>
        {items
          .filter((item) => !item.roles || hasRole(...item.roles))
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg border-l-2 px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'border-accent-400 bg-white/[0.06] text-slate-100'
                    : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
          <p className="truncate text-sm font-medium text-slate-200">{user?.full_name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{user?.email}</p>
          {user && (
            <span className="mt-2 inline-flex rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-slate-300">
              {roleLabel(user.role)}
            </span>
          )}
        </div>
      </div>
    </aside>
  )
}
