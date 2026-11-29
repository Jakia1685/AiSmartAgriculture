import { cn } from '@/lib/utils'

export default function StatCard({ icon: Icon, label, value, sub, iconBg = 'bg-primary/10', iconColor = 'text-primary', trend, trendDir }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', iconBg)}>
          <Icon size={20} className={iconColor} />
        </div>
        {trend && (
          <span
            className={cn(
              'text-xs font-semibold px-2 py-0.5 rounded-full',
              trendDir === 'up' ? 'text-emerald-700 bg-emerald-50' :
              trendDir === 'down' ? 'text-rose-700 bg-rose-50' :
              'text-gray-500 bg-gray-50'
            )}
          >
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-tight">{value}</p>
        <p className="text-sm text-gray-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  )
}
