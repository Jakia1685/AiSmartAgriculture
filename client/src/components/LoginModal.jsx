import { useState, useEffect } from 'react'
import { X, Mail, Lock, User, Sprout, Eye, EyeOff } from 'lucide-react'
import { signIn, registerFarmer, signInWithGoogle } from '@/lib/auth'
import { setFarmerProfile } from '@/lib/firestore'
import { cn } from '@/lib/utils'

export default function LoginModal({ open, onClose, onSuccess, reason, className }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
      setError('')
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      let user
      if (mode === 'register') {
        user = await registerFarmer(email, password, name)
        await setFarmerProfile(user.uid, {
          name: name || email.split('@')[0],
          email,
          plan: 'Standard',
          status: 'Active',
          joinedDate: new Date().toISOString().split('T')[0],
        })
      } else {
        user = await signIn(email, password)
      }
      onSuccess?.(user)
      onClose?.()
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle() {
    setError('')
    setLoading(true)
    try {
      const user = await signInWithGoogle()
      await setFarmerProfile(user.uid, {
        name: user.displayName || 'Farmer',
        email: user.email,
        plan: 'Standard',
        status: 'Active',
      })
      onSuccess?.(user)
      onClose?.()
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Google sign-in failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with smooth fade */}
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-in fade-in-0 duration-200"
        onClick={onClose}
      />

      {/* Modal card with smooth zoom/fade transition */}
      <div
        className={cn(
          'relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 p-7 z-10',
          'animate-in fade-in-0 zoom-in-95 duration-200',
          className
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Brand */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
            <Sprout size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 leading-tight">
              {mode === 'login' ? 'Sign in to use this service' : 'Create a Farmer Account'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {reason || 'Browsing is free — sign in to run AI analyses & save results.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
              <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
                <User size={15} className="text-gray-400 shrink-0" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Abdul Karim"
                  className="flex-1 text-sm text-gray-800 outline-none bg-transparent"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
            <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
              <Mail size={15} className="text-gray-400 shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="flex-1 text-sm text-gray-800 outline-none bg-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
            <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:border-primary transition-colors">
              <Lock size={15} className="text-gray-400 shrink-0" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="flex-1 text-sm text-gray-800 outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-gray-400">or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </button>

        <p className="text-center text-xs text-gray-500 mt-4">
          {mode === 'login' ? (
            <>
              New to AI Smart Agriculture?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setError('') }}
                className="text-primary font-semibold hover:underline cursor-pointer"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError('') }}
                className="text-primary font-semibold hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
