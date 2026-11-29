import { useState } from 'react'
import { X, Mail, Eye, EyeOff, User, Sprout, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/* ─────────────────────────── Google SVG ─────────────────────────── */
function GoogleIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}

/* ─────────────────────────── Password field ─────────────────────── */
function PasswordInput({ id, value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  )
}

/* ─────────────────────────── Field wrapper ──────────────────────── */
function Field({ label, id, error, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-on-surface">{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}

/* ─────────────────────────── Divider ────────────────────────────── */
function Divider({ label = 'or continue with email' }) {
  return (
    <div className="relative flex items-center gap-3">
      <div className="flex-1 h-px bg-outline-variant" />
      <span className="text-xs text-on-surface-variant whitespace-nowrap">{label}</span>
      <div className="flex-1 h-px bg-outline-variant" />
    </div>
  )
}

/* ─────────────────────────── Main Modal ─────────────────────────── */
export default function AuthModal({ open, onClose }) {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth()

  // view: 'home' | 'email-login' | 'email-register' | 'reset' | 'reset-sent'
  const [view, setView] = useState('home')
  const [form, setForm]       = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors]   = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))

  function resetState(nextView) {
    setView(nextView)
    setErrors({})
    setServerError('')
  }

  /* ── Validation ── */
  function validate() {
    const e = {}
    if (view === 'email-register' && !form.name.trim()) e.name = 'Name is required'
    if (!form.email.trim())                              e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email))          e.email = 'Enter a valid email'
    if (view !== 'reset') {
      if (!form.password)              e.password = 'Password is required'
      else if (form.password.length < 6) e.password = 'At least 6 characters'
    }
    if (view === 'email-register' && form.password !== form.confirm)
      e.confirm = 'Passwords do not match'
    return e
  }

  /* ── Google sign-in ── */
  async function handleGoogle() {
    setServerError('')
    setLoading(true)
    try {
      await signInWithGoogle()
      onClose()
    } catch (err) {
      setServerError(friendlyError(err.code))
    } finally {
      setLoading(false)
    }
  }

  /* ── Email submit ── */
  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setServerError('')
    setLoading(true)
    try {
      if (view === 'email-login') {
        await signIn(form.email, form.password)
        onClose()
      } else if (view === 'email-register') {
        await signUp(form.email, form.password, form.name)
        onClose()
      } else if (view === 'reset') {
        await resetPassword(form.email)
        setView('reset-sent')
      }
    } catch (err) {
      setServerError(friendlyError(err.code))
    } finally {
      setLoading(false)
    }
  }

  /* ── Title helper ── */
  const titles = {
    home:            { h: 'Sign in to your account', sub: 'Access your farm data and AI insights' },
    'email-login':   { h: 'Sign in with email',      sub: 'Enter your credentials below' },
    'email-register':{ h: 'Create an account',       sub: 'Join AI Smart Agriculture today' },
    reset:           { h: 'Forgot password?',         sub: "We'll send a reset link to your email" },
    'reset-sent':    { h: 'Email sent!',              sub: 'Check your inbox for the reset link' },
  }
  const { h, sub } = titles[view]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative w-full rounded-3xl shadow-2xl overflow-hidden"
        style={{
          maxWidth: '440px',
          background: '#f9f9fb',
          border: '1px solid #bfcaba',
          animation: 'authUp 0.28s cubic-bezier(0.34,1.4,0.64,1) both',
        }}
      >
        {/* ── Top bar ── */}
        <div style={{ background: 'linear-gradient(135deg, #e8f5e9, #f9f9fb)', padding: '24px 24px 20px', position: 'relative' }}>
          {/* Back button */}
          {view !== 'home' && view !== 'reset-sent' && (
            <button
              onClick={() => resetState('home')}
              style={{ position: 'absolute', left: 12, top: 12, padding: 6, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', color: '#40493d' }}
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            style={{ position: 'absolute', right: 12, top: 12, padding: 6, borderRadius: '50%', background: 'transparent', border: 'none', cursor: 'pointer', color: '#40493d' }}
            aria-label="Close"
          >
            <X size={18} />
          </button>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10, paddingTop: 8 }}>
            <div style={{ background: 'white', padding: 12, borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
              <Sprout size={26} style={{ color: '#0d631b' }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1a1c1d', lineHeight: 1.3 }}>{h}</h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#40493d' }}>{sub}</p>
            </div>
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* ════ HOME VIEW ════ */}
          {view === 'home' && (
            <>
              {/* Gmail — primary action */}
              <button
                onClick={handleGoogle}
                disabled={loading}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 16px', borderRadius: 16,
                  border: '2px solid #bfcaba', background: '#fff',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1,
                  fontWeight: 600, fontSize: 14, color: '#1a1c1d',
                  transition: 'box-shadow 0.15s, border-color 0.15s',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#0d631b'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#bfcaba'; e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)' }}
              >
                <span style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'white', borderRadius: '50%', boxShadow: '0 1px 3px rgba(0,0,0,0.15)', flexShrink: 0 }}>
                  <GoogleIcon size={18} />
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>Continue with Google</span>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#0d631b', background: '#e8f5e9', padding: '2px 8px', borderRadius: 20 }}>
                  Recommended
                </span>
              </button>

              {serverError && (
                <p style={{ fontSize: 13, color: '#ba1a1a', background: '#ffdad6', borderRadius: 10, padding: '8px 12px', textAlign: 'center', margin: 0 }}>
                  {serverError}
                </p>
              )}

              <Divider />

              {/* Email options */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <button
                  onClick={() => resetState('email-login')}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 12px', borderRadius: 14, border: '1px solid #bfcaba', background: '#f9f9fb', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#1a1c1d', transition: 'border-color 0.15s, background 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#0d631b'; e.currentTarget.style.background = '#f0faf0' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#bfcaba'; e.currentTarget.style.background = '#f9f9fb' }}
                >
                  <Mail size={20} style={{ color: '#0d631b' }} />
                  Sign In
                </button>
                <button
                  onClick={() => resetState('email-register')}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 12px', borderRadius: 14, border: '1px solid #bfcaba', background: '#f9f9fb', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#1a1c1d', transition: 'border-color 0.15s, background 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#0d631b'; e.currentTarget.style.background = '#f0faf0' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#bfcaba'; e.currentTarget.style.background = '#f9f9fb' }}
                >
                  <User size={20} style={{ color: '#0d631b' }} />
                  Register
                </button>
              </div>

              <p style={{ textAlign: 'center', fontSize: 11, color: '#40493d', margin: 0 }}>
                By continuing, you agree to our{' '}
                <span style={{ color: '#0d631b', cursor: 'pointer' }}>Terms</span>
                {' '}and{' '}
                <span style={{ color: '#0d631b', cursor: 'pointer' }}>Privacy Policy</span>.
              </p>
            </>
          )}

          {/* ════ EMAIL LOGIN ════ */}
          {view === 'email-login' && (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Field label="Email address" id="auth-email" error={errors.email}>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="auth-email"
                    type="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="pl-9"
                    autoFocus
                  />
                </div>
              </Field>

              <Field label="Password" id="auth-password" error={errors.password}>
                <PasswordInput
                  id="auth-password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </Field>

              <div className="flex justify-end -mt-1">
                <button type="button" onClick={() => resetState('reset')} className="text-xs text-primary hover:underline">
                  Forgot password?
                </button>
              </div>

              {serverError && (
                <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{serverError}</p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign In'}
              </Button>

              <Divider label="or" />

              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-outline-variant hover:bg-surface-container transition-all text-sm font-medium"
              >
                <GoogleIcon size={16} /> Sign in with Google
              </button>

              <p className="text-center text-sm text-on-surface-variant">
                No account?{' '}
                <button type="button" onClick={() => resetState('email-register')} className="text-primary font-semibold hover:underline">
                  Register
                </button>
              </p>
            </form>
          )}

          {/* ════ EMAIL REGISTER ════ */}
          {view === 'email-register' && (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Field label="Full Name" id="auth-name" error={errors.name}>
                <div className="relative">
                  <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="auth-name"
                    value={form.name}
                    onChange={set('name')}
                    placeholder="Your full name"
                    autoComplete="name"
                    className="pl-9"
                    autoFocus
                  />
                </div>
              </Field>

              <Field label="Email address" id="auth-email-r" error={errors.email}>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="auth-email-r"
                    type="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="pl-9"
                  />
                </div>
              </Field>

              <Field label="Password" id="auth-pass-r" error={errors.password}>
                <PasswordInput
                  id="auth-pass-r"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="Min. 6 characters"
                  autoComplete="new-password"
                />
              </Field>

              <Field label="Confirm Password" id="auth-confirm" error={errors.confirm}>
                <PasswordInput
                  id="auth-confirm"
                  value={form.confirm}
                  onChange={set('confirm')}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </Field>

              {serverError && (
                <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{serverError}</p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating account…' : 'Create Account'}
              </Button>

              <Divider label="or" />

              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-outline-variant hover:bg-surface-container transition-all text-sm font-medium"
              >
                <GoogleIcon size={16} /> Sign up with Google
              </button>

              <p className="text-center text-sm text-on-surface-variant">
                Have an account?{' '}
                <button type="button" onClick={() => resetState('email-login')} className="text-primary font-semibold hover:underline">
                  Sign In
                </button>
              </p>
            </form>
          )}

          {/* ════ RESET PASSWORD ════ */}
          {view === 'reset' && (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Field label="Email address" id="auth-reset-email" error={errors.email}>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="auth-reset-email"
                    type="email"
                    value={form.email}
                    onChange={set('email')}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="pl-9"
                    autoFocus
                  />
                </div>
              </Field>

              {serverError && (
                <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{serverError}</p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending…' : 'Send Reset Link'}
              </Button>

              <button
                type="button"
                onClick={() => resetState('email-login')}
                className="text-sm text-primary hover:underline w-full text-center"
              >
                ← Back to Sign In
              </button>
            </form>
          )}

          {/* ════ RESET SENT ════ */}
          {view === 'reset-sent' && (
            <div className="text-center py-4 space-y-4">
              <CheckCircle2 size={48} className="text-primary mx-auto" />
              <div>
                <p className="font-semibold text-on-surface">Check your inbox</p>
                <p className="text-sm text-on-surface-variant mt-1">
                  A reset link was sent to <strong>{form.email}</strong>
                </p>
              </div>
              <Button variant="outline" className="w-full" onClick={() => resetState('email-login')}>
                Back to Sign In
              </Button>
            </div>
          )}

        </div>
      </div>

      <style>{`
        @keyframes authUp {
          from { opacity: 0; transform: translateY(32px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0)    scale(1);    }
        }
      `}</style>
    </div>
  )
}

/* ── Firebase error codes → human-readable ── */
function friendlyError(code) {
  const map = {
    'auth/invalid-credential':     'Incorrect email or password.',
    'auth/user-not-found':         'No account found with this email.',
    'auth/wrong-password':         'Incorrect password.',
    'auth/email-already-in-use':   'An account with this email already exists.',
    'auth/weak-password':          'Password should be at least 6 characters.',
    'auth/too-many-requests':      'Too many attempts. Please try again later.',
    'auth/popup-closed-by-user':   'Sign-in popup was closed. Please try again.',
    'auth/cancelled-popup-request':'Sign-in cancelled. Please try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/internal-error':         'An internal error occurred. Please try again.',
  }
  return map[code] ?? 'Something went wrong. Please try again.'
}
