// ─────────────────────────────────────────────────────────────
//  Firestore helpers — CLIENT frontend
//  All reads/writes go through these functions so we can
//  swap the data source (mock → Firestore) in one place.
// ─────────────────────────────────────────────────────────────
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, getDocs, addDoc, query,
  where, orderBy, limit, serverTimestamp,
  onSnapshot, increment,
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

/** Submit a new analysis record, increment farmer scan count, and log disease outbreaks */
export async function submitAnalysis(farmerId, payload) {
  const ref = await addDoc(collection(db, 'analyses'), {
    farmerId,
    status: 'completed',
    ...payload,
    createdAt: serverTimestamp(),
  })

  try {
    await setDoc(
      doc(db, 'farmers', farmerId),
      {
        scansCount: increment(1),
        lastActive: serverTimestamp(),
      },
      { merge: true }
    )
  } catch {
    // Non-fatal if farmer doc update fails
  }

  if (
    payload.serviceId === 'disease-detection' &&
    payload.headline &&
    !payload.headline.toLowerCase().includes('healthy')
  ) {
    try {
      const crop = payload.crop || 'Crop'
      const slug = `${crop}-${payload.headline}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80)
      const rawSev = (payload.result?.severity || '').toLowerCase()
      const severity =
        rawSev === 'critical'
          ? 'Critical'
          : rawSev === 'high'
          ? 'High'
          : rawSev === 'low'
          ? 'Low'
          : 'Medium'

      await setDoc(
        doc(db, 'outbreaks', slug || `out-${Date.now()}`),
        {
          diseaseName: payload.headline,
          crop,
          severity,
          district: 'Client Report',
          hotspotArea: payload.userName || payload.userEmail || 'Farmer Upload',
          affectedHectares: 1,
          reportedCount: increment(1),
          dateReported: new Date().toISOString().split('T')[0],
          status: 'Monitoring',
          treatment:
            (Array.isArray(payload.recommendations) && payload.recommendations.length
              ? payload.recommendations.join(' ')
              : payload.summary) || 'Follow recommended fungicide and sanitation steps.',
          imageDataUrl: payload.imageDataUrl || null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      )
    } catch {
      // Non-fatal if outbreaks rule is not enabled
    }
  }

  return ref.id
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0)
    const tb = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0)
    return tb - ta
  })
}

/** Get all analyses for the current farmer */
export async function getFarmerAnalyses(farmerId) {
  const q = query(collection(db, 'analyses'), where('farmerId', '==', farmerId))
  const snap = await getDocs(q)
  return sortByCreatedDesc(snap.docs.map(d => ({ id: d.id, ...d.data() }))).slice(0, 50)
}

/** Real-time listener for the farmer's analyses */
export function listenFarmerAnalyses(farmerId, callback, onError) {
  const q = query(collection(db, 'analyses'), where('farmerId', '==', farmerId))
  return onSnapshot(
    q,
    snap => {
      const list = sortByCreatedDesc(snap.docs.map(d => ({ id: d.id, ...d.data() }))).slice(0, 50)
      callback(list)
    },
    err => {
      if (onError) onError(err)
    }
  )
}

/** Delete all analyses for a farmer in a specific service section */
export async function clearFarmerSectionAnalyses(farmerId, serviceId) {
  const q = query(collection(db, 'analyses'), where('farmerId', '==', farmerId))
  const snap = await getDocs(q)
  const targets = snap.docs.filter(d => d.data().serviceId === serviceId)
  await Promise.all(targets.map(d => deleteDoc(doc(db, 'analyses', d.id))))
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
