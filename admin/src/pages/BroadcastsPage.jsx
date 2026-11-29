import { useState } from 'react'
import { Megaphone, Send, Plus, CheckCircle, Clock, Users, MessageSquare, Smartphone, Radio } from 'lucide-react'
import Card, { CardBody } from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { broadcastHistory } from '@/data/adminMockData'

const CHANNELS = [
  { id: 'sms', label: 'SMS', icon: MessageSquare, desc: 'Text message to registered phones' },
  { id: 'push', label: 'Push Notification', icon: Smartphone, desc: 'In-app push to mobile users' },
  { id: 'both', label: 'SMS + Push', icon: Radio, desc: 'Both channels for maximum reach' },
]

const TARGETS = [
  'All Farmers',
  'Premium & Enterprise Farmers',
  'By District: Bogura',
  'By District: Rangpur',
  'By District: Dinajpur',
  'By District: Rajshahi',
  'By District: Mymensingh',
  'By District: Jessore',
  'Farmers growing Rice',
  'Farmers growing Potato',
  'Farmers growing Wheat',
]

const EMPTY = { title: '', message: '', channel: 'both', target: 'All Farmers', priority: 'Normal' }

export default function BroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState(broadcastHistory)
  const [composing, setComposing] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [sent, setSent] = useState(false)

  function handleSend(e) {
    e.preventDefault()
    const newBc = {
      id: `BC-${Date.now()}`,
      title: form.title,
      recipients: form.target,
      channel: CHANNELS.find(c => c.id === form.channel)?.label || form.channel,
      sentDate: new Date().toLocaleString('en-BD'),
      sentBy: 'Admin (Current User)',
      status: 'Delivered (Pending…)',
    }
    setBroadcasts(prev => [newBc, ...prev])
    setSent(true)
    setTimeout(() => { setSent(false); setComposing(false); setForm(EMPTY) }, 2000)
  }

  function changeForm(key, val) {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  const charCount = form.message.length
  const smsUnits = Math.ceil(charCount / 160) || 0

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Megaphone, label: 'Total Broadcasts', value: broadcasts.length, iconBg: 'bg-teal-50', iconColor: 'text-teal-600' },
          { icon: CheckCircle, label: 'Delivered', value: broadcasts.filter(b => b.status.startsWith('Delivered')).length, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
          { icon: Users, label: 'Farmers Reached', value: '12,480+', iconBg: 'bg-sky-50', iconColor: 'text-sky-600' },
          { icon: Clock, label: 'Last Sent', value: broadcasts[0]?.sentDate?.split(' ')[0] || '—', iconBg: 'bg-violet-50', iconColor: 'text-violet-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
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

      {/* Quick templates */}
      <Card title="Quick Alert Templates">
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { title: '🌧 Heavy Rain Advisory', msg: 'Heavy rainfall expected in the next 48 hours. Delay fertilizer application and ensure proper field drainage to protect your crops.', severity: 'info' },
              { title: '🦟 Pest Alert', msg: 'Brown Plant Hopper infestation reported nearby. Inspect your rice fields immediately. Drain standing water and contact your local extension officer.', severity: 'danger' },
              { title: '🌡 Cold Wave Warning', msg: 'Cold wave expected over the next 3 nights (temp below 10°C). Cover seedlings and young plants. Avoid irrigation during cold hours.', severity: 'warning' },
            ].map((tmpl) => (
              <button
                key={tmpl.title}
                onClick={() => { setComposing(true); setForm(f => ({ ...f, title: tmpl.title, message: tmpl.msg })) }}
                className={`text-left p-4 rounded-xl border-2 hover:shadow-md transition-all group ${
                  tmpl.severity === 'danger' ? 'border-rose-200 hover:border-rose-400 bg-rose-50' :
                  tmpl.severity === 'warning' ? 'border-amber-200 hover:border-amber-400 bg-amber-50' :
                  'border-sky-200 hover:border-sky-400 bg-sky-50'
                }`}
              >
                <p className="text-sm font-bold text-gray-800 mb-1">{tmpl.title}</p>
                <p className="text-xs text-gray-600 line-clamp-2">{tmpl.msg}</p>
                <p className="text-xs font-semibold mt-2 text-primary group-hover:underline">Use Template →</p>
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Compose button */}
      <div className="flex justify-end">
        <Button onClick={() => setComposing(true)}>
          <Plus size={14} />
          Compose New Broadcast
        </Button>
      </div>

      {/* History list */}
      <Card title="Broadcast History">
        <div className="divide-y divide-gray-50">
          {broadcasts.map((b) => (
            <div key={b.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50/60 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center shrink-0 mt-0.5">
                <Megaphone size={16} className="text-teal-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900">{b.title}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                  <span className="flex items-center gap-1 text-xs text-gray-500"><Users size={10} /> {b.recipients}</span>
                  <span className="flex items-center gap-1 text-xs text-gray-500"><Radio size={10} /> {b.channel}</span>
                  <span className="flex items-center gap-1 text-xs text-gray-500"><Clock size={10} /> {b.sentDate}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">By {b.sentBy}</p>
              </div>
              <Badge variant={b.status.startsWith('Delivered') ? 'success' : 'warning'}>
                {b.status.startsWith('Delivered') ? 'Delivered' : b.status}
              </Badge>
            </div>
          ))}
          {broadcasts.length === 0 && (
            <div className="px-6 py-12 text-center text-gray-400 text-sm">No broadcasts yet.</div>
          )}
        </div>
      </Card>

      {/* Compose modal */}
      <Modal open={composing} onClose={() => { if (!sent) { setComposing(false); setForm(EMPTY) } }} title="Compose Broadcast" className="max-w-2xl">
        {sent ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Broadcast Sent!</h3>
            <p className="text-sm text-gray-500">Your message has been queued for delivery to all selected recipients.</p>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-5">
            {/* Channel select */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Delivery Channel *</label>
              <div className="grid grid-cols-3 gap-2">
                {CHANNELS.map(ch => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => changeForm('channel', ch.id)}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all ${
                      form.channel === ch.id
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <ch.icon size={16} />
                    <span className="text-xs font-semibold">{ch.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Target */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Target Audience *</label>
              <select
                value={form.target}
                onChange={e => changeForm('target', e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
              >
                {TARGETS.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Priority</label>
              <div className="flex gap-2">
                {['Normal', 'High', 'Urgent'].map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => changeForm('priority', p)}
                    className={`px-4 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                      form.priority === p
                        ? p === 'Urgent' ? 'bg-rose-500 text-white border-rose-500'
                          : p === 'High' ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-primary text-white border-primary'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Broadcast Title *</label>
              <input
                required
                value={form.title}
                onChange={e => changeForm('title', e.target.value)}
                placeholder="e.g. Urgent: Late Blight Warning in Bogura"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary"
              />
            </div>

            {/* Message */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-600">Message Body *</label>
                <span className={`text-xs ${charCount > 320 ? 'text-rose-500' : 'text-gray-400'}`}>
                  {charCount} chars · {smsUnits} SMS unit{smsUnits !== 1 ? 's' : ''}
                </span>
              </div>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={e => changeForm('message', e.target.value)}
                placeholder="Write your advisory message here. Keep it clear and actionable for farmers…"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <Button type="submit" className="flex-1">
                <Send size={14} />
                Send Broadcast
              </Button>
              <Button type="button" variant="outline" onClick={() => { setComposing(false); setForm(EMPTY) }}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
