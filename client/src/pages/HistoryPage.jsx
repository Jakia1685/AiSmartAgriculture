import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Calendar, ArrowRight, Trash2, History as HistoryIcon,
} from 'lucide-react'
import AppShell from '@/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { serviceSegments } from '@/data/serviceSegments'
import { useAuthState } from '@/lib/auth'
import { listenFarmerAnalyses, clearFarmerSectionAnalyses } from '@/lib/firestore'

const sectionFilters = [
  { id: 'all', label: 'All Sections' },
  ...serviceSegments.map((s) => ({ id: s.id, label: s.shortTitle })),
]

function formatDate(val) {
  try {
    const d = val?.toDate ? val.toDate() : new Date(val)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function readLocalHistory() {
  try {
    const raw = localStorage.getItem('agrisense_prediction_history')
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function HistoryPage() {
  const { user } = useAuthState()
  const [query, setQuery] = useState('')
  const [activeSection, setActiveSection] = useState('all')
  const [allItems, setAllItems] = useState(() => readLocalHistory())

  useEffect(() => {
    if (user?.uid) {
      const unsub = listenFarmerAnalyses(
        user.uid,
        (items) => setAllItems(items),
        () => setAllItems(readLocalHistory())
      )
      return () => unsub()
    }
    setAllItems(readLocalHistory())
  }, [user?.uid])

  const sectionsToRender = useMemo(() => {
    const q = query.trim().toLowerCase()
    const visibleSegments =
      activeSection === 'all'
        ? serviceSegments
        : serviceSegments.filter((s) => s.id === activeSection)

    return visibleSegments.map((seg) => {
      const items = allItems.filter((item) => {
        if (item.serviceId !== seg.id) return false
        if (!q) return true
        return (
          (item.headline || '').toLowerCase().includes(q) ||
          (item.summary || '').toLowerCase().includes(q) ||
          (item.inputsSummary || '').toLowerCase().includes(q)
        )
      })
      return { segment: seg, items }
    })
  }, [allItems, query, activeSection])

  async function handleClearSection(serviceId) {
    if (user?.uid) {
      try {
        await clearFarmerSectionAnalyses(user.uid, serviceId)
      } catch {
        // Ignore
      }
    }
    const remaining = readLocalHistory().filter((item) => item.serviceId !== serviceId)
    try {
      localStorage.setItem('agrisense_prediction_history', JSON.stringify(remaining))
    } catch {
      // Ignore
    }
    setAllItems((prev) => prev.filter((item) => item.serviceId !== serviceId))
  }

  return (
    <AppShell>
      <>
        <main className="py-4 md:py-6 px-8 max-w-7xl mx-auto min-h-screen">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
            <div>
              <h1 className="text-3xl md:text-5xl font-bold text-on-surface tracking-tight mb-2">
                Analysis History
              </h1>
              <p className="text-lg text-on-surface-variant max-w-2xl">
                View your saved results separated by Disease Detection, Crop Recommendation, and Yield Prediction.
              </p>
            </div>
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
              />
              <Input
                className="pl-10 w-full md:w-72 bg-neutral-50"
                placeholder="Search history..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            {sectionFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveSection(f.id)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all duration-200 ${
                  activeSection === f.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-surface-container-high text-on-surface-variant hover:bg-outline-variant'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-12">
            {sectionsToRender.map(({ segment, items }) => {
              const Icon = segment.icon
              return (
                <section key={segment.id} className="space-y-4">
                  <div className="flex items-center justify-between gap-4 flex-wrap border-b border-outline-variant pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                        <Icon size={20} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-on-surface">{segment.shortTitle}</h2>
                        <p className="text-xs text-on-surface-variant">
                          {items.length} {items.length === 1 ? 'record' : 'records'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {items.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleClearSection(segment.id)}
                        >
                          <Trash2 size={14} /> Clear {segment.shortTitle}
                        </Button>
                      )}
                      <Button size="sm" asChild>
                        <Link to={`/app/${segment.id}`}>
                          New {segment.shortTitle} <ArrowRight size={14} />
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest p-8 text-center">
                      <HistoryIcon size={28} className="mx-auto text-on-surface-variant opacity-50 mb-2" />
                      <p className="text-sm text-on-surface-variant">
                        No {segment.shortTitle.toLowerCase()} history recorded yet.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="glass-panel bg-surface border border-outline-variant rounded-2xl overflow-hidden flex flex-col shadow-[0px_4px_20px_rgba(0,0,0,0.04)]"
                        >
                          {item.imageDataUrl && (
                            <img
                              src={item.imageDataUrl}
                              alt={item.headline}
                              className="w-full h-40 object-cover border-b border-outline-variant"
                            />
                          )}
                          <div className="p-5 flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-lg font-semibold text-on-surface leading-snug">
                                {item.headline}
                              </h3>
                              {typeof item.confidence === 'number' && (
                                <Badge variant="soft">{item.confidence}%</Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                              <Calendar size={14} />
                              <span>{formatDate(item.createdAt)}</span>
                            </div>

                            {item.inputsSummary && (
                              <p className="text-xs font-medium text-primary bg-primary/8 px-2.5 py-1.5 rounded-lg">
                                {item.inputsSummary}
                              </p>
                            )}

                            {item.summary && (
                              <p className="text-sm text-on-surface-variant leading-relaxed">
                                {item.summary}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        </main>
      </>
    </AppShell>
  )
}
