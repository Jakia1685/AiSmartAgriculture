import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { History, MessageCircle, User, Sprout, FileText, X, LogIn, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { serviceSegments } from '@/data/serviceSegments'
import { useAuthState, signOut } from '@/lib/auth'
import LoginModal from '@/components/LoginModal'
import '@/styles/workspace.css'

export default function AppShell({ children, variant = 'sidebar', showFooter = true, contentClassName }) {
  const { pathname } = useLocation()
  const { user } = useAuthState()
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [authReason, setAuthReason] = useState('')

  const dashboardActive = pathname === '/' || pathname === '/app'

  function handleProtectedNav(e, destination, reason) {
    if (!user) {
      e.preventDefault()
      setAuthReason(reason)
      setShowLoginModal(true)
    }
  }

  if (variant === 'minimal') {
    return (
      <div className="app-root min-h-screen bg-background text-on-surface font-sans">
        <header className="workspace-brandbar">
          <Link className="workspace-brand" to="/"><Sprout size={26} /> AI Smart Agriculture</Link>
          <Link to="/app" aria-label="Close"><X size={22} /></Link>
        </header>
        <main>{children}</main>
      </div>
    )
  }

  return (
    <div className="app-root workspace-root">
      <header className="workspace-header">
        <div className="workspace-brandbar">
          <Link className="workspace-brand" to="/">
            <span className="workspace-brand-icon"><Sprout size={23} /></span>
            <span>AI Smart Agriculture</span>
          </Link>

          <nav className="workspace-utility-nav" aria-label="Account and support">
            <Link
              to="/app/history"
              aria-current={pathname.startsWith('/app/history') ? 'page' : undefined}
              onClick={(e) => handleProtectedNav(e, '/app/history', 'Sign in to review your past crop and soil analysis records.')}
            >
              <History size={17} />
              <span>History</span>
            </Link>

            <Link to="/app/assistant" aria-current={pathname.startsWith('/app/assistant') ? 'page' : undefined}>
              <MessageCircle size={17} />
              <span>Support</span>
            </Link>

            <Link
              to="/app/profile"
              aria-current={pathname.startsWith('/app/profile') ? 'page' : undefined}
              onClick={(e) => handleProtectedNav(e, '/app/profile', 'Sign in to access your farm details and subscription.')}
            >
              <User size={17} />
              <span>{user ? (user.displayName || 'Farmer') : 'Profile'}</span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer ml-1"
                title="Sign out of farmer account"
              >
                <LogOut size={13} />
                <span>Log out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setAuthReason('Sign in to unlock personalized crop advice and save analyses.'); setShowLoginModal(true) }}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors cursor-pointer ml-1"
              >
                <LogIn size={13} />
                <span>Sign in</span>
              </button>
            )}
          </nav>

          <nav className="workspace-page-links" aria-label="Main pages">
            <Link to="/project-summary" aria-current={pathname === '/project-summary' ? 'page' : undefined}>
              <FileText size={16} /> Project Summary
            </Link>
          </nav>
        </div>

        {!dashboardActive && (
          <div className="workspace-navrow">
            <nav className="workspace-service-nav" aria-label="Farming services">
              {serviceSegments.map(({ id, shortTitle, icon: Icon }) => (
                <Link key={id} to={`/app/${id}`} aria-current={pathname.startsWith(`/app/${id}`) ? 'page' : undefined}>
                  <Icon size={18} />
                  <span>{shortTitle}</span>
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main className={cn('workspace-main', contentClassName)}>{children}</main>

      {showFooter && (
        <footer className="workspace-footer">
          <Link to="/"><Sprout size={18} /> AI Smart Agriculture</Link>
          <p>© 2026 · Thoughtful decisions, from leaf to harvest.</p>
          <Link to="/project-summary">About the project</Link>
        </footer>
      )}

      {/* Guest to Login Modal prompt */}
      <LoginModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        reason={authReason}
      />
    </div>
  )
}
