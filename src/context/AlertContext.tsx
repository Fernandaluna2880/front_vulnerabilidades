import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiBaseUrl } from '../api/client'
import { useAuth } from './AuthContext'

export interface LiveAlert {
  id: string
  type: string
  title: string
  message: string
  severity: string
  timestamp: string
}

interface AlertContextValue {
  alerts: LiveAlert[]
  unread: number
  markAllRead: () => void
  clear: () => void
}

const AlertContext = createContext<AlertContextValue | null>(null)
const EVENT_TYPES = [
  'security_alert',
  'scan_completed',
  'scan_failed',
  'incident_created',
  'incident_updated',
  'incident_event',
]

function streamUrl(token: string): string {
  const base = apiBaseUrl()
  const absolute = base.startsWith('http') ? base : `${window.location.origin}${base}`
  return `${absolute}/events/stream?token=${encodeURIComponent(token)}`
}

export function AlertProvider({ children }: { children: ReactNode }) {
  const { accessToken } = useAuth()
  const [alerts, setAlerts] = useState<LiveAlert[]>([])
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!accessToken) {
      return
    }
    const source = new EventSource(streamUrl(accessToken))
    const handler = (event: Event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as LiveAlert
        setAlerts((current) => [payload, ...current].slice(0, 50))
        setUnread((current) => current + 1)
      } catch {
        setAlerts((current) => current)
      }
    }
    EVENT_TYPES.forEach((type) => source.addEventListener(type, handler))
    return () => {
      EVENT_TYPES.forEach((type) => source.removeEventListener(type, handler))
      source.close()
    }
  }, [accessToken])

  const markAllRead = useCallback(() => setUnread(0), [])
  const clear = useCallback(() => {
    setAlerts([])
    setUnread(0)
  }, [])

  const value = useMemo<AlertContextValue>(
    () => ({ alerts, unread, markAllRead, clear }),
    [alerts, clear, markAllRead, unread],
  )

  return <AlertContext.Provider value={value}>{children}</AlertContext.Provider>
}

export function useAlerts(): AlertContextValue {
  const context = useContext(AlertContext)
  if (!context) {
    throw new Error('useAlerts debe usarse dentro de AlertProvider')
  }
  return context
}
