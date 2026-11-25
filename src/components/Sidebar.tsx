import { AlertTriangle, LayoutDashboard, Radar, Server, ShieldCheck, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Role } from '../types'

interface SidebarProps {
  mobileOpen: boolean
  onNavigate: () => void
}

const items: { to: string; label: string; icon: typeof LayoutDashboard; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/scanner', label: 'Threat Scanner', icon: Radar },
  { to: '/assets', label: 'Activos', icon: Server },
  { to: '/incidents', label: 'Incidentes', icon: AlertTriangle },
  { to: '/rbac', label: 'Usuarios y RBAC', icon: Users, roles: ['admin'] },
]

export function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const { user, hasRole } = useAuth()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-cyber-900/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-6">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
          <ShieldCheck className="h-5 w-5" />
          <span className="absolute inset-0 animate-pulse-ring rounded-xl border border-cyan-400/40" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-wide text-white">CyberPulse</p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/70">Security Operations</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        {items
          .filter((item) => !item.roles || hasRole(...item.roles))
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 shadow-inner shadow-cyan-500/10'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`
              }
            >
              <item.icon className="h-4.5 w-4.5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-cyber-950/60 p-3">
          <p className="text-[10px] uppercase tracking-widest text-slate-500">Sesión activa</p>
          <p className="mt-1 truncate text-sm font-semibold text-slate-200">{user?.full_name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span className="text-[11px] text-slate-400">Sistema operativo</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
