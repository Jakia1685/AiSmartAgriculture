import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import ServicePage from '@/pages/ServicePage'
import ProjectSummaryPage from '@/pages/ProjectSummaryPage'
import { serviceSegments } from '@/data/serviceSegments'
import DashboardPage from '@/pages/DashboardPage'
import NewAnalysisPage from '@/pages/NewAnalysisPage'
import AnalysisProgressPage from '@/pages/AnalysisProgressPage'
import AnalysisResultPage from '@/pages/AnalysisResultPage'
import HistoryPage from '@/pages/HistoryPage'
import AssistantPage from '@/pages/AssistantPage'
import ProfilePage from '@/pages/ProfilePage'
import MarketPage from '@/pages/MarketPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/project-summary" element={<ProjectSummaryPage />} />
          {serviceSegments.map(segment => <Route key={segment.id} path={`/app/${segment.id}`} element={<ServicePage key={segment.id} segmentId={segment.id} />} />)}
          <Route path="/app/crop-prediction" element={<Navigate to="/app/crop-recommendation" replace />} />
          <Route path="/app" element={<DashboardPage />} />
          <Route path="/app/analysis/new" element={<NewAnalysisPage />} />
          <Route path="/app/analysis/progress" element={<AnalysisProgressPage />} />
          <Route path="/app/analysis/result" element={<AnalysisResultPage />} />
          <Route path="/app/history" element={<HistoryPage />} />
          <Route path="/app/market" element={<MarketPage />} />
          <Route path="/app/assistant" element={<AssistantPage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
