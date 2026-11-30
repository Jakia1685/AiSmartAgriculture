import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  GEMINI_MODEL,
  callGemini,
  buildDiseasePrompt,
  buildCropPrompt,
  buildYieldPrompt,
} from '../api/_gemini.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')

function loadEnvLocal() {
  const envPath = path.join(ROOT_DIR, '.env.local')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const val = trimmed.slice(eq + 1).trim()
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

loadEnvLocal()

const PORT = Number(process.env.AI_SERVER_PORT || 5000)

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(data))
}

function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxBytes) {
        reject(new Error('Request payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    sendJson(res, 200, { ok: true, model: GEMINI_MODEL, configured: Boolean(process.env.GEMINI_API_KEY) })
    return
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  try {
    const body = await readJsonBody(req)

    if (req.url === '/api/predict/disease') {
      const { crop, imageBase64, mimeType } = body
      if (!crop || !imageBase64 || !mimeType) {
        sendJson(res, 400, { error: 'Crop, imageBase64, and mimeType are required.' })
        return
      }
      const result = await callGemini([
        { text: buildDiseasePrompt(crop) },
        { inlineData: { mimeType, data: imageBase64 } },
      ])
      sendJson(res, 200, result)
      return
    }

    if (req.url === '/api/predict/crop') {
      const result = await callGemini([{ text: buildCropPrompt(body) }])
      sendJson(res, 200, result)
      return
    }

    if (req.url === '/api/predict/yield') {
      const result = await callGemini([{ text: buildYieldPrompt(body) }])
      sendJson(res, 200, result)
      return
    }

    sendJson(res, 404, { error: 'Endpoint not found' })
  } catch (err) {
    console.error('AI server error:', err)
    sendJson(res, 500, { error: err.message || 'Prediction failed' })
  }
})

server.listen(PORT, () => {
  console.log(`AgriSense AI server running at http://localhost:${PORT}`)
})
