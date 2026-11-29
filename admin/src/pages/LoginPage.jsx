import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sprout, Eye, EyeOff, Lock, Mail, ChevronDown, ChevronUp } from 'lucide-react'
import Button from '@/components/Button'
import { authenticate, ADMIN_ACCOUNTS } from '@/data/accounts'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showHint, setShowHint] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // 1. Try Firebase Authentication first
      let firebaseSucceeded = false
      try {
        const userCredential = await signInWithEmailAndPassword(auth, form.email, form.password)
        const fbUser = userCredential.user

        // Check Firestore for admin profile
        let role = 'super_admin'
        let name = fbUser.displayName || form.email.split('@')[0]
        let initials = name.substring(0, 2).toUpperCase()
        let avatarColor = '#0d631b'

        try {
          const snap = await getDoc(doc(db, 'admins', fbUser.uid))
          if (snap.exists()) {
            const data = snap.data()
            role = data.role || role
            name = data.name || name
            initials = data.initials || initials
            avatarColor = data.avatar_color || avatarColor
          } else {
            // Assign role by email if Firestore doc is not set yet
            if (form.email.includes('agro')) {
              role = 'agronomist'
              avatarColor = '#0284c7'
            } else if (form.email.includes('data') || form.email.includes('operator')) {
              role = 'data_operator'
              avatarColor = '#d97706'
            }
          }
        } catch {
          // If Firestore query fails, still allow login with fallback profile
        }

        const safeUser = {
          uid: fbUser.uid,
          email: fbUser.email,
          name,
          initials,
          role,
          avatar_color: avatarColor,
        }

        localStorage.setItem('agrisense_admin_token', fbUser.accessToken || `token-${role}-${Date.now()}`)
        localStorage.setItem('agrisense_admin_user', JSON.stringify(safeUser))
        firebaseSucceeded = true
        navigate('/admin')
        return
      } catch (fbErr) {
        // If Firebase failed due to wrong credentials or user not found, check local demo accounts as fallback
        const localUser = authenticate(form.email, form.password)
        if (localUser) {
          const { password: _pwd, ...safeUser } = localUser
          localStorage.setItem('agrisense_admin_token', `token-${localUser.role}-${Date.now()}`)
          localStorage.setItem('agrisense_admin_user', JSON.stringify(safeUser))
          navigate('/admin')
          return
        }

        // Display user-friendly error message
        const msg = fbErr.code === 'auth/invalid-credential' || fbErr.code === 'auth/wrong-password' || fbErr.code === 'auth/user-not-found'
          ? 'Incorrect email or password. Please verify the credentials.'
          : fbErr.message?.replace('Firebase: ', '') || 'Login failed. Please check your credentials.'
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const roleBadgeColor = {
    super_admin: 'bg-emerald-100 text-emerald-800',
    agronomist: 'bg-sky-100 text-sky-800',
    data_operator: 'bg-amber-100 text-amber-800',
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#edf7ed] via-[#f8faf9] to-[#e4f0e4] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/30">
            <Sprout size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">AgriSense Admin</h1>
          <p className="text-sm text-gray-500 mt-1">Agricultural Intelligence Control Center</p>
        </div>

        {/* Login card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl p-8">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-400 mb-6">Sign in with your admin credentials</p>

          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email Address</label>
              <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
                <Mail size={15} className="text-gray-400 shrink-0" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="sultanatana685@gmail.com"
                  className="flex-1 text-sm text-gray-700 placeholder-gray-400 outline-none bg-transparent"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Password</label>
              <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
                <Lock size={15} className="text-gray-400 shrink-0" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Enter your password"
                  className="flex-1 text-sm text-gray-700 placeholder-gray-400 outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Quick-fill from hints */}
            <div className="border border-dashed border-gray-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowHint(h => !h)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
              >
                <span>Pre-configured accounts (click to fill)</span>
                {showHint ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>

              {showHint && (
                <div className="divide-y divide-gray-100">
                  {ADMIN_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => {
                        setForm({ email: acct.email, password: acct.password })
                        setShowHint(false)
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: acct.avatar_color }}
                      >
                        {acct.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">{acct.name}</p>
                        <p className="text-xs text-gray-400 truncate">{acct.email}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${roleBadgeColor[acct.role]}`}>
                        {acct.roleLabel}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              className="w-full justify-center py-3 mt-2"
              disabled={loading}
            >
              {loading ? 'Authenticating with Firebase…' : 'Sign In to Admin Portal'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          AgriSense AI Platform · Protected Admin Portal
        </p>
      </div>
    </div>
  )
}
