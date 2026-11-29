import { useState } from 'react'
import { TrendingUp, TrendingDown, Minus, Edit2, Check, X, Plus, RefreshCw } from 'lucide-react'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { marketCommodities } from '@/data/adminMockData'

function TrendIcon({ dir }) {
  if (dir === 'up') return <TrendingUp size={13} className="text-emerald-600" />
  if (dir === 'down') return <TrendingDown size={13} className="text-rose-500" />
  return <Minus size={13} className="text-gray-400" />
}

function trendClass(dir) {
  if (dir === 'up') return 'text-emerald-700 bg-emerald-50'
  if (dir === 'down') return 'text-rose-600 bg-rose-50'
  return 'text-gray-500 bg-gray-50'
}

function supplyVariant(status) {
  if (status === 'High Supply') return 'success'
  if (status === 'Low Supply') return 'danger'
  return 'warning'
}

const EMPTY_COMMODITY = { crop: '', category: '', mandiPrice: '', unit: 'mound (40kg)', retailPrice: '', trend: '0.0%', trendDirection: 'stable', supplyStatus: 'Stable' }

export default function MarketPage() {
  const [commodities, setCommodities] = useState(marketCommodities)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [adding, setAdding] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_COMMODITY)
  const [categoryFilter, setCategoryFilter] = useState('All')

  const categories = ['All', ...new Set(commodities.map(c => c.category))]
  const filtered = categoryFilter === 'All' ? commodities : commodities.filter(c => c.category === categoryFilter)

  function startEdit(item) {
    setEditing(item.id)
    setEditForm({ mandiPrice: item.mandiPrice, retailPrice: item.retailPrice })
  }

  function saveEdit(id) {
    setCommodities(prev => prev.map(c => c.id === id ? { ...c, ...editForm, updatedDate: 'Just now' } : c))
    setEditing(null)
  }

  function handleAdd(e) {
    e.preventDefault()
    setCommodities(prev => [{ ...addForm, id: `MKT-${Date.now()}`, updatedDate: 'Just now' }, ...prev])
    setAdding(false)
    setAddForm(EMPTY_COMMODITY)
  }

  return (
    <div className="space-y-5">
      {/* Topbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-primary text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <RefreshCw size={14} />
            Sync Market Data
          </Button>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus size={14} />
            Add Commodity
          </Button>
        </div>
      </div>

      {/* Price cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900">{item.crop}</h3>
                <p className="text-xs text-gray-400 mt-0.5">{item.category} · {item.unit}</p>
              </div>
              <Badge variant={supplyVariant(item.supplyStatus)}>{item.supplyStatus}</Badge>
            </div>

            {/* Prices */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-0.5">Mandi Price</p>
                {editing === item.id ? (
                  <input
                    value={editForm.mandiPrice}
                    onChange={e => setEditForm(f => ({ ...f, mandiPrice: e.target.value }))}
                    className="w-full text-sm font-bold text-gray-900 bg-white border border-primary/40 rounded-lg px-2 py-1 outline-none"
                  />
                ) : (
                  <p className="text-sm font-bold text-gray-900">{item.mandiPrice}</p>
                )}
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-0.5">Retail Price</p>
                {editing === item.id ? (
                  <input
                    value={editForm.retailPrice}
                    onChange={e => setEditForm(f => ({ ...f, retailPrice: e.target.value }))}
                    className="w-full text-sm font-bold text-gray-900 bg-white border border-primary/40 rounded-lg px-2 py-1 outline-none"
                  />
                ) : (
                  <p className="text-sm font-bold text-gray-900">{item.retailPrice}</p>
                )}
              </div>
            </div>

            {/* Trend & footer */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TrendIcon dir={item.trendDirection} />
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${trendClass(item.trendDirection)}`}>
                  {item.trend} 7-day
                </span>
              </div>
              {editing === item.id ? (
                <div className="flex gap-1">
                  <button
                    onClick={() => saveEdit(item.id)}
                    className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition-colors"
                  >
                    <Check size={13} />
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="w-7 h-7 rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center hover:bg-gray-200 transition-colors"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => startEdit(item)}
                  className="w-7 h-7 rounded-lg text-gray-400 flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  <Edit2 size={13} />
                </button>
              )}
            </div>

            <p className="text-xs text-gray-400 mt-2">Updated: {item.updatedDate}</p>
          </div>
        ))}
      </div>

      {/* Add Commodity Modal */}
      <Modal open={adding} onClose={() => { setAdding(false); setAddForm(EMPTY_COMMODITY) }} title="Add Market Commodity">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Crop Name *</label>
              <input required value={addForm.crop} onChange={e => setAddForm(f => ({ ...f, crop: e.target.value }))} placeholder="e.g. Diamond Potato (Grade A)" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
              <select value={addForm.category} onChange={e => setAddForm(f => ({ ...f, category: e.target.value }))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary">
                <option>Cereal</option><option>Tubers</option><option>Fiber</option><option>Spice</option><option>Vegetable</option><option>Fruit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
              <input value={addForm.unit} onChange={e => setAddForm(f => ({ ...f, unit: e.target.value }))} placeholder="mound (40kg)" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Mandi Price</label>
              <input value={addForm.mandiPrice} onChange={e => setAddForm(f => ({ ...f, mandiPrice: e.target.value }))} placeholder="৳ 1,200" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Retail Price</label>
              <input value={addForm.retailPrice} onChange={e => setAddForm(f => ({ ...f, retailPrice: e.target.value }))} placeholder="৳ 32 / kg" className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Supply Status</label>
              <select value={addForm.supplyStatus} onChange={e => setAddForm(f => ({ ...f, supplyStatus: e.target.value }))} className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-primary">
                <option>High Supply</option><option>Moderate</option><option>Stable</option><option>Low Supply</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit"><Plus size={14} />Add Commodity</Button>
            <Button type="button" variant="outline" onClick={() => { setAdding(false); setAddForm(EMPTY_COMMODITY) }}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
