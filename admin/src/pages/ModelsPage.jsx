import { useEffect, useState } from 'react'
import { Brain, Activity, Clock, Zap, RefreshCw, Database, ChevronRight } from 'lucide-react'
import Card, { CardBody } from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import { aiModels } from '@/data/adminMockData'
import { listenRecentAnalyses } from '@/lib/firestore'

function statusVariant(status) {
  if (status === 'Production') return 'success'
  if (status === 'Maintenance') return 'warning'
  return 'muted'
}

function AccuracyBar({ value }) {
  const pct = parseFloat(value)
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
      <div
        className="h-1.5 rounded-full bg-gradient-to-r from-primary to-emerald-400"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export default function ModelsPage() {
  const [countsByService, setCountsByService] = useState({})

  useEffect(() => {
    const unsub = listenRecentAnalyses(
      (list) => {
        const counts = {}
        for (const item of list) {
          if (item.serviceId) {
            counts[item.serviceId] = (counts[item.serviceId] || 0) + 1
          }
        }
        setCountsByService(counts)
      },
      () => {}
    )
    return () => unsub()
  }, [])

  const models = aiModels.map((m) => ({
    ...m,
    liveCount: countsByService[m.serviceId] || 0,
  }))

  const totalInferences = models.reduce((sum, m) => sum + m.liveCount, 0)

  return (
    <div className="space-y-5">
      {/* Summary top bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Brain, label: 'Total Models', value: models.length, iconBg: 'bg-violet-50', iconColor: 'text-violet-600' },
          { icon: Activity, label: 'In Production', value: models.filter(m => m.status === 'Production').length, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
          { icon: Database, label: 'Live Inferences', value: totalInferences.toLocaleString(), iconBg: 'bg-sky-50', iconColor: 'text-sky-600' },
          { icon: Zap, label: 'Avg Latency', value: `${Math.round(models.reduce((s, m) => s + parseInt(m.latency, 10), 0) / models.length)}ms`, iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.iconBg}`}>
              <s.icon size={20} className={s.iconColor} />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Model cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {models.map((model) => (
          <Card key={model.id} className="hover:shadow-md transition-shadow">
            <CardBody>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center shrink-0">
                    <Brain size={20} className="text-violet-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 leading-tight">{model.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{model.version}</p>
                    <p className="text-[11px] text-gray-400">{model.type}</p>
                  </div>
                </div>
                <Badge variant={statusVariant(model.status)}>{model.status}</Badge>
              </div>

              {/* Accuracy bar */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-500 font-medium">Confidence Target</span>
                  <span className="text-sm font-bold text-primary">{model.accuracy}</span>
                </div>
                <AccuracyBar value={model.accuracy} />
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { icon: Clock, label: 'Latency', value: model.latency },
                  { icon: Database, label: 'Inferences', value: model.liveCount },
                  { icon: Zap, label: 'Scope', value: model.supportedClasses.split(' ')[0] },
                ].map((stat) => (
                  <div key={stat.label} className="bg-gray-50 rounded-xl p-2.5 text-center">
                    <stat.icon size={12} className="text-gray-400 mx-auto mb-1" />
                    <p className="text-xs font-bold text-gray-800">{stat.value}</p>
                    <p className="text-xs text-gray-400">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <RefreshCw size={11} />
                  {model.lastTrained}
                </div>
                <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/10">
                  Active <ChevronRight size={12} />
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Supported crops coverage */}
      <Card title="Model Coverage by Service">
        <CardBody>
          <div className="space-y-4">
            {models.map((item) => (
              <div key={item.id} className="flex items-center gap-4">
                <div className="w-56 shrink-0">
                  <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                  <p className="text-xs text-gray-400">{item.version} · {item.supportedClasses}</p>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{item.liveCount} live predictions</span>
                    <span className="font-semibold text-primary">{item.accuracy}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-primary to-emerald-400"
                      style={{ width: item.accuracy }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
