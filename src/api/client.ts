import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiErrorBody, TokenResponse } from '../types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api/v1'
const REFRESH_URL = `${API_URL}/auth/refresh`
const UNAUTHORIZED_EVENT = 'cyberpulse:unauthorized'

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean }

let accessToken: string | null = null
let refreshInFlight: Promise<string | null> | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function apiBaseUrl(): string {
  return API_URL
}

export function dispatchUnauthorized(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
  }
}

export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const details = error.response?.data?.details
    if (Array.isArray(details) && details.length > 0) {
      return details.join(' · ')
    }
    if (typeof details === 'string' && details.length > 0) {
      return details
    }
    return error.response?.data?.error || error.message || 'Error de comunicación con el servidor'
  }
  return error instanceof Error ? error.message : 'Error inesperado'
}

function isAuthBypass(url?: string): boolean {
  if (!url) {
    return false
  }
  return url.includes('/auth/login') || url.includes('/auth/mfa/verify') || url.includes('/auth/refresh')
}

function performRefresh(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<TokenResponse>(REFRESH_URL, {}, { withCredentials: true, timeout: 15000 })
      .then((response) => {
        const token = response.data.access_token
        setAccessToken(token)
        return token
      })
      .catch(() => {
        setAccessToken(null)
        dispatchUnauthorized()
        return null
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  if (accessToken && !isAuthBypass(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as RetryConfig | undefined
    if (!original || original._retry || isAuthBypass(original.url)) {
      return Promise.reject(error)
    }
    if (error.response?.status !== 401) {
      return Promise.reject(error)
    }
    original._retry = true
    const token = await performRefresh()
    if (!token) {
      return Promise.reject(error)
    }
    original.headers.Authorization = `Bearer ${token}`
    return api(original)
  },
)
