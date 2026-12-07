import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AdminShell from '@/layout/AdminShell'
import ProtectedRoute from '@/components/ProtectedRoute'

// Pages
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import FarmersPage from '@/pages/FarmersPage'
import OutbreaksPage from '@/pages/OutbreaksPage'
import ModelsPage from '@/pages/ModelsPage'
import MarketPage from '@/pages/MarketPage'
import SensorsPage from '@/pages/SensorsPage'
import BroadcastsPage from '@/pages/BroadcastsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route path="/admin/login" element={<LoginPage />} />

        {/* Protected admin shell with nested routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="farmers" element={<FarmersPage />} />
          <Route path="outbreaks" element={<OutbreaksPage />} />
          <Route path="models" element={<ModelsPage />} />
          <Route path="market" element={<MarketPage />} />
          <Route path="sensors" element={<SensorsPage />} />
          <Route path="broadcasts" element={<BroadcastsPage />} />
        </Route>

        {/* Catch-all → redirect to admin */}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
