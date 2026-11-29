import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Tractor,
  Shield,
  HelpCircle,
  Pencil,
  MapPin,
  Cloud,
  TrendingUp,
  Brain,
  ArrowRight,
  MessageSquare,
  LogOut,
  LogIn,
  UserCircle2,
} from 'lucide-react'
import AppShell from '@/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/context/AuthContext'
import AuthModal from '@/components/AuthModal'

export default function ProfilePage() {
  const { user, loading, logOut } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [prefs, setPrefs] = useState({ weather: true, market: true, ai: false })

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto w-full py-2">
        <header className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-on-surface tracking-tight">
            Profile &amp; Settings
          </h1>
          <p className="text-lg text-on-surface-variant mt-2">
            Manage your account, farms, and notification preferences.
          </p>
        </header>

        <div className="space-y-10">
          {/* ── Profile Information ─────────────────────────── */}
          <Card className="p-6" id="profile">
            {loading ? (
              /* Skeleton while Firebase resolves auth */
              <div className="space-y-4 animate-pulse">
                <div className="h-5 w-48 bg-surface-container rounded" />
                <div className="h-4 w-72 bg-surface-container rounded" />
              </div>
            ) : user ? (
              /* ── Logged-in view ── */
              <>
                <div className="flex justify-between items-start mb-6 gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName ?? 'Avatar'}
                        className="w-14 h-14 rounded-full object-cover border-2 border-primary/20"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-primary-container flex items-center justify-center text-primary">
                        <UserCircle2 size={30} />
                      </div>
                    )}
                    <div>
                      <h3 className="text-xl font-semibold text-primary">Profile Information</h3>
                      <p className="text-on-surface-variant text-base">
                        Manage your personal details and account preferences.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline">
                      <Pencil size={16} /> Edit Profile
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={logOut}>
                      <LogOut size={16} /> Sign Out
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-[13px] font-semibold text-outline uppercase tracking-wider mb-1">
                      Full Name
                    </p>
                    <p className="text-lg font-semibold text-on-surface">
                      {user.displayName || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-outline uppercase tracking-wider mb-1">
                      Email
                    </p>
                    <p className="text-lg font-semibold text-on-surface">{user.email}</p>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-outline uppercase tracking-wider mb-1">
                      District
                    </p>
                    <div className="flex items-center gap-1 font-semibold text-on-surface-variant italic">
                      <MapPin size={16} className="text-primary" />
                      <span>Not set yet</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-outline uppercase tracking-wider mb-1">
                      Membership Status
                    </p>
                    <span className="text-on-surface-variant italic text-sm">Free tier</span>
                  </div>
                </div>
              </>
            ) : (
              /* ── Logged-out / guest view ── */
              <div className="flex flex-col sm:flex-row items-center gap-6 py-4">
                <div className="bg-surface-container rounded-full p-5 text-on-surface-variant">
                  <UserCircle2 size={48} />
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-xl font-semibold text-on-surface mb-1">
                    You're not signed in
                  </h3>
                  <p className="text-on-surface-variant text-base mb-4">
                    Sign in or create an account to save your farm data, preferences, and analysis history.
                  </p>
                  <div className="flex gap-3 flex-wrap justify-center sm:justify-start">
                    <Button onClick={() => setAuthOpen(true)}>
                      <LogIn size={16} /> Sign In / Register
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* ── Saved Farms (only shown when logged in) ──────── */}
          {user && (
            <div id="farms" className="space-y-4">
              <h3 className="text-xl font-semibold text-primary">Saved Farms</h3>
              <Card className="p-8 flex flex-col items-center justify-center text-center gap-3 border-dashed min-h-[180px]">
                <Tractor size={36} className="text-on-surface-variant opacity-50" />
                <p className="text-on-surface-variant">
                  No farms added yet. Your saved farms will appear here.
                </p>
                <Button variant="outline" size="sm">+ Add Farm</Button>
              </Card>
            </div>
          )}

          {/* ── Notification Preferences ─────────────────────── */}
          <Card className="p-6" id="notifications">
            <h3 className="text-xl font-semibold text-primary mb-6">Notification Preferences</h3>
            <div className="space-y-2">
              {[
                {
                  key: 'weather',
                  icon: Cloud,
                  title: 'Weather Alerts',
                  desc: 'Real-time storm and rainfall warnings for your area.',
                },
                {
                  key: 'market',
                  icon: TrendingUp,
                  title: 'Market Updates',
                  desc: 'Daily price changes for major crops in local hubs.',
                },
                {
                  key: 'ai',
                  icon: Brain,
                  title: 'AI Insights',
                  desc: 'Personalized crop health and harvesting recommendations.',
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between py-4 border-b border-outline-variant last:border-0 gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="bg-surface-container p-3 rounded-xl text-primary">
                        <Icon size={20} />
                      </div>
                      <div>
                        <p className="text-lg font-semibold">{item.title}</p>
                        <p className="text-base text-on-surface-variant">{item.desc}</p>
                      </div>
                    </div>
                    <Switch
                      checked={prefs[item.key]}
                      onCheckedChange={(v) =>
                        setPrefs((prev) => ({ ...prev, [item.key]: v }))
                      }
                    />
                  </div>
                )
              })}
            </div>
          </Card>

          {/* ── Security + Support ───────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="security">
            <Card className="p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-3">
                <div className="bg-tertiary-fixed-dim/20 p-3 rounded-xl text-tertiary">
                  <Shield size={20} />
                </div>
                <h4 className="text-lg font-bold">Security Center</h4>
              </div>
              <p className="text-base text-on-surface-variant mb-4">
                Manage passwords, biometric logins, and multi-factor authentication.
              </p>
              <button
                type="button"
                className="text-primary font-bold flex items-center gap-2 hover:underline"
              >
                Go to Security Settings <ArrowRight size={16} />
              </button>
            </Card>
            <Card className="p-6 hover:shadow-md transition-shadow" id="support">
              <div className="flex items-center gap-4 mb-3">
                <div className="bg-primary-fixed/20 p-3 rounded-xl text-primary">
                  <HelpCircle size={20} />
                </div>
                <h4 className="text-lg font-bold">Customer Support</h4>
              </div>
              <p className="text-base text-on-surface-variant mb-4">
                Need help with analysis? Our experts are available 24/7 for you.
              </p>
              <Link
                to="/app/assistant"
                className="text-primary font-bold flex items-center gap-2 hover:underline"
              >
                Start Chat with Expert <MessageSquare size={16} />
              </Link>
            </Card>
          </div>
        </div>
      </div>

      {/* ── Auth Modal ───────────────────────────────────────── */}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </AppShell>
  )
}
