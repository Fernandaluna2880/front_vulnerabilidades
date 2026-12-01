import { KeyRound, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { authApi } from '../api/endpoints'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import type { MFASetupResponse } from '../types'

interface MFASetupModalProps {
  open: boolean
  onClose: () => void
}

export function MFASetupModal({ open, onClose }: MFASetupModalProps) {
  const { refreshUser } = useAuth()
  const [setup, setSetup] = useState<MFASetupResponse | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) {
      setSetup(null)
      setCode('')
      setError('')
      setMessage('')
      return
    }
    setLoading(true)
    authApi
      .setupMFA()
      .then((response) => setSetup(response.data))
      .catch((reason) => setError(extractErrorMessage(reason)))
      .finally(() => setLoading(false))
  }, [open])

  if (!open) {
    return null
  }

  const enable = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const response = await authApi.enableMFA(code)
      await refreshUser()
      setMessage(response.data.message)
      setCode('')
    } catch (reason) {
      setError(extractErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10 text-accent-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-medium text-slate-100">Verificación en dos pasos</h2>
              <p className="mt-0.5 text-xs text-slate-500">Compatible con Google Authenticator, 1Password y similares</p>
            </div>
          </div>
          <button className="btn-secondary h-8 w-8 !px-0" onClick={onClose} aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading && <p className="mt-6 text-center text-sm text-slate-400">Preparando la configuración...</p>}

        {setup && (
          <form onSubmit={enable} className="mt-6 space-y-4">
            <div className="flex justify-center">
              <img src={setup.qr_code} alt="Código QR de configuración TOTP" className="h-44 w-44 rounded-xl bg-white p-2" />
            </div>
            <div className="rounded-xl border border-white/10 bg-ink-950/70 p-3">
              <p className="label">Secreto manual</p>
              <p className="break-all font-mono text-xs text-accent-300">{setup.secret}</p>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">{setup.instructions}</p>
            <div>
              <label className="label" htmlFor="mfa-code">Código de verificación</label>
              <input
                id="mfa-code"
                className="input text-center font-mono tracking-[0.4em]"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                required
              />
            </div>
            {error && <p className="rounded-lg bg-critical-500/10 px-3 py-2 text-xs text-critical-300">{error}</p>}
            {message && <p className="rounded-lg bg-sage-500/10 px-3 py-2 text-xs text-sage-300">{message}</p>}
            <button type="submit" className="btn-primary w-full" disabled={loading || code.length !== 6}>
              {loading ? 'Verificando...' : 'Activar MFA'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
