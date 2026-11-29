import { createContext, useContext, useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

const AuthContext = createContext(null)

/**
 * Create or update the farmer record in Firestore (`farmers/{uid}`)
 * whenever a client user signs in or registers.
 */
async function syncFarmerProfile(firebaseUser, overrideName) {
  if (!firebaseUser) return
  try {
    const ref = doc(db, 'farmers', firebaseUser.uid)
    const snap = await getDoc(ref)
    const name =
      overrideName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Farmer'

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: firebaseUser.uid,
        name,
        email: firebaseUser.email || '',
        phone: firebaseUser.phoneNumber || '',
        photoURL: firebaseUser.photoURL || '',
        district: '',
        subDistrict: '',
        farmName: '',
        acres: 0,
        crops: [],
        plan: 'Standard',
        status: 'Active',
        scansCount: 0,
        joinedDate: new Date().toISOString().split('T')[0],
        lastActive: serverTimestamp(),
        createdAt: serverTimestamp(),
      })
    } else {
      await setDoc(
        ref,
        {
          name,
          email: firebaseUser.email || snap.data().email || '',
          photoURL: firebaseUser.photoURL || snap.data().photoURL || '',
          lastActive: serverTimestamp(),
        },
        { merge: true }
      )
    }
  } catch (err) {
    console.warn('Could not sync farmer profile to Firestore:', err)
  }
}

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Pick up the result if the user was redirected back from Google
    getRedirectResult(auth).catch(() => {})

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setLoading(false)
      if (firebaseUser) {
        syncFarmerProfile(firebaseUser)
      }
    })
    return unsubscribe
  }, [])

  /* ── Email / password ── */
  const signIn = (email, password) =>
    signInWithEmailAndPassword(auth, email, password)

  const signUp = async (email, password, displayName) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    if (displayName) await updateProfile(cred.user, { displayName })
    await syncFarmerProfile(cred.user, displayName)
    return cred
  }

  /* ── Google — tries popup first, falls back to redirect ── */
  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      return await signInWithPopup(auth, provider)
    } catch (err) {
      // popup blocked or not supported → use redirect flow
      if (
        err.code === 'auth/popup-blocked' ||
        err.code === 'auth/popup-closed-by-user' ||
        err.code === 'auth/cancelled-popup-request'
      ) {
        return signInWithRedirect(auth, provider)
      }
      throw err
    }
  }

  const logOut = () => signOut(auth)

  const resetPassword = (email) => sendPasswordResetEmail(auth, email)

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signInWithGoogle, logOut, resetPassword }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
