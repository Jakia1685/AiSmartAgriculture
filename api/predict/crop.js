import { callGemini, buildCropPrompt, setCorsHeaders } from '../_gemini.js'

export default async function handler(req, res) {
  setCorsHeaders(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const result = await callGemini([{ text: buildCropPrompt(req.body || {}) }])
    return res.status(200).json(result)
  } catch (err) {
    console.error('Crop recommendation error:', err)
    return res.status(500).json({ error: err.message || 'Prediction failed' })
  }
}
