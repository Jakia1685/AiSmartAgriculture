import { useState, useEffect } from 'react'
import {
  Users, Sprout, Wifi, ScanSearch, AlertTriangle,
  Activity, ArrowRight, CheckCircle,
} from 'lucide-react'
import StatCard from '@/components/StatCard'
import Card, { CardBody } from '@/components/Card'
import Badge from '@/components/Badge'
import { Link } from 'react-router-dom'
import { adminStats } from '@/data/adminMockData'
import { listenFarmers, listenRecentAnalyses, listenOutbreaks } from '@/lib/firestore'

function statusBadgeVariant(status) {
  if (status === 'Completed') return 'success'
  if (status === 'Alert Sent') return 'danger'
  return 'muted'
}

function outbreakVariant(severity) {
  if (severity === 'Critical') return 'critical'
  if (severity === 'High') return 'danger'
  if (severity === 'Medium') return 'warning'
  return 'info'
}

export default function DashboardPage() {
  const [stats, setStats] = useState(adminStats)
  const [analyses, setAnalyses] = useState([])
  const [outbreaks, setOutbreaks] = useState([])

  useEffect(() => {
    const unsubFarmers = listenFarmers(
      (list) => {
        setStats((prev) => ({ ...prev, totalFarmers: list.length }))
      },
      () => {}
    )

    const unsubAnalyses = listenRecentAnalyses(
      (list) => {
        setAnalyses(list)
        const today = new Date().toISOString().split('T')[0]
        const todayCount = list.filter((a) => {
          const ts = a.createdAt?.toDate?.()
          return ts && ts.toISOString().split('T')[0] === today
        }).length
        setStats((prev) => ({ ...prev, scansPerformedToday: todayCount }))
      },
      () => {}
    )

    const unsubOutbreaks = listenOutbreaks(
      (list) => {
        setOutbreaks(list.slice(0, 3))
        setStats((prev) => ({
          ...prev,
          activeDiseaseAlerts: list.length,
          highSeverityAlerts: list.filter((o) => o.severity === 'Critical' || o.severity === 'High').length,
        }))
      },
      () => {}
    )

    return () => {
      unsubFarmers()
      unsubAnalyses()
      unsubOutbreaks()
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Farmers"
          value={stats.totalFarmers.toLocaleString()}
          trend={stats.farmersGrowth}
          trendDir="up"
          iconBg="bg-primary/10"
          iconColor="text-primary"
        />
        <StatCard
          icon={Sprout}
          label="Monitored Hectares"
          value={stats.monitoredHectares.toLocaleString()}
          sub="Across all districts"
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          icon={ScanSearch}
          label="Scans Today"
          value={stats.scansPerformedToday.toLocaleString()}
          trend={stats.scansGrowth}
          trendDir="up"
          iconBg="bg-sky-50"
          iconColor="text-sky-600"
        />
        <StatCard
          icon={AlertTriangle}
          label="Disease Alerts"
          value={`${stats.activeDiseaseAlerts} Active`}
          sub={`${stats.highSeverityAlerts} critical`}
          iconBg="bg-rose-50"
          iconColor="text-rose-500"
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Wifi}
          label="IoT Sensors Online"
          value={`${stats.activeIoTSensors}`}
          sub={`${stats.sensorsOnlinePct}% operational`}
          trend="+98.2%"
          trendDir="up"
          iconBg="bg-violet-50"
          iconColor="text-violet-500"
        />
        <StatCard
          icon={Activity}
          label="System Health"
          value={`${stats.systemHealth}%`}
          sub="Uptime this month"
          iconBg="bg-teal-50"
          iconColor="text-teal-600"
        />
        <div className="bg-gradient-to-br from-primary to-primary-light rounded-2xl p-5 text-white col-span-2">
          <p className="text-xs font-semibold opacity-80 uppercase tracking-wide mb-1">Platform Status</p>
          <p className="text-2xl font-bold mb-1">All Systems Operational</p>
          <p className="text-xs opacity-70">API: OK · AI Engine: OK · IoT Gateway: OK · DB: OK</p>
          <div className="mt-3 flex items-center gap-2 text-xs opacity-80">
            <CheckCircle size={12} />
            Last checked 2 minutes ago
          </div>
        </div>
      </div>

      {/* Analytics Graphics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Activity Bar Chart */}
        <Card className="lg:col-span-2" title="7-Day AI Scan & Prediction Activity">
          <CardBody>
            {(() => {
              const days = Array.from({ length: 7 }, (_, idx) => {
                const d = new Date()
                d.setDate(d.getDate() - (6 - idx))
                const iso = d.toISOString().split('T')[0]
                const label = d.toLocaleDateString(undefined, { weekday: 'short' })
                const count = analyses.filter((a) => {
                  const ts = a.createdAt?.toDate?.()
                  return ts && ts.toISOString().split('T')[0] === iso
                }).length
                return { iso, label, count }
              })
              const maxVal = Math.max(1, ...days.map((d) => d.count))
              return (
                <div className="space-y-4">
                  <div className="h-44 flex items-end gap-3 pt-4 px-2">
                    {days.map((d) => {
                      const heightPct = d.count === 0 ? 6 : Math.max(14, Math.round((d.count / maxVal) * 100))
                      return (
                        <div key={d.iso} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-xs font-bold text-gray-700">{d.count}</span>
                          <div className="w-full max-w-[44px] bg-gray-100 rounded-t-xl h-32 flex items-end overflow-hidden">
                            <div
                              className="w-full rounded-t-xl bg-gradient-to-t from-primary to-emerald-400 transition-all duration-500"
                              style={{ height: `${heightPct}%` }}
                              title={`${d.label}: ${d.count} analyses`}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-500">{d.label}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </CardBody>
        </Card>

        {/* Service Usage Donut Chart */}
        <Card title="AI Service Breakdown">
          <CardBody>
            {(() => {
              const diseaseCount = analyses.filter((a) => a.serviceId === 'disease-detection').length
              const cropCount = analyses.filter((a) => a.serviceId === 'crop-recommendation').length
              const yieldCount = analyses.filter((a) => a.serviceId === 'yield-prediction').length
              const total = diseaseCount + cropCount + yieldCount
              const slices = [
                { label: 'Disease Detection', count: diseaseCount, color: '#0d631b' },
                { label: 'Crop Recommendation', count: cropCount, color: '#0284c7' },
                { label: 'Yield Prediction', count: yieldCount, color: '#d97706' },
              ]
              const radius = 44
              const circumference = 2 * Math.PI * radius
              let offset = 0

              return (
                <div className="flex flex-col items-center gap-5">
                  <div className="relative w-32 h-32">
                    <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                      <circle cx="55" cy="55" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="14" />
                      {total > 0 &&
                        slices.map((s) => {
                          const len = (s.count / total) * circumference
                          const el = (
                            <circle
                              key={s.label}
                              cx="55"
                              cy="55"
                              r={radius}
                              fill="none"
                              stroke={s.color}
                              strokeWidth="14"
                              strokeDasharray={`${len} ${circumference - len}`}
                              strokeDashoffset={-offset}
                            />
                          )
                          offset += len
                          return el
                        })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-gray-900">{total}</span>
                      <span className="text-[11px] text-gray-400">Total</span>
                    </div>
                  </div>
                  <div className="w-full space-y-2">
                    {slices.map((s) => (
                      <div key={s.label} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-gray-600 font-medium">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                          {s.label}
                        </span>
                        <span className="font-bold text-gray-800">{s.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
          </CardBody>
        </Card>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Analyses Feed */}
        <Card
          className="lg:col-span-2"
          title="Real-time Analysis Feed"
          action={
            <Link to="/admin/farmers" className="text-xs text-primary font-medium flex items-center gap-1 hover:gap-2 transition-all">
              View All <ArrowRight size={12} />
            </Link>
          }
        >
          <div className="divide-y divide-gray-50">
            {analyses.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-gray-400">
                No live analyses yet. Farmer predictions and leaf scans will appear here in real time.
              </div>
            ) : (
              analyses.slice(0, 12).map((item) => {
                const ts = item.createdAt?.toDate ? item.createdAt.toDate() : null
                const timeStr = ts
                  ? ts.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                  : 'Just now'
                const farmerLabel = item.userName || item.userEmail || item.farmerId || 'Farmer'
                const serviceLabel = item.serviceTitle || item.serviceId || 'Analysis'
                const resultLabel = item.headline || item.summary || 'Completed'
                const statusLabel = item.status === 'completed' ? 'Completed' : item.status || 'Completed'

                return (
                  <div key={item.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50/50 transition-colors">
                    {item.imageDataUrl ? (
                      <img
                        src={item.imageDataUrl}
                        alt={resultLabel}
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-gray-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <ScanSearch size={16} className="text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-800">{farmerLabel}</span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-primary font-medium">{serviceLabel}</span>
                        {item.crop && item.crop !== 'General' && (
                          <>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-400">{item.crop}</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs font-medium text-gray-700 mt-0.5 truncate">{resultLabel}</p>
                      {item.inputsSummary && (
                        <p className="text-[11px] text-gray-400 mt-0.5 truncate">{item.inputsSummary}</p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <Badge variant={statusBadgeVariant(statusLabel)}>
                        {typeof item.confidence === 'number' ? `${item.confidence}%` : statusLabel}
                      </Badge>
                      <span className="text-xs text-gray-400">{timeStr}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>

        {/* Disease Alerts */}
        <Card
          title="Active Outbreaks"
          action={
            <Link to="/admin/outbreaks" className="text-xs text-primary font-medium flex items-center gap-1 hover:gap-2 transition-all">
              Manage <ArrowRight size={12} />
            </Link>
          }
        >
          <div className="divide-y divide-gray-50">
            {outbreaks.map((o) => (
              <div key={o.id} className="px-6 py-4 space-y-1 hover:bg-gray-50/50 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{o.diseaseName}</p>
                  <Badge variant={outbreakVariant(o.severity)}>{o.severity}</Badge>
                </div>
                <p className="text-xs text-gray-500">{o.crop} · {o.district}</p>
                <p className="text-xs text-gray-400">{o.affectedHectares.toLocaleString()} ha affected</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* District quick links */}
      <Card title="Quick Navigation">
        <CardBody className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Farmers', desc: 'Manage accounts', to: '/admin/farmers', color: 'bg-primary/10 text-primary' },
            { label: 'Outbreaks', desc: 'Disease control', to: '/admin/outbreaks', color: 'bg-rose-50 text-rose-600' },
            { label: 'AI Models', desc: 'Model performance', to: '/admin/models', color: 'bg-violet-50 text-violet-600' },
            { label: 'Market', desc: 'Price management', to: '/admin/market', color: 'bg-amber-50 text-amber-600' },
            { label: 'IoT Sensors', desc: 'Field telemetry', to: '/admin/sensors', color: 'bg-sky-50 text-sky-600' },
            { label: 'Broadcasts', desc: 'SMS & push alerts', to: '/admin/broadcasts', color: 'bg-teal-50 text-teal-600' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex flex-col gap-1 p-4 rounded-xl border border-gray-100 hover:border-primary/30 hover:shadow-sm transition-all group"
            >
              <span className={`text-xs font-bold px-2 py-1 rounded-lg self-start ${item.color}`}>{item.label}</span>
              <span className="text-xs text-gray-500 mt-1 group-hover:text-gray-700 transition-colors">{item.desc}</span>
            </Link>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}
