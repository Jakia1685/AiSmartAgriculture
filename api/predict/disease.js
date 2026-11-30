import { callGemini, buildDiseasePrompt, setCorsHeaders } from '../_gemini.js'

export default async function handler(req, res) {
  setCorsHeaders(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const { crop, imageBase64, mimeType } = req.body || {}
    if (!crop || !imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'Crop, imageBase64, and mimeType are required.' })
    }
    const result = await callGemini([
      { text: buildDiseasePrompt(crop) },
      { inlineData: { mimeType, data: imageBase64 } },
    ])
    return res.status(200).json(result)
  } catch (err) {
    console.error('Disease prediction error:', err)
    return res.status(500).json({ error: err.message || 'Prediction failed' })
  }
}
