import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, Eye, MapPin, Calendar, Leaf, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { diseaseOutbreaks } from '@/data/adminMockData'
import { listenOutbreaks, createOutbreak, updateOutbreak } from '@/lib/firestore'

function severityVariant(sev) {
  if (sev === 'Critical') return 'critical'
  if (sev === 'High') return 'danger'
  if (sev === 'Medium') return 'warning'
  return 'info'
}

function statusVariant(status) {
  if (status === 'Alert Issued') return 'danger'
  if (status === 'Active Quarantine') return 'critical'
  if (status === 'Monitoring') return 'warning'
  return 'success'
}

const EMPTY = {
  diseaseName: '',
  crop: '',
  severity: 'Medium',
  district: '',
  hotspotArea: '',
  affectedHectares: '',
  treatment: '',
  status: 'Monitoring',
}

export default function OutbreaksPage() {
  const [liveOutbreaks, setLiveOutbreaks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    const unsub = listenOutbreaks(
      (list) => {
        setLiveOutbreaks(list)
        setLoading(false)
        setError('')
      },
      (err) => {
        setError(err?.message || 'Could not load outbreaks from Firestore.')
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  // Merge live Firestore outbreaks with baseline regional data if Firestore has none yet
  const outbreaks = liveOutbreaks.length > 0 ? liveOutbreaks : diseaseOutbreaks
  const usingLive = liveOutbreaks.length > 0

  const filtered = outbreaks.filter((o) => {
    if (filter === 'All') return true
    if (filter === 'Controlled') return o.status === 'Controlled'
    return o.severity === filter
  })

  async function handleAdd(e) {
    e.preventDefault()
    try {
      await createOutbreak({
        ...form,
        affectedHectares: parseInt(form.affectedHectares, 10) || 0,
      })
      setAdding(false)
      setForm(EMPTY)
      setNotice('New disease outbreak reported to Firestore.')
    } catch (err) {
      setError(err?.message || 'Could not save outbreak to Firestore.')
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault()
    if (!editing) return
    try {
      const payload = {
        diseaseName: editing.diseaseName,
        crop: editing.crop,
        severity: editing.severity,
        district: editing.district,
        hotspotArea: editing.hotspotArea || '',
        affectedHectares: parseInt(editing.affectedHectares, 10) || 0,
        status: editing.status,
        treatment: editing.treatment,
      }
      if (usingLive) {
        await updateOutbreak(editing.id, payload)
      } else {
        await createOutbreak(payload)
      }
      setEditing(null)
      setNotice('Outbreak updated.')
    } catch (err) {
      setError(err?.message || 'Could not update outbreak.')
    }
  }

  async function handleSendAlert(o) {
    try {
      if (usingLive) {
        await updateOutbreak(o.id, { status: 'Alert Issued' })
      } else {
        await createOutbreak({ ...o, status: 'Alert Issued' })
      }
      setNotice(`District alert issued for ${o.diseaseName} (${o.district}).`)
    } catch (err) {
      setError(err?.message || 'Could not issue district alert.')
    }
  }

  function changeForm(key, val) {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  const criticalCount = outbreaks.filter(o => o.severity === 'Critical' || o.severity === 'High').length

  return (
    <div className="space-y-5">
      {/* Alert banner */}
      {criticalCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl px-5 py-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-rose-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-rose-800">
              {criticalCount} High-Priority Outbreak{criticalCount > 1 ? 's' : ''} Require Immediate Action
            </p>
            <p className="text-xs text-rose-600 mt-0.5">
              Coordinate with district agricultural officers and issue farmer alerts immediately.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setFilter('Critical')}>
            View Critical
          </Button>
        </div>
      )}

      {/* Top bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          {[
            { label: 'All', val: outbreaks.length, color: 'bg-gray-100 text-gray-700' },
            { label: 'Critical', val: outbreaks.filter(o => o.severity === 'Critical').length, color: 'bg-red-100 text-red-700' },
            { label: 'High', val: outbreaks.filter(o => o.severity === 'High').length, color: 'bg-rose-100 text-rose-700' },
            { label: 'Medium', val: outbreaks.filter(o => o.severity === 'Medium').length, color: 'bg-amber-100 text-amber-700' },
            { label: 'Controlled', val: outbreaks.filter(o => o.status === 'Controlled').length, color: 'bg-emerald-100 text-emerald-700' },
          ].map(s => (
            <button
              key={s.label}
              type="button"
              onClick={() => setFilter(s.label)}
              className={`px-3 py-1.5 rounded-xl text-sm font-semibold transition-all ${s.color} ${
                filter === s.label ? 'ring-2 ring-primary/40' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {s.label}: {s.val}
            </button>
          ))}
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus size={14} />
          Report Outbreak
        </Button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Outbreak cards */}
      <div className="space-y-3">
        {loading ? (
          <Card className="p-8 text-center text-sm text-gray-400">
            Loading disease outbreaks from Firestore…
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-8 text-center text-sm text-gray-400">
            No outbreaks match this filter.
          </Card>
        ) : (
          filtered.map((o) => (
            <Card key={o.id} className="overflow-hidden">
              <div
                className="flex items-start gap-4 px-6 py-5 cursor-pointer hover:bg-gray-50/50 transition-colors"
                onClick={() => setExpanded(expanded === o.id ? null : o.id)}
              >
                <div className={`w-1 self-stretch rounded-full shrink-0 ${
                  o.severity === 'Critical' ? 'bg-red-600' :
                  o.severity === 'High' ? 'bg-rose-500' :
                  o.severity === 'Medium' ? 'bg-amber-400' : 'bg-emerald-400'
                }`} />

                {o.imageDataUrl && (
                  <img
                    src={o.imageDataUrl}
                    alt={o.diseaseName}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-gray-200"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{o.diseaseName}</h3>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <Leaf size={11} /> {o.crop}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={11} /> {o.district}{o.hotspotArea ? ` — ${o.hotspotArea}` : ''}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar size={11} /> Reported: {o.dateReported}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={severityVariant(o.severity)}>{o.severity}</Badge>
                      <Badge variant={statusVariant(o.status)}>{o.status}</Badge>
                      {expanded === o.id ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                    </div>
                  </div>

                  <div className="flex gap-6 mt-3">
                    <div>
                      <p className="text-xs text-gray-400">Affected Area</p>
                      <p className="text-sm font-bold text-gray-800">{(o.affectedHectares || 0).toLocaleString()} ha</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Farmer Reports</p>
                      <p className="text-sm font-bold text-gray-800">{o.reportedCount ?? 0}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Outbreak ID</p>
                      <p className="text-sm font-mono text-gray-500">{o.id}</p>
                    </div>
                  </div>
                </div>
              </div>

              {expanded === o.id && (
                <div className="px-6 pb-5 pt-0 border-t border-gray-100 bg-gray-50/40">
                  <div className="pt-4 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Recommended Treatment</p>
                      <p className="text-sm text-gray-700 leading-relaxed bg-white border border-gray-100 rounded-xl p-3">
                        {o.treatment}
                      </p>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                      <Button size="sm" variant="danger" onClick={() => handleSendAlert(o)}>
                        Send District Alert
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing({ ...o })}>
                        Edit Outbreak
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setSelected(o)}>
                        <Eye size={14} /> Full Details
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))
        )}
      </div>

      {/* Full Details Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Outbreak Details" className="max-w-xl">
        {selected && (
          <div className="space-y-4">
            {selected.imageDataUrl && (
              <img
                src={selected.imageDataUrl}
                alt={selected.diseaseName}
                className="w-full h-48 object-cover rounded-xl border border-gray-200"
              />
            )}
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selected.diseaseName}</h3>
                <p className="text-sm text-gray-500">{selected.crop} · {selected.district}</p>
              </div>
              <div className="flex gap-2">
                <Badge variant={severityVariant(selected.severity)}>{selected.severity}</Badge>
                <Badge variant={statusVariant(selected.status)}>{selected.status}</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">Hotspot Area</p>
                <p className="font-semibold text-gray-800">{selected.hotspotArea || '—'}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">Affected Area</p>
                <p className="font-semibold text-gray-800">{(selected.affectedHectares || 0).toLocaleString()} ha</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">Farmer Reports</p>
                <p className="font-semibold text-gray-800">{selected.reportedCount ?? 0}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">Date Reported</p>
                <p className="font-semibold text-gray-800">{selected.dateReported}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Recommended Treatment</p>
              <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{selected.treatment}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Outbreak Modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit Disease Outbreak" className="max-w-xl">
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Disease Name</label>
                <input
                  required
                  value={editing.diseaseName}
                  onChange={e => setEditing(p => ({ ...p, diseaseName: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Severity</label>
                <select
                  value={editing.severity}
                  onChange={e => setEditing(p => ({ ...p, severity: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={e => setEditing(p => ({ ...p, status: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
                >
                  <option>Monitoring</option>
                  <option>Alert Issued</option>
                  <option>Active Quarantine</option>
                  <option>Controlled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">District</label>
                <input
                  required
                  value={editing.district}
                  onChange={e => setEditing(p => ({ ...p, district: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Affected Hectares</label>
                <input
                  type="number"
                  value={editing.affectedHectares}
                  onChange={e => setEditing(p => ({ ...p, affectedHectares: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Treatment</label>
                <textarea
                  required
                  rows={3}
                  value={editing.treatment}
                  onChange={e => setEditing(p => ({ ...p, treatment: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit">Save Changes</Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Outbreak Modal */}
      <Modal open={adding} onClose={() => setAdding(false)} title="Report New Disease Outbreak" className="max-w-2xl">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Disease Name *</label>
              <input
                required
                value={form.diseaseName}
                onChange={e => changeForm('diseaseName', e.target.value)}
                placeholder="e.g. Late Blight (Phytophthora infestans)"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Affected Crop *</label>
              <input
                required
                value={form.crop}
                onChange={e => changeForm('crop', e.target.value)}
                placeholder="e.g. Potato"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Severity</label>
              <select
                value={form.severity}
                onChange={e => changeForm('severity', e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">District *</label>
              <input
                required
                value={form.district}
                onChange={e => changeForm('district', e.target.value)}
                placeholder="e.g. Bogura"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Hotspot Area</label>
              <input
                value={form.hotspotArea}
                onChange={e => changeForm('hotspotArea', e.target.value)}
                placeholder="e.g. Shibganj & Gabtali"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Affected Hectares</label>
              <input
                type="number"
                value={form.affectedHectares}
                onChange={e => changeForm('affectedHectares', e.target.value)}
                placeholder="e.g. 340"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Initial Status</label>
              <select
                value={form.status}
                onChange={e => changeForm('status', e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors"
              >
                <option>Monitoring</option>
                <option>Alert Issued</option>
                <option>Active Quarantine</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Treatment Recommendation *</label>
              <textarea
                required
                rows={3}
                value={form.treatment}
                onChange={e => changeForm('treatment', e.target.value)}
                placeholder="Describe the recommended agronomic treatment and intervention plan…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary transition-colors resize-none"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" variant="danger">
              <AlertTriangle size={14} />
              Report Outbreak
            </Button>
            <Button type="button" variant="outline" onClick={() => { setAdding(false); setForm(EMPTY) }}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
