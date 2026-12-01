import { ArrowRight, KeyRound, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, verifyMFA, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [mfaStep, setMfaStep] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/'

  if (user) {
    return <Navigate to={destination} replace />
  }

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const mfaRequired = await login(email, password)
      if (mfaRequired) {
        setMfaStep(true)
      } else {
        navigate(destination, { replace: true })
      }
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  const submitMFA = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await verifyMFA(code)
      navigate(destination, { replace: true })
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500/10 text-accent-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="font-display text-lg tracking-tight text-slate-100">CyberPulse</span>
        </div>

        <div className="card relative overflow-hidden p-7 sm:p-8">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-accent-500" />
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-accent-300">
            {mfaStep ? <KeyRound className="h-5 w-5" /> : <LockKeyhole className="h-5 w-5" />}
          </div>
          <h1 className="mt-5 font-display text-[32px] leading-tight text-slate-100">
            {mfaStep ? 'Verifica tu identidad' : 'Bienvenida de nuevo'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {mfaStep
              ? 'Escribe el código de 6 dígitos de tu aplicación de autenticación.'
              : 'Entra a tu centro de operaciones para revisar el estado de seguridad.'}
          </p>

          <form onSubmit={mfaStep ? submitMFA : submitCredentials} className="mt-7 space-y-4">
            {!mfaStep && (
              <>
                <div>
                  <label className="label" htmlFor="email">Correo electrónico</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      id="email"
                      type="email"
                      className="input pl-10"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="password">Contraseña</label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      id="password"
                      type="password"
                      className="input pl-10"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {mfaStep && (
              <div>
                <label className="label" htmlFor="code">Código de verificación</label>
                <input
                  id="code"
                  className="input text-center font-mono text-lg tracking-[0.4em]"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="000000"
                  autoFocus
                  required
                />
                <p className="hint">El código cambia cada 30 segundos. Nunca lo compartas.</p>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-lg bg-critical-500/10 px-3 py-2 text-xs text-critical-300">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Un momento...' : mfaStep ? 'Verificar código' : 'Entrar al SOC'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[11px] text-slate-600">
          Acceso restringido al equipo de seguridad.
        </p>
      </div>
    </div>
  )
}
