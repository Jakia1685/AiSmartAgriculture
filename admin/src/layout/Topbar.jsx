import { Bell, Search } from 'lucide-react'
import { getCurrentAdmin } from '@/data/accounts'

const ROLE_BADGE = {
  super_admin:   { label: 'Super Admin',   cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  agronomist:    { label: 'Agronomist',    cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  data_operator: { label: 'Data Operator', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
}

const AVATAR_COLOR = {
  super_admin:   '#0d631b',
  agronomist:    '#0284c7',
  data_operator: '#d97706',
}

export default function Topbar({ title, subtitle }) {
  const admin = getCurrentAdmin()
  const roleBadge = admin ? ROLE_BADGE[admin.role] : null
  const avatarBg  = admin ? AVATAR_COLOR[admin.role] : '#0d631b'

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-white border-b border-gray-100 shrink-0">
      {/* Page title */}
      <div>
        <h1 className="text-base font-bold text-gray-900 leading-tight">{title}</h1>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 w-56">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input
            placeholder="Quick search…"
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none w-full"
          />
        </div>

        {/* Role badge */}
        {roleBadge && (
          <span className={`hidden md:inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border ${roleBadge.cls}`}>
            {roleBadge.label}
          </span>
        )}

        {/* Notifications */}
        <button className="relative w-9 h-9 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
          <Bell size={16} className="text-gray-500" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>

        {/* Avatar */}
        <div
          className="w-9 h-9 rounded-xl text-white text-xs font-bold flex items-center justify-center cursor-pointer"
          style={{ backgroundColor: avatarBg }}
          title={admin ? `${admin.name} · ${roleBadge?.label}` : 'Admin'}
        >
          {admin?.initials ?? 'A'}
        </div>
      </div>
    </header>
  )
}
