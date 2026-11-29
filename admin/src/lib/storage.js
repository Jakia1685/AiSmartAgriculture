// ─────────────────────────────────────────────────────────────
//  Firebase Storage helpers — ADMIN frontend
//  For training dataset uploads and exports
// ─────────────────────────────────────────────────────────────
import {
  ref, uploadBytesResumable, getDownloadURL,
  listAll, deleteObject,
} from 'firebase/storage'
import { storage } from './firebase'

/**
 * Upload an AI training dataset file (zip / csv / json).
 *
 * @param {string}   datasetName  — Folder name inside training_datasets/
 * @param {File}     file
 * @param {function} onProgress   — Called with 0–100
 * @returns {Promise<string>}      Download URL
 *
 * Usage:
 *   const url = await uploadTrainingDataset('disease_v4', file, setPct)
 */
export function uploadTrainingDataset(datasetName, file, onProgress) {
  return new Promise((resolve, reject) => {
    const ext  = file.name.split('.').pop()
    const path = `training_datasets/${datasetName}/${Date.now()}-${file.name}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      snap => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      reject,
      async () => resolve(await getDownloadURL(task.snapshot.ref))
    )
  })
}

/**
 * Upload a single training image into a dataset folder.
 */
export function uploadTrainingImage(datasetName, file, onProgress) {
  return new Promise((resolve, reject) => {
    const path = `training_datasets/${datasetName}/images/${Date.now()}-${file.name}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      snap => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      reject,
      async () => resolve(await getDownloadURL(task.snapshot.ref))
    )
  })
}

/**
 * List all files in a training dataset folder.
 * Returns array of { name, path, url }
 */
export async function listDatasetFiles(datasetName) {
  const folderRef = ref(storage, `training_datasets/${datasetName}`)
  const result    = await listAll(folderRef)
  const files = await Promise.all(
    result.items.map(async item => ({
      name: item.name,
      path: item.fullPath,
      url:  await getDownloadURL(item),
    }))
  )
  return files
}

/**
 * Delete a file by its full storage path.
 */
export async function deleteStorageFile(fullPath) {
  await deleteObject(ref(storage, fullPath))
}

/**
 * Upload a data export file (CSV / JSON).
 */
export function uploadExport(filename, file, onProgress) {
  return new Promise((resolve, reject) => {
    const path = `exports/${filename}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      snap => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      reject,
      async () => resolve(await getDownloadURL(task.snapshot.ref))
    )
  })
}
