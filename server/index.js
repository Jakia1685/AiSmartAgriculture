import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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
const GEMINI_API_KEY = process.env.GEMINI_API_KEY
const GEMINI_MODEL = 'gemini-3.8-flash'
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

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

async function callGemini(parts) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing in .env.local')
  }

  const response = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  })

  const payload = await response.json()
  if (!response.ok) {
    const msg = payload?.error?.message || `Gemini API error (${response.status})`
    throw new Error(msg)
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new Error('Empty response from Gemini')
  }

  return JSON.parse(text)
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
    sendJson(res, 200, { ok: true, model: GEMINI_MODEL, configured: Boolean(GEMINI_API_KEY) })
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

      const prompt = [
        `You are an agricultural plant pathology assistant for farmers in Bangladesh.`,
        `Analyze this ${crop} leaf photograph for plant diseases or nutrient stress.`,
        `Return strict JSON with these exact keys:`,
        `{`,
        `  "disease": "Disease name or Healthy",`,
        `  "confidence": 0-100 integer,`,
        `  "severity": "Healthy" | "Low" | "Moderate" | "High",`,
        `  "summary": "2-sentence clear explanation of what is visible",`,
        `  "recommendations": ["3 short actionable steps for the farmer"]`,
        `}`,
      ].join('\n')

      const result = await callGemini([
        { text: prompt },
        { inlineData: { mimeType, data: imageBase64 } },
      ])
      sendJson(res, 200, result)
      return
    }

    if (req.url === '/api/predict/crop') {
      const { nitrogen, phosphorus, potassium, ph, temperature, humidity, rainfall } = body
      const prompt = [
        `You are an agronomy expert for Bangladesh agriculture.`,
        `Given these soil and weather measurements:`,
        `- Nitrogen (N): ${nitrogen} mg/kg`,
        `- Phosphorus (P): ${phosphorus} mg/kg`,
        `- Potassium (K): ${potassium} mg/kg`,
        `- Soil pH: ${ph}`,
        `- Temperature: ${temperature} °C`,
        `- Relative Humidity: ${humidity} %`,
        `- Rainfall: ${rainfall} mm`,
        `Recommend the best crop to grow and return strict JSON with these exact keys:`,
        `{`,
        `  "recommendedCrop": "Primary crop name",`,
        `  "confidence": 0-100 integer,`,
        `  "alternatives": ["2 suitable alternative crops"],`,
        `  "summary": "2-sentence explanation based on the soil NPK, pH, and climate",`,
        `  "recommendations": ["3 practical soil/planting tips"]`,
        `}`,
      ].join('\n')

      const result = await callGemini([{ text: prompt }])
      sendJson(res, 200, result)
      return
    }

    if (req.url === '/api/predict/yield') {
      const { crop, season, area, historicalYield, temperature, rainfall } = body
      const prompt = [
        `You are an agricultural yield estimation assistant for Bangladesh.`,
        `Estimate the expected harvest given:`,
        `- Crop: ${crop}`,
        `- Season: ${season}`,
        `- Cultivated Area: ${area} hectares`,
        `- Previous Comparable Yield: ${historicalYield} tonnes/hectare`,
        `- Seasonal Average Temperature: ${temperature} °C`,
        `- Seasonal Rainfall: ${rainfall} mm`,
        `Return strict JSON with these exact keys:`,
        `{`,
        `  "estimatedYieldTonnes": number (total tonnes for the cultivated area),`,
        `  "yieldPerHectare": number (tonnes per hectare),`,
        `  "confidence": 0-100 integer,`,
        `  "errorMargin": "e.g. ±8%",`,
        `  "summary": "2-sentence explanation of how season and weather affect this yield estimate",`,
        `  "recommendations": ["3 practical tips to protect or improve this yield"]`,
        `}`,
      ].join('\n')

      const result = await callGemini([{ text: prompt }])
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
