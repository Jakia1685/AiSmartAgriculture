import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const ROUTE_META = {
  '/admin': { title: 'Dashboard', subtitle: 'Platform overview & real-time metrics' },
  '/admin/farmers': { title: 'Farmers', subtitle: 'Manage farmer accounts and profiles' },
  '/admin/outbreaks': { title: 'Disease Outbreaks', subtitle: 'Monitor and manage agricultural disease events' },
  '/admin/models': { title: 'AI Models', subtitle: 'Monitor model performance and accuracy' },
  '/admin/market': { title: 'Market Prices', subtitle: 'Manage crop prices and commodity data' },
  '/admin/sensors': { title: 'IoT Sensors', subtitle: 'Real-time field sensor telemetry' },
  '/admin/broadcasts': { title: 'Broadcasts', subtitle: 'SMS and push notification management' },
  '/admin/settings': { title: 'Settings', subtitle: 'Platform configuration and preferences' },
}

export default function AdminShell() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()

  const meta = ROUTE_META[location.pathname] || ROUTE_META['/admin']

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8faf9]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title={meta.title} subtitle={meta.subtitle} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
