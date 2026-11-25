import { Bell, ChevronDown, KeyRound, LogOut, Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAlerts } from '../context/AlertContext'
import { useAuth } from '../context/AuthContext'
import { MFASetupModal } from './MFASetupModal'

interface TopbarProps {
  onMenu: () => void
}

const titles: Record<string, string> = {
  '/': 'Centro de operaciones',
  '/scanner': 'Threat Scanner',
  '/assets': 'Activos monitoreados',
  '/incidents': 'Gestión de incidentes',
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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-cyber-950/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <button className="btn-secondary h-9 w-9 !px-0 lg:hidden" onClick={onMenu} aria-label="Abrir menú">
          <Menu className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-base font-semibold text-white sm:text-lg">{title}</h1>
          <p className="hidden text-[11px] text-slate-500 sm:block">Monitoreo continuo · paired SOC</p>
        </div>
      </div>

      <div className="flex items-center gap-2" ref={panelRef}>
        <div className="relative">
          <button
            className="btn-secondary relative h-9 w-9 !px-0"
            onClick={() => {
              setOpenPanel(openPanel === 'alerts' ? null : 'alerts')
              markAllRead()
            }}
            aria-label="Alertas"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>
          {openPanel === 'alerts' && (
            <div className="absolute right-0 top-11 w-80 overflow-hidden rounded-2xl border border-white/10 bg-cyber-900 shadow-2xl">
              <div className="border-b border-white/10 px-4 py-3">
                <p className="text-sm font-semibold text-white">Alertas en tiempo real</p>
                <p className="text-[11px] text-slate-500">SSE · eventos del SOC</p>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {alerts.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">Sin alertas nuevas</p>
                ) : (
                  alerts.map((alert) => (
                    <div key={alert.id} className="border-b border-white/5 px-4 py-3 last:border-0">
                      <p className="text-xs font-semibold text-slate-100">{alert.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{alert.message}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-cyan-400/70">{alert.severity}</p>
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
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-xs font-bold text-cyan-300">
              {user?.full_name?.slice(0, 1).toUpperCase() || 'U'}
            </span>
            <span className="hidden text-xs font-medium text-slate-200 sm:inline">{user?.full_name}</span>
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
          {openPanel === 'user' && (
            <div className="absolute right-0 top-11 w-56 overflow-hidden rounded-2xl border border-white/10 bg-cyber-900 p-1 shadow-2xl">
              <div className="px-3 py-2">
                <p className="truncate text-xs font-semibold text-white">{user?.email}</p>
                <p className="text-[10px] uppercase tracking-wider text-cyan-400">{user?.role}</p>
              </div>
              <button
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/5"
                onClick={() => {
                  setMfaOpen(true)
                  setOpenPanel(null)
                }}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {user?.mfa_enabled ? 'Gestionar MFA' : 'Configurar MFA'}
              </button>
              <button
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/10"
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
