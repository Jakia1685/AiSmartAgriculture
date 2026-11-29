import { useEffect, useState } from 'react'
import { Search, UserPlus, Eye, Ban, CheckCircle, Download } from 'lucide-react'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Table from '@/components/Table'
import Modal from '@/components/Modal'
import { listenFarmers, updateFarmerStatus } from '@/lib/firestore'

function planVariant(plan) {
  if (plan === 'Enterprise') return 'enterprise'
  if (plan === 'Premium') return 'premium'
  return 'standard'
}

function statusVariant(status) {
  if (status === 'Active') return 'success'
  if (status === 'Suspended') return 'danger'
  return 'warning'
}

function formatLastActive(val) {
  if (!val) return '—'
  if (typeof val?.toDate === 'function') {
    return val.toDate().toLocaleString()
  }
  return String(val)
}

export default function FarmersPage() {
  const [farmers, setFarmers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const unsubscribe = listenFarmers(
      (list) => {
        setFarmers(list)
        setLoading(false)
        setError('')
      },
      (err) => {
        setError(err?.message || 'Failed to load farmers from Firestore.')
        setLoading(false)
      }
    )
    return () => unsubscribe()
  }, [])

  const filtered = farmers.filter((f) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      (f.name || '').toLowerCase().includes(q) ||
      (f.email || '').toLowerCase().includes(q) ||
      (f.district || '').toLowerCase().includes(q) ||
      (f.id || '').toLowerCase().includes(q)
    const matchPlan = planFilter === 'All' || (f.plan || 'Standard') === planFilter
    const matchStatus = statusFilter === 'All' || (f.status || 'Active') === statusFilter
    return matchSearch && matchPlan && matchStatus
  })

  async function toggleStatus(id, currentStatus) {
    const nextStatus = currentStatus === 'Active' ? 'Suspended' : 'Active'
    setFarmers((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: nextStatus } : f))
    )
    try {
      await updateFarmerStatus(id, nextStatus)
    } catch (err) {
      setError(err?.message || 'Could not update farmer status.')
    }
  }

  const columns = [
    {
      key: 'id',
      label: 'ID',
      render: (val) => (
        <span className="text-xs font-mono text-gray-400" title={val}>
          {val?.length > 10 ? `${val.slice(0, 8)}…` : val}
        </span>
      ),
      width: '96px',
    },
    {
      key: 'name',
      label: 'Farmer',
      render: (val, row) => {
        const displayName = val || row.email || 'Farmer'
        return (
          <div className="flex items-center gap-3">
            {row.photoURL ? (
              <img
                src={row.photoURL}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-gray-800">{displayName}</p>
              <p className="text-xs text-gray-400">{row.email || row.phone || '—'}</p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'district',
      label: 'Location',
      render: (val, row) => (
        <div>
          <p className="text-sm text-gray-700">{val || 'Not set'}</p>
          <p className="text-xs text-gray-400">{row.subDistrict || '—'}</p>
        </div>
      ),
    },
    {
      key: 'crops',
      label: 'Crops',
      render: (val) => {
        const list = Array.isArray(val) ? val : []
        if (!list.length) return <span className="text-xs text-gray-400">—</span>
        return (
          <div className="flex flex-wrap gap-1">
            {list.slice(0, 2).map((c) => (
              <span key={c} className="text-xs bg-primary/8 text-primary px-1.5 py-0.5 rounded-md">
                {c}
              </span>
            ))}
            {list.length > 2 && <span className="text-xs text-gray-400">+{list.length - 2}</span>}
          </div>
        )
      },
    },
    {
      key: 'plan',
      label: 'Plan',
      render: (val) => <Badge variant={planVariant(val || 'Standard')}>{val || 'Standard'}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <Badge variant={statusVariant(val || 'Active')}>{val || 'Active'}</Badge>,
    },
    {
      key: 'scansCount',
      label: 'Scans',
      render: (val) => <span className="text-sm font-semibold text-gray-700">{val ?? 0}</span>,
    },
    {
      key: 'lastActive',
      label: 'Last Active',
      render: (val) => <span className="text-xs text-gray-400">{formatLastActive(val)}</span>,
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => {
        const currentStatus = row.status || 'Active'
        return (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSelected(row)}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-sky-50 hover:text-sky-600 text-gray-400 transition-colors"
              title="View details"
            >
              <Eye size={14} />
            </button>
            <button
              onClick={() => toggleStatus(row.id, currentStatus)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                currentStatus === 'Active'
                  ? 'hover:bg-rose-50 hover:text-rose-500 text-gray-400'
                  : 'hover:bg-emerald-50 hover:text-emerald-600 text-gray-400'
              }`}
              title={currentStatus === 'Active' ? 'Suspend' : 'Activate'}
            >
              {currentStatus === 'Active' ? <Ban size={14} /> : <CheckCircle size={14} />}
            </button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-5">
      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 w-64">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or district…"
              className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none w-full"
            />
          </div>
          {/* Plan filter */}
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none cursor-pointer"
          >
            <option>All</option>
            <option>Standard</option>
            <option>Premium</option>
            <option>Enterprise</option>
          </select>
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none cursor-pointer"
          >
            <option>All</option>
            <option>Active</option>
            <option>Pending Verification</option>
            <option>Suspended</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download size={14} />
            Export CSV
          </Button>
          <Button size="sm">
            <UserPlus size={14} />
            Add Farmer
          </Button>
        </div>
      </div>

      {/* Stats pills */}
      <div className="flex gap-3 flex-wrap">
        {[
          { label: 'Total', val: farmers.length, color: 'bg-gray-100 text-gray-700' },
          { label: 'Active', val: farmers.filter((f) => (f.status || 'Active') === 'Active').length, color: 'bg-emerald-100 text-emerald-700' },
          { label: 'Pending', val: farmers.filter((f) => f.status === 'Pending Verification').length, color: 'bg-amber-100 text-amber-700' },
          { label: 'Suspended', val: farmers.filter((f) => f.status === 'Suspended').length, color: 'bg-rose-100 text-rose-700' },
        ].map((s) => (
          <div key={s.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold ${s.color}`}>
            {s.label}: {s.val}
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Table */}
      <Card title={`Farmers (${filtered.length})`}>
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">
            Loading registered farmers from Firestore…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No farmers found yet. Farmers will appear here automatically once they sign in to the client panel.
          </div>
        ) : (
          <Table columns={columns} data={filtered} />
        )}
      </Card>

      {/* Farmer Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Farmer Profile" className="max-w-2xl">
        {selected && (
          <div className="space-y-5">
            {/* Identity */}
            <div className="flex items-center gap-4">
              {selected.photoURL ? (
                <img
                  src={selected.photoURL}
                  alt={selected.name || 'Farmer'}
                  className="w-14 h-14 rounded-2xl object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary text-xl font-bold flex items-center justify-center">
                  {(selected.name || selected.email || 'F').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selected.name || 'Farmer'}</h3>
                <p className="text-sm text-gray-500">{selected.email || selected.phone || '—'}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant={planVariant(selected.plan || 'Standard')}>{selected.plan || 'Standard'}</Badge>
                  <Badge variant={statusVariant(selected.status || 'Active')}>{selected.status || 'Active'}</Badge>
                </div>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-gray-400">ID</p>
                <p className="font-mono text-xs text-gray-700">{selected.id}</p>
              </div>
            </div>

            {/* Grid details */}
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Email', selected.email || '—'],
                ['Phone', selected.phone || 'Not set'],
                ['Farm Name', selected.farmName || 'Not set'],
                ['Location', selected.district ? `${selected.district}${selected.subDistrict ? `, ${selected.subDistrict}` : ''}` : 'Not set'],
                ['Farm Area', selected.acres ? `${selected.acres} acres` : 'Not set'],
                ['Crops', Array.isArray(selected.crops) && selected.crops.length ? selected.crops.join(', ') : 'None yet'],
                ['Joined Date', selected.joinedDate || '—'],
                ['Last Active', formatLastActive(selected.lastActive)],
                ['Total Scans', selected.scansCount ?? 0],
                ['Plan', selected.plan || 'Standard'],
              ].map(([label, val]) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400 font-medium">{label}</p>
                  <p className="text-sm text-gray-800 font-semibold mt-0.5">{val}</p>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <Button
                variant={(selected.status || 'Active') === 'Active' ? 'danger' : 'success'}
                onClick={() => {
                  toggleStatus(selected.id, selected.status || 'Active')
                  setSelected(null)
                }}
              >
                {(selected.status || 'Active') === 'Active' ? (
                  <>
                    <Ban size={14} /> Suspend Account
                  </>
                ) : (
                  <>
                    <CheckCircle size={14} /> Activate Account
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
