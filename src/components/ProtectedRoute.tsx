import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Role } from '../types'

interface ProtectedRouteProps {
  children: ReactNode
  roles?: Role[]
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading, hasRole } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <ShieldCheck className="h-7 w-7 animate-pulse text-accent-300" />
          <p className="text-sm">Comprobando tu sesión...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (roles && !hasRole(...roles)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="card max-w-md p-8 text-center">
          <p className="text-sm font-medium text-critical-300">403</p>
          <p className="mt-2 text-lg font-semibold text-slate-100">Esta sección no está disponible para tu rol</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Si crees que deberías tener acceso, pide al administrador que revise tus permisos.
          </p>
        </div>
      </div>
    )
  }

  return children
}
