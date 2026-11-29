// ─────────────────────────────────────────────────────────────
//  Firestore helpers — CLIENT frontend
//  All reads/writes go through these functions so we can
//  swap the data source (mock → Firestore) in one place.
// ─────────────────────────────────────────────────────────────
import {
  doc, getDoc, setDoc, updateDoc,
  collection, getDocs, addDoc, query,
  where, orderBy, limit, serverTimestamp,
  onSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'

// ══════════════════════════════════════════════════
//  FARMER PROFILE
// ══════════════════════════════════════════════════

/** Fetch a farmer's profile document */
export async function getFarmerProfile(uid) {
  const snap = await getDoc(doc(db, 'farmers', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

/** Create or overwrite a farmer's profile */
export async function setFarmerProfile(uid, data) {
  await setDoc(doc(db, 'farmers', uid), {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

// ══════════════════════════════════════════════════
//  ANALYSES
// ══════════════════════════════════════════════════

/** Submit a new analysis record */
export async function submitAnalysis(farmerId, payload) {
  const ref = await addDoc(collection(db, 'analyses'), {
    farmerId,
    ...payload,
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

/** Get all analyses for the current farmer */
export async function getFarmerAnalyses(farmerId) {
  const q = query(
    collection(db, 'analyses'),
    where('farmerId', '==', farmerId),
    orderBy('createdAt', 'desc'),
    limit(50)
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/** Real-time listener for the farmer's analyses */
export function listenFarmerAnalyses(farmerId, callback) {
  const q = query(
    collection(db, 'analyses'),
    where('farmerId', '==', farmerId),
    orderBy('createdAt', 'desc'),
    limit(20)
  )
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

// ══════════════════════════════════════════════════
//  MARKET PRICES (read-only for farmers)
// ══════════════════════════════════════════════════

export async function getMarketPrices() {
  const snap = await getDocs(collection(db, 'market_prices'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/** Real-time listener for market prices */
export function listenMarketPrices(callback) {
  return onSnapshot(collection(db, 'market_prices'), snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  })
}

// ══════════════════════════════════════════════════
//  DISEASE OUTBREAKS (read-only for farmers)
// ══════════════════════════════════════════════════

export async function getActiveOutbreaks() {
  const q = query(
    collection(db, 'outbreaks'),
    where('status', '!=', 'Controlled'),
    orderBy('status'),
    orderBy('dateReported', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}
