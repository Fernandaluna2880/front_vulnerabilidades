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
      <div className="flex min-h-screen items-center justify-center bg-cyber-950">
        <div className="flex flex-col items-center gap-3 text-cyan-300">
          <ShieldCheck className="h-8 w-8 animate-pulse" />
          <p className="text-sm">Verificando sesión...</p>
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
          <p className="text-4xl font-bold text-rose-400">403</p>
          <p className="mt-2 text-lg font-semibold text-white">Acceso denegado</p>
          <p className="mt-2 text-sm text-slate-400">Tu rol no tiene permisos para esta sección.</p>
        </div>
      </div>
    )
  }

  return children
}
