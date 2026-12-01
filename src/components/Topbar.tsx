import { Bell, ChevronDown, KeyRound, LogOut, Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAlerts } from '../context/AlertContext'
import { useAuth } from '../context/AuthContext'
import { roleLabel } from '../lib/labels'
import { MFASetupModal } from './MFASetupModal'
import { SeverityBadge } from './SeverityBadge'

interface TopbarProps {
  onMenu: () => void
}

const titles: Record<string, string> = {
  '/': 'Resumen',
  '/scanner': 'Escáner',
  '/assets': 'Activos',
  '/incidents': 'Incidentes',
  '/rbac': 'Usuarios y permisos',
}

export function Topbar({ onMenu }: TopbarProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { alerts, unread, markAllRead } = useAlerts()
  const [openPanel, setOpenPanel] = useState<'alerts' | 'user' | null>(null)
  const [mfaOpen, setMfaOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpenPanel(null)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const title = titles[pathname] || 'CyberPulse'

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-ink-950/95 px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button className="btn-ghost h-9 w-9 !px-0 lg:hidden" onClick={onMenu} aria-label="Abrir menú">
          <Menu className="h-5 w-5" />
        </button>
        <p className="text-xs text-slate-500">
          CyberPulse <span className="mx-1.5 text-slate-700">/</span>{' '}
          <span className="font-medium text-slate-300">{title}</span>
        </p>
      </div>

      <div className="flex items-center gap-2" ref={panelRef}>
        <div className="relative">
          <button
            className="btn-ghost relative h-9 w-9 !px-0"
            onClick={() => {
              setOpenPanel(openPanel === 'alerts' ? null : 'alerts')
              markAllRead()
            }}
            aria-label="Alertas"
            aria-expanded={openPanel === 'alerts'}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-semibold text-slate-950">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>
          {openPanel === 'alerts' && (
            <div className="absolute right-0 top-11 w-80 overflow-hidden rounded-xl border border-white/10 bg-ink-900 shadow-xl">
              <div className="border-b border-white/10 px-4 py-3">
                <p className="text-sm font-medium text-slate-100">Alertas</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Lo que ocurre mientras trabajas</p>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {alerts.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-500">
                    Todo tranquilo. Cuando haya novedades, aparecerán aquí.
                  </p>
                ) : (
                  alerts.map((alert) => (
                    <div key={alert.id} className="border-b border-white/5 px-4 py-3 last:border-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-slate-200">{alert.title}</p>
                        <SeverityBadge severity={alert.severity} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">{alert.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            className="btn-secondary gap-2 !py-1.5"
            onClick={() => setOpenPanel(openPanel === 'user' ? null : 'user')}
            aria-expanded={openPanel === 'user'}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/[0.08] text-xs font-semibold text-slate-200">
              {user?.full_name?.slice(0, 1).toUpperCase() || 'U'}
            </span>
            <span className="hidden text-xs text-slate-200 sm:inline">{user?.full_name?.split(' ')[0]}</span>
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
          {openPanel === 'user' && (
            <div className="absolute right-0 top-11 w-60 overflow-hidden rounded-xl border border-white/10 bg-ink-900 p-1 shadow-xl">
              <div className="px-3 py-2">
                <p className="truncate text-xs font-medium text-slate-100">{user?.email}</p>
                <p className="mt-0.5 text-[11px] text-accent-300">{user ? roleLabel(user.role) : ''}</p>
              </div>
              <button
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5"
                onClick={() => {
                  setMfaOpen(true)
                  setOpenPanel(null)
                }}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {user?.mfa_enabled ? 'Gestionar verificación en dos pasos' : 'Activar verificación en dos pasos'}
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-critical-300 hover:bg-critical-500/10"
                onClick={handleLogout}
              >
                <LogOut className="h-3.5 w-3.5" />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>

      <MFASetupModal open={mfaOpen} onClose={() => setMfaOpen(false)} />
    </header>
  )
}
