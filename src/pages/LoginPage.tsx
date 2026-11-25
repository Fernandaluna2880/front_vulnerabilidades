import { ArrowRight, Fingerprint, KeyRound, LockKeyhole, Mail, ShieldCheck, Zap } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, verifyMFA, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('admin@cyberpulse.local')
  const [password, setPassword] = useState('Admin!2026Secure')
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
    <div className="flex min-h-screen items-center justify-center bg-cyber-950 p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-cyber-900 shadow-2xl shadow-black/50 md:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-cyber-850 p-10 md:flex">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-white">CyberPulse</p>
                <p className="text-[10px] uppercase tracking-[0.25em] text-cyan-400">SOC Platform</p>
              </div>
            </div>
            <h1 className="mt-14 text-3xl font-bold leading-tight text-white">
              Visibilidad, inteligencia y respuesta en un solo centro de operaciones.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Gestión de vulnerabilidades, credenciales comprometidas, amenazas y incidentes con trazabilidad completa y alertas en tiempo real.
            </p>
          </div>
          <div className="relative space-y-3">
            {[
              { icon: Fingerprint, text: 'Autenticación RS256, refresh rotatorio y MFA TOTP' },
              { icon: Zap, text: 'Worker pool asíncrono y SSE paraalertas inmediatas' },
              { icon: LockKeyhole, text: 'RBAC, anti-BOLA y cifrado AES-256-GCM' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-4 py-3">
                <item.icon className="h-4 w-4 shrink-0 text-cyan-300" />
                <span className="text-xs text-slate-300">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-center p-8 sm:p-12">
          <div className="mx-auto w-full max-w-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Acceso seguro</p>
            <h2 className="mt-2 text-2xl font-bold text-white">{mfaStep ? 'Verificación MFA' : 'Inicia sesión'}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {mfaStep ? 'Introduce el código de 6 dígitos de tu aplicación autenticadora.' : 'Usa tus credenciales corporativas para continuar.'}
            </p>

            <form onSubmit={mfaStep ? submitMFA : submitCredentials} className="mt-8 space-y-4">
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
                        required
                        minLength={8}
                      />
                    </div>
                  </div>
                </>
              )}

              {mfaStep && (
                <div>
                  <label className="label" htmlFor="code">Código TOTP</label>
                  <input
                    id="code"
                    className="input text-center font-mono text-lg tracking-[0.5em]"
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="000000"
                    autoFocus
                    required
                  />
                </div>
              )}

              {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Verificando...' : mfaStep ? 'Verificar código' : 'Entrar al SOC'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {!mfaStep && (
              <div className="mt-8 rounded-xl border border-white/10 bg-cyber-950/60 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Cuentas de demostración</p>
                <div className="mt-2 space-y-1 text-[11px] text-slate-400">
                  <p><span className="text-cyan-300">admin</span> · admin@cyberpulse.local / Admin!2026Secure</p>
                  <p><span className="text-cyan-300">analyst</span> · analyst@cyberpulse.local / Analyst!2026Secure</p>
                  <p><span className="text-cyan-300">viewer</span> · viewer@cyberpulse.local / Viewer!2026Secure</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
