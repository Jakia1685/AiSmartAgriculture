// ─────────────────────────────────────────────────────────────
//  Firestore helpers — ADMIN frontend
//  Full CRUD for all admin-managed collections
// ─────────────────────────────────────────────────────────────
import {
  collection, doc,
  getDocs, getDoc, addDoc, setDoc, updateDoc, deleteDoc,
  query, orderBy, limit, where,
  serverTimestamp, onSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'

// ══════════════════════════════════════════════════
//  FARMERS
// ══════════════════════════════════════════════════

export async function getAllFarmers() {
  const snap = await getDocs(query(collection(db, 'farmers'), orderBy('joinedDate', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateFarmerStatus(farmerId, status) {
  await updateDoc(doc(db, 'farmers', farmerId), { status, updatedAt: serverTimestamp() })
}

export function listenFarmers(callback, onError) {
  return onSnapshot(
    collection(db, 'farmers'),
    snap => {
      const list = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.joinedDate || '').localeCompare(a.joinedDate || ''))
      callback(list)
    },
    err => {
      if (onError) onError(err)
    }
  )
}

export function listenRecentAnalyses(callback, onError) {
  return onSnapshot(
    collection(db, 'analyses'),
    snap => {
      const list = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0
          const tb = b.createdAt?.toMillis?.() ?? 0
          return tb - ta
        })
        .slice(0, 50)
      callback(list)
    },
    err => {
      if (onError) onError(err)
    }
  )
}

// ══════════════════════════════════════════════════
//  DISEASE OUTBREAKS
// ══════════════════════════════════════════════════

export async function getAllOutbreaks() {
  const snap = await getDocs(query(collection(db, 'outbreaks'), orderBy('dateReported', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function createOutbreak(data) {
  const ref = await addDoc(collection(db, 'outbreaks'), {
    ...data,
    reportedCount: 0,
    dateReported: new Date().toISOString().split('T')[0],
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateOutbreak(id, data) {
  await updateDoc(doc(db, 'outbreaks', id), { ...data, updatedAt: serverTimestamp() })
}

export function listenOutbreaks(callback, onError) {
  return onSnapshot(
    collection(db, 'outbreaks'),
    snap => {
      const list = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.dateReported || '').localeCompare(a.dateReported || ''))
      callback(list)
    },
    err => {
      if (onError) onError(err)
    }
  )
}

// ══════════════════════════════════════════════════
//  AI MODELS
// ══════════════════════════════════════════════════

export async function getAllModels() {
  const snap = await getDocs(collection(db, 'ai_models'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateModel(id, data) {
  await updateDoc(doc(db, 'ai_models', id), { ...data, updatedAt: serverTimestamp() })
}

// ══════════════════════════════════════════════════
//  MARKET PRICES
// ══════════════════════════════════════════════════

export async function getAllMarketPrices() {
  const snap = await getDocs(collection(db, 'market_prices'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function addMarketCommodity(data) {
  const ref = await addDoc(collection(db, 'market_prices'), {
    ...data,
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateMarketPrice(id, fields) {
  await updateDoc(doc(db, 'market_prices', id), {
    ...fields,
    updatedAt: serverTimestamp(),
  })
}

export function listenMarketPrices(callback) {
  return onSnapshot(collection(db, 'market_prices'), snap =>
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  )
}

// ══════════════════════════════════════════════════
//  IoT SENSORS
// ══════════════════════════════════════════════════

export async function getAllSensors() {
  const snap = await getDocs(collection(db, 'iot_sensors'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateSensor(id, data) {
  await updateDoc(doc(db, 'iot_sensors', id), { ...data, updatedAt: serverTimestamp() })
}

export function listenSensors(callback) {
  return onSnapshot(collection(db, 'iot_sensors'), snap =>
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  )
}

// ══════════════════════════════════════════════════
//  BROADCASTS
// ══════════════════════════════════════════════════

export async function getAllBroadcasts() {
  const snap = await getDocs(query(collection(db, 'broadcasts'), orderBy('sentAt', 'desc'), limit(50)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function createBroadcast(data) {
  const ref = await addDoc(collection(db, 'broadcasts'), {
    ...data,
    sentAt: serverTimestamp(),
    status: 'Queued',
  })
  return ref.id
}

// ══════════════════════════════════════════════════
//  TRAINING DATASETS
// ══════════════════════════════════════════════════

export async function getAllTrainingDatasets() {
  const snap = await getDocs(query(collection(db, 'training_datasets'), orderBy('uploadedAt', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function createTrainingDataset(data) {
  const ref = await addDoc(collection(db, 'training_datasets'), {
    ...data,
    status: 'pending',
    uploadedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateDatasetStatus(id, status) {
  await updateDoc(doc(db, 'training_datasets', id), { status, updatedAt: serverTimestamp() })
}

// ══════════════════════════════════════════════════
//  ADMIN DASHBOARD STATS  (aggregated on-the-fly)
// ══════════════════════════════════════════════════

export async function getDashboardStats() {
  const [farmersSnap, sensorsSnap, outbreaksSnap, analysesSnap] = await Promise.all([
    getDocs(collection(db, 'farmers')),
    getDocs(collection(db, 'iot_sensors')),
    getDocs(query(collection(db, 'outbreaks'), where('status', '!=', 'Controlled'))),
    getDocs(query(collection(db, 'analyses'), orderBy('createdAt', 'desc'), limit(200))),
  ])

  const farmers   = farmersSnap.docs.map(d => d.data())
  const sensors   = sensorsSnap.docs.map(d => d.data())
  const outbreaks = outbreaksSnap.docs.map(d => d.data())
  const analyses  = analysesSnap.docs.map(d => d.data())

  const today = new Date().toISOString().split('T')[0]
  const todayScans = analyses.filter(a => {
    const ts = a.createdAt?.toDate?.()
    return ts && ts.toISOString().split('T')[0] === today
  }).length

  return {
    totalFarmers:        farmers.length,
    activeFarmers:       farmers.filter(f => f.status === 'Active').length,
    monitoredHectares:   farmers.reduce((s, f) => s + (parseFloat(f.acres) || 0), 0).toFixed(1),
    activeIoTSensors:    sensors.filter(s => s.status === 'Online').length,
    totalSensors:        sensors.length,
    sensorsOnlinePct:    sensors.length
      ? ((sensors.filter(s => s.status === 'Online').length / sensors.length) * 100).toFixed(1)
      : 0,
    scansPerformedToday: todayScans,
    activeDiseaseAlerts: outbreaks.length,
    highSeverityAlerts:  outbreaks.filter(o => o.severity === 'Critical' || o.severity === 'High').length,
  }
}
