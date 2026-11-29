import { useState } from 'react'
import { Wifi, WifiOff, Battery, Signal, Thermometer, Droplets, Eye, RefreshCw, AlertCircle } from 'lucide-react'
import Card from '@/components/Card'
import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { iotSensors } from '@/data/adminMockData'

function statusVariant(status) {
  if (status === 'Online') return 'success'
  if (status === 'Low Battery Alert') return 'warning'
  return 'danger'
}

function BatteryBar({ level }) {
  const color = level > 50 ? 'bg-emerald-500' : level > 20 ? 'bg-amber-400' : 'bg-rose-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${level}%` }} />
      </div>
      <span className={`text-xs font-semibold ${level > 50 ? 'text-emerald-700' : level > 20 ? 'text-amber-600' : 'text-rose-600'}`}>
        {level}%
      </span>
    </div>
  )
}

export default function SensorsPage() {
  const [sensors] = useState(iotSensors)
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('All')

  const filters = ['All', 'Online', 'Low Battery Alert', 'Offline']
  const filtered = filter === 'All' ? sensors : sensors.filter(s => s.status === filter)

  const onlineCount = sensors.filter(s => s.status === 'Online').length
  const alertCount = sensors.filter(s => s.status === 'Low Battery Alert').length
  const offlineCount = sensors.filter(s => s.status === 'Offline').length

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Sensors', value: sensors.length, icon: Wifi, iconBg: 'bg-sky-50', iconColor: 'text-sky-600' },
          { label: 'Online', value: onlineCount, icon: Signal, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
          { label: 'Low Battery', value: alertCount, icon: Battery, iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
          { label: 'Offline', value: offlineCount, icon: WifiOff, iconBg: 'bg-rose-50', iconColor: 'text-rose-500' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.iconBg}`}>
              <s.icon size={20} className={s.iconColor} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter + refresh */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                filter === f ? 'bg-primary text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm">
          <RefreshCw size={14} />
          Refresh All
        </Button>
      </div>

      {/* Alert banner for low battery */}
      {alertCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-3 flex items-center gap-3">
          <AlertCircle size={18} className="text-amber-600 shrink-0" />
          <p className="text-sm text-amber-800 font-medium">
            {alertCount} sensor{alertCount > 1 ? 's' : ''} with critically low battery — schedule field recharge immediately.
          </p>
        </div>
      )}

      {/* Sensor cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((sensor) => (
          <div key={sensor.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  sensor.status === 'Online' ? 'bg-emerald-50' : sensor.status === 'Low Battery Alert' ? 'bg-amber-50' : 'bg-gray-100'
                }`}>
                  {sensor.status === 'Online' ? (
                    <Wifi size={18} className="text-emerald-600" />
                  ) : sensor.status === 'Low Battery Alert' ? (
                    <Battery size={18} className="text-amber-600" />
                  ) : (
                    <WifiOff size={18} className="text-gray-400" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-mono text-gray-400">{sensor.id}</p>
                  <h3 className="text-sm font-bold text-gray-900 leading-tight">{sensor.plot}</h3>
                  <p className="text-xs text-gray-400">{sensor.district} · {sensor.type}</p>
                </div>
              </div>
              <Badge variant={statusVariant(sensor.status)}>{sensor.status}</Badge>
            </div>

            {/* Reading cards */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="bg-sky-50 rounded-xl p-2.5 text-center">
                <Droplets size={12} className="text-sky-500 mx-auto mb-1" />
                <p className="text-xs font-bold text-gray-800">{sensor.soilMoisture}</p>
                <p className="text-xs text-gray-500">Moisture</p>
                <p className={`text-xs font-medium mt-0.5 ${
                  sensor.soilMoistureStatus === 'Optimal' ? 'text-emerald-600' :
                  sensor.soilMoistureStatus.includes('Low') ? 'text-amber-600' : 'text-blue-600'
                }`}>{sensor.soilMoistureStatus.split(' ')[0]}</p>
              </div>
              <div className="bg-orange-50 rounded-xl p-2.5 text-center">
                <Thermometer size={12} className="text-orange-500 mx-auto mb-1" />
                <p className="text-xs font-bold text-gray-800">{sensor.temperature}</p>
                <p className="text-xs text-gray-500">Temp</p>
                <p className="text-xs text-gray-400 mt-0.5">{sensor.humidity} RH</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-2.5 text-center">
                <Signal size={12} className="text-gray-500 mx-auto mb-1" />
                <p className="text-xs font-bold text-gray-700 truncate">{sensor.signal.split(' ')[0]}</p>
                <p className="text-xs text-gray-500">Signal</p>
                <p className="text-xs text-gray-400 mt-0.5">{sensor.lastPing}</p>
              </div>
            </div>

            {/* Battery + actions */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <Battery size={13} className="text-gray-400" />
                <BatteryBar level={sensor.battery} />
              </div>
              <button
                onClick={() => setSelected(sensor)}
                className="flex items-center gap-1.5 text-xs text-primary font-medium hover:text-primary-dark transition-colors"
              >
                <Eye size={12} />
                Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Sensor detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Sensor Details">
        {selected && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs font-mono text-gray-400 mb-1">{selected.id}</p>
              <h3 className="font-bold text-gray-900">{selected.plot}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{selected.type}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['District', selected.district],
                ['Signal', selected.signal],
                ['Soil Moisture', selected.soilMoisture],
                ['Moisture Status', selected.soilMoistureStatus],
                ['Temperature', selected.temperature],
                ['Humidity', selected.humidity],
                ['Battery', `${selected.battery}%`],
                ['Last Ping', selected.lastPing],
              ].map(([label, val]) => (
                <div key={label} className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="text-sm font-semibold text-gray-800 mt-0.5">{val}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="primary" size="sm">Send Technician</Button>
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
