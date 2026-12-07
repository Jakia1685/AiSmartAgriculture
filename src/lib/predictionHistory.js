import {
  collection,
  addDoc,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  increment,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

const STORAGE_KEY = 'agrisense_prediction_history'
const MAX_ENTRIES = 60

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ENTRIES)))
  } catch {
    // Ignore storage quota errors
  }
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() ?? (a.createdAt ? new Date(a.createdAt).getTime() : 0)
    const tb = b.createdAt?.toMillis?.() ?? (b.createdAt ? new Date(b.createdAt).getTime() : 0)
    return tb - ta
  })
}

export function getAllHistory() {
  return readAll()
}

export function getSectionHistory(serviceId) {
  return readAll().filter((item) => item.serviceId === serviceId)
}

export function listenUserAnalyses(uid, callback, onError) {
  const q = query(collection(db, 'analyses'), where('farmerId', '==', uid))
  return onSnapshot(
    q,
    (snap) => {
      const list = sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() }))).slice(0, 50)
      callback(list)
    },
    (err) => {
      if (onError) onError(err)
    }
  )
}

export async function savePredictionEntry(entry, user) {
  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  }

  const next = [item, ...readAll()]
  writeAll(next)

  if (user?.uid) {
    try {
      await addDoc(collection(db, 'analyses'), {
        farmerId: user.uid,
        userName: user.displayName || user.email || 'Farmer',
        userEmail: user.email || '',
        ...entry,
        status: 'completed',
        createdAt: serverTimestamp(),
      })

      await setDoc(
        doc(db, 'farmers', user.uid),
        {
          scansCount: increment(1),
          lastActive: serverTimestamp(),
        },
        { merge: true }
      )

      if (
        entry.serviceId === 'disease-detection' &&
        entry.headline &&
        !entry.headline.toLowerCase().includes('healthy')
      ) {
        const crop = entry.crop || 'Crop'
        const slug = `${crop}-${entry.headline}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 80)
        const rawSev = (entry.severity || '').toLowerCase()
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
            diseaseName: entry.headline,
            crop,
            severity,
            district: 'Client Report',
            hotspotArea: user.displayName || user.email || 'Farmer Upload',
            affectedHectares: 1,
            reportedCount: increment(1),
            dateReported: new Date().toISOString().split('T')[0],
            status: 'Monitoring',
            treatment:
              (Array.isArray(entry.recommendations) && entry.recommendations.length
                ? entry.recommendations.join(' ')
                : entry.summary) || 'Follow recommended fungicide and sanitation steps.',
            imageDataUrl: entry.imageDataUrl || null,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        )
      }
    } catch {
      // Firestore save is best-effort; localStorage already has the entry
    }
  }

  return item
}

export async function clearSectionHistory(serviceId, user) {
  const remaining = readAll().filter((item) => item.serviceId !== serviceId)
  writeAll(remaining)

  if (user?.uid) {
    try {
      const q = query(collection(db, 'analyses'), where('farmerId', '==', user.uid))
      const snap = await getDocs(q)
      const targets = snap.docs.filter((d) => d.data().serviceId === serviceId)
      await Promise.all(targets.map((d) => deleteDoc(doc(db, 'analyses', d.id))))
    } catch {
      // Ignore Firestore delete errors
    }
  }

  return remaining
}
