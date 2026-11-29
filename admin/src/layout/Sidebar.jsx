import { NavLink, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Users,
  AlertTriangle,
  Brain,
  TrendingUp,
  Wifi,
  Megaphone,
  Settings,
  LogOut,
  Sprout,
  ChevronRight,
  Lock,
} from 'lucide-react'
import { getCurrentAdmin, ROLE_NAV_ACCESS } from '@/data/accounts'

const ALL_NAV = [
  { key: '/',           to: '/admin',            icon: LayoutDashboard, label: 'Dashboard',        end: true },
  { key: 'farmers',     to: '/admin/farmers',    icon: Users,           label: 'Farmers' },
  { key: 'outbreaks',   to: '/admin/outbreaks',  icon: AlertTriangle,   label: 'Disease Outbreaks' },
  { key: 'models',      to: '/admin/models',     icon: Brain,           label: 'AI Models' },
  { key: 'market',      to: '/admin/market',     icon: TrendingUp,      label: 'Market Prices' },
  { key: 'sensors',     to: '/admin/sensors',    icon: Wifi,            label: 'IoT Sensors' },
  { key: 'broadcasts',  to: '/admin/broadcasts', icon: Megaphone,       label: 'Broadcasts' },
  { key: 'settings',    to: '/admin/settings',   icon: Settings,        label: 'Settings' },
]

const ROLE_BADGE = {
  super_admin:   { label: 'Super Admin',   cls: 'bg-emerald-100 text-emerald-800' },
  agronomist:    { label: 'Agronomist',    cls: 'bg-sky-100 text-sky-800' },
  data_operator: { label: 'Data Operator', cls: 'bg-amber-100 text-amber-800' },
}

const AVATAR_COLOR = {
  super_admin:   '#0d631b',
  agronomist:    '#0284c7',
  data_operator: '#d97706',
}

export default function Sidebar({ collapsed, onToggle }) {
  const navigate = useNavigate()
  const admin = getCurrentAdmin()
  const allowedKeys = admin ? ROLE_NAV_ACCESS[admin.role] : ['/']

  function handleLogout() {
    localStorage.removeItem('agrisense_admin_token')
    localStorage.removeItem('agrisense_admin_user')
    navigate('/admin/login')
  }

  // Filter nav items to only those the current role can access
  const visibleNav = ALL_NAV.filter(item => allowedKeys.includes(item.key))
  const hiddenNav  = ALL_NAV.filter(item => !allowedKeys.includes(item.key))

  const roleBadge = admin ? ROLE_BADGE[admin.role] : null
  const avatarBg  = admin ? AVATAR_COLOR[admin.role] : '#0d631b'

  return (
    <aside
      className={cn(
        'h-screen flex flex-col bg-white border-r border-gray-100 transition-all duration-300 shrink-0',
        collapsed ? 'w-16' : 'w-62'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0">
          <Sprout size={16} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <p className="font-bold text-gray-900 text-sm leading-tight">AgriSense</p>
            <p className="text-xs text-primary font-medium">Admin Portal</p>
          </div>
        )}
        <button
          onClick={onToggle}
          className={cn(
            'ml-auto w-6 h-6 rounded-lg flex items-center justify-center hover:bg-gray-100 text-gray-400 transition-all',
            collapsed && 'rotate-180'
          )}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 flex flex-col gap-0.5 overflow-y-auto">
        {/* Role label */}
        {!collapsed && roleBadge && (
          <div className="px-3 mb-2">
            <span className={cn('text-xs font-semibold px-2 py-1 rounded-lg', roleBadge.cls)}>
              {roleBadge.label}
            </span>
          </div>
        )}

        {/* Accessible nav items */}
        {visibleNav.map(({ to, icon: Icon, label, end, key }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={18}
                  className={cn('shrink-0', isActive ? 'text-primary' : 'text-gray-400 group-hover:text-gray-600')}
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}

        {/* Locked/inaccessible nav items */}
        {!collapsed && hiddenNav.length > 0 && (
          <>
            <div className="px-3 py-2 mt-2">
              <p className="text-xs text-gray-300 font-semibold uppercase tracking-wide">No Access</p>
            </div>
            {hiddenNav.map(({ to, icon: Icon, label }) => (
              <div
                key={to}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 cursor-not-allowed select-none"
                title={`Your role (${roleBadge?.label}) cannot access this section`}
              >
                <Icon size={18} className="shrink-0 text-gray-200" />
                <span className="truncate">{label}</span>
                <Lock size={12} className="ml-auto text-gray-200 shrink-0" />
              </div>
            ))}
          </>
        )}
      </nav>

      {/* Admin user + logout */}
      <div className="p-3 border-t border-gray-100">
        {!collapsed && admin && (
          <div className="flex items-center gap-3 px-2 py-2 mb-1">
            <div
              className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: avatarBg }}
            >
              {admin.initials}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-gray-800 truncate">{admin.name}</p>
              <p className="text-xs text-gray-400 truncate">{admin.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-gray-500 hover:bg-rose-50 hover:text-rose-600 transition-colors',
            collapsed && 'justify-center'
          )}
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && 'Logout'}
        </button>
      </div>
    </aside>
  )
}
