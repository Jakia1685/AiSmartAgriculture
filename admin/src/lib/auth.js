// ─────────────────────────────────────────────────────────────
//  Admin Auth helpers
//  After Step 4 of the Firebase guide:
//    1. Replace admin/src/data/accounts.js login with this
//    2. Admin must exist in `admins` Firestore collection
// ─────────────────────────────────────────────────────────────
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useState, useEffect } from 'react'
import { auth, db } from './firebase'

/**
 * Sign in an admin user.
 * Returns the Firestore admin profile (with role) or throws if
 * the account exists in Auth but not in the `admins` collection.
 */
export async function adminSignIn(email, password) {
  const { user } = await signInWithEmailAndPassword(auth, email, password)

  // Verify the user exists in the `admins` Firestore collection
  const adminSnap = await getDoc(doc(db, 'admins', user.uid))
  if (!adminSnap.exists()) {
    await firebaseSignOut(auth)
    throw new Error('This account does not have admin access.')
  }

  const adminData = adminSnap.data()
  // Store in localStorage for sidebar/topbar usage (non-sensitive)
  localStorage.setItem('agrisense_admin_user', JSON.stringify({
    uid:          user.uid,
    email:        user.email,
    name:         adminData.name,
    initials:     adminData.initials,
    role:         adminData.role,
    avatar_color: adminData.avatar_color,
  }))

  return { user, adminData }
}

/** Sign out the admin */
export async function adminSignOut() {
  localStorage.removeItem('agrisense_admin_user')
  localStorage.removeItem('agrisense_admin_token')
  await firebaseSignOut(auth)
}

/**
 * React hook: watch Firebase auth state.
 * Returns { user, adminProfile, loading }
 */
export function useAdminAuth() {
  const [user, setUser]               = useState(undefined)
  const [adminProfile, setProfile]    = useState(null)
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const snap = await getDoc(doc(db, 'admins', fbUser.uid))
        if (snap.exists()) {
          setUser(fbUser)
          setProfile({ uid: fbUser.uid, ...snap.data() })
        } else {
          // Logged in to Firebase but not an admin — force logout
          await firebaseSignOut(auth)
          setUser(null)
          setProfile(null)
        }
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  return { user, adminProfile, loading, isAuthenticated: !!user }
}
