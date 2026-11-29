// ─────────────────────────────────────────────────────────────
//  Client Auth helpers — Email/Password + Google sign-in
//  Usage:
//    import { signIn, signOut, useAuthState } from '@/lib/auth'
// ─────────────────────────────────────────────────────────────
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth'
import { useState, useEffect } from 'react'
import { auth } from './firebase'

// ── Sign in with email + password ──────────────────────────────
export async function signIn(email, password) {
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  return user
}

// ── Register a new farmer ───────────────────────────────────────
export async function registerFarmer(email, password, displayName) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(user, { displayName })
  return user
}

// ── Google sign-in (for farmers) ───────────────────────────────
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  const { user } = await signInWithPopup(auth, provider)
  return user
}

// ── Sign out ───────────────────────────────────────────────────
export async function signOut() {
  await firebaseSignOut(auth)
}

// ── Reset password email ───────────────────────────────────────
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email)
}

// ── React hook: subscribe to auth state ───────────────────────
export function useAuthState() {
  const [user, setUser]       = useState(undefined)   // undefined = loading
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
    return unsub
  }, [])

  return { user, loading, isAuthenticated: !!user }
}

// ── Get current user synchronously (careful: may be null) ─────
export function getCurrentUser() {
  return auth.currentUser
}
