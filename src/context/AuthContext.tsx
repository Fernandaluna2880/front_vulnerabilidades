import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/endpoints'
import { extractErrorMessage, setAccessToken } from '../api/client'
import type { Role, User } from '../types'

interface AuthContextValue {
  user: User | null
  accessToken: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  verifyMFA: (code: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  hasRole: (...roles: Role[]) => boolean
}

const UNAUTHORIZED_EVENT = 'cyberpulse:unauthorized'
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessToken, setToken] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const applyToken = useCallback((token: string) => {
    setAccessToken(token)
    setToken(token)
  }, [])

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setToken(null)
    setUser(null)
    setChallenge(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const response = await authApi.me()
    setUser(response.data)
  }, [])

  useEffect(() => {
    let active = true
    const onUnauthorized = () => {
      if (active) {
        clearSession()
      }
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    authApi
      .me()
      .then((response) => {
        if (active) {
          setUser(response.data)
        }
      })
      .catch(() => {
        if (active) {
          clearSession()
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    }
  }, [clearSession])

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await authApi.login(email, password)
      if (response.data.mfa_required && response.data.challenge_token) {
        setChallenge(response.data.challenge_token)
        return true
      }
      if (!response.data.access_token) {
        throw new Error('El servidor no devolvió un token de acceso')
      }
      applyToken(response.data.access_token)
      await refreshUser()
      return false
    },
    [applyToken, refreshUser],
  )

  const verifyMFA = useCallback(
    async (code: string) => {
      if (!challenge) {
        throw new Error('No hay un desafío MFA activo')
      }
      const response = await authApi.verifyMFA(challenge, code)
      applyToken(response.data.access_token)
      setChallenge(null)
      await refreshUser()
    },
    [applyToken, challenge, refreshUser],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      clearSession()
    }
  }, [clearSession])

  const hasRole = useCallback(
    (...roles: Role[]) => {
      if (roles.length === 0) {
        return true
      }
      if (!user) {
        return false
      }
      return user.role === 'admin' || roles.includes(user.role)
    },
    [user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({ user, accessToken, loading, login, verifyMFA, logout, refreshUser, hasRole }),
    [accessToken, hasRole, loading, login, logout, refreshUser, user, verifyMFA],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error(extractErrorMessage(new Error('useAuth debe usarse dentro de AuthProvider')))
  }
  return context
}
