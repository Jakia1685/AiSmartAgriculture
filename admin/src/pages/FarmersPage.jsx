import { useState } from 'react'
import { Search, Filter, UserPlus, Eye, Ban, CheckCircle, MoreVertical, Download } from 'lucide-react'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Table from '@/components/Table'
import Modal from '@/components/Modal'
import { farmersList } from '@/data/adminMockData'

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

export default function FarmersPage() {
  const [farmers, setFarmers] = useState(farmersList)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selected, setSelected] = useState(null)

  const filtered = farmers.filter((f) => {
    const q = search.toLowerCase()
    const matchSearch = !q || f.name.toLowerCase().includes(q) || f.district.toLowerCase().includes(q) || f.id.toLowerCase().includes(q)
    const matchPlan = planFilter === 'All' || f.plan === planFilter
    const matchStatus = statusFilter === 'All' || f.status === statusFilter
    return matchSearch && matchPlan && matchStatus
  })

  function toggleStatus(id) {
    setFarmers(prev =>
      prev.map(f =>
        f.id === id
          ? { ...f, status: f.status === 'Active' ? 'Suspended' : 'Active' }
          : f
      )
    )
  }

  const columns = [
    {
      key: 'id',
      label: 'ID',
      render: (val) => <span className="text-xs font-mono text-gray-400">{val}</span>,
      width: '90px',
    },
    {
      key: 'name',
      label: 'Farmer',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
            {val.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800">{val}</p>
            <p className="text-xs text-gray-400">{row.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'district',
      label: 'Location',
      render: (val, row) => (
        <div>
          <p className="text-sm text-gray-700">{val}</p>
          <p className="text-xs text-gray-400">{row.subDistrict}</p>
        </div>
      ),
    },
    {
      key: 'crops',
      label: 'Crops',
      render: (val) => (
        <div className="flex flex-wrap gap-1">
          {val.slice(0, 2).map((c) => (
            <span key={c} className="text-xs bg-primary/8 text-primary px-1.5 py-0.5 rounded-md">{c}</span>
          ))}
          {val.length > 2 && <span className="text-xs text-gray-400">+{val.length - 2}</span>}
        </div>
      ),
    },
    {
      key: 'plan',
      label: 'Plan',
      render: (val) => <Badge variant={planVariant(val)}>{val}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <Badge variant={statusVariant(val)}>{val}</Badge>,
    },
    {
      key: 'scansCount',
      label: 'Scans',
      render: (val) => <span className="text-sm font-semibold text-gray-700">{val}</span>,
    },
    {
      key: 'lastActive',
      label: 'Last Active',
      render: (val) => <span className="text-xs text-gray-400">{val}</span>,
    },
    {
      key: 'id',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSelected(row)}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-sky-50 hover:text-sky-600 text-gray-400 transition-colors"
            title="View details"
          >
            <Eye size={14} />
          </button>
          <button
            onClick={() => toggleStatus(row.id)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
              row.status === 'Active'
                ? 'hover:bg-rose-50 hover:text-rose-500 text-gray-400'
                : 'hover:bg-emerald-50 hover:text-emerald-600 text-gray-400'
            }`}
            title={row.status === 'Active' ? 'Suspend' : 'Activate'}
          >
            {row.status === 'Active' ? <Ban size={14} /> : <CheckCircle size={14} />}
          </button>
        </div>
      ),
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
              placeholder="Search by name, ID or district…"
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
          { label: 'Active', val: farmers.filter(f => f.status === 'Active').length, color: 'bg-emerald-100 text-emerald-700' },
          { label: 'Pending', val: farmers.filter(f => f.status === 'Pending Verification').length, color: 'bg-amber-100 text-amber-700' },
          { label: 'Suspended', val: farmers.filter(f => f.status === 'Suspended').length, color: 'bg-rose-100 text-rose-700' },
        ].map((s) => (
          <div key={s.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold ${s.color}`}>
            {s.label}: {s.val}
          </div>
        ))}
      </div>

      {/* Table */}
      <Card title={`Farmers (${filtered.length})`}>
        <Table columns={columns} data={filtered} />
      </Card>

      {/* Farmer Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Farmer Profile" className="max-w-2xl">
        {selected && (
          <div className="space-y-5">
            {/* Identity */}
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary text-xl font-bold flex items-center justify-center">
                {selected.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selected.name}</h3>
                <p className="text-sm text-gray-500">{selected.phone}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant={planVariant(selected.plan)}>{selected.plan}</Badge>
                  <Badge variant={statusVariant(selected.status)}>{selected.status}</Badge>
                </div>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-gray-400">ID</p>
                <p className="font-mono text-sm text-gray-700">{selected.id}</p>
              </div>
            </div>

            {/* Grid details */}
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Farm Name', selected.farmName],
                ['Location', `${selected.district}, ${selected.subDistrict}`],
                ['Farm Area', `${selected.acres} acres`],
                ['Crops', selected.crops.join(', ')],
                ['Joined Date', selected.joinedDate],
                ['Last Active', selected.lastActive],
                ['Total Scans', selected.scansCount],
                ['Plan', selected.plan],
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
                variant={selected.status === 'Active' ? 'danger' : 'success'}
                onClick={() => { toggleStatus(selected.id); setSelected(null) }}
              >
                {selected.status === 'Active' ? <><Ban size={14} /> Suspend Account</> : <><CheckCircle size={14} /> Activate Account</>}
              </Button>
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
