// ─────────────────────────────────────────────────────────────
//  Firebase Storage helpers — CLIENT frontend
//  Used for uploading crop/leaf photos for analysis
// ─────────────────────────────────────────────────────────────
import {
  ref, uploadBytesResumable, getDownloadURL, deleteObject,
} from 'firebase/storage'
import { storage } from './firebase'

/**
 * Upload a crop analysis image.
 * @param {string} userId     - Farmer UID
 * @param {File}   file       - Image file from <input type="file">
 * @param {function} onProgress - Called with 0-100 progress
 * @returns {Promise<string>} Download URL
 *
 * Usage:
 *   const url = await uploadAnalysisImage(uid, file, pct => setProgress(pct))
 */
export function uploadAnalysisImage(userId, file, onProgress) {
  return new Promise((resolve, reject) => {
    const ext  = file.name.split('.').pop()
    const path = `analyses/${userId}/${Date.now()}.${ext}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
        onProgress?.(pct)
      },
      reject,
      async () => {
        const url = await getDownloadURL(task.snapshot.ref)
        resolve(url)
      }
    )
  })
}

/**
 * Upload a farmer profile avatar.
 */
export function uploadProfilePhoto(userId, file, onProgress) {
  return new Promise((resolve, reject) => {
    const ext  = file.name.split('.').pop()
    const path = `profiles/${userId}/avatar.${ext}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
        onProgress?.(pct)
      },
      reject,
      async () => {
        const url = await getDownloadURL(task.snapshot.ref)
        resolve(url)
      }
    )
  })
}

/**
 * Delete a file by its full storage path.
 */
export async function deleteFile(path) {
  await deleteObject(ref(storage, path))
}
