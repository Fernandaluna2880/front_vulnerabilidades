import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AlertProvider } from './context/AlertContext'
import { AuthProvider } from './context/AuthContext'
import { AssetsPage } from './pages/AssetsPage'
import { DashboardPage } from './pages/DashboardPage'
import { IncidentsPage } from './pages/IncidentsPage'
import { LoginPage } from './pages/LoginPage'
import { ThreatScannerPage } from './pages/ThreatScannerPage'
import { UsersRBACPage } from './pages/UsersRBACPage'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AlertProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/scanner" element={<ThreatScannerPage />} />
              <Route path="/assets" element={<AssetsPage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route
                path="/rbac"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <UsersRBACPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AlertProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
