import { GEMINI_MODEL, setCorsHeaders } from './_gemini.js'

export default function handler(req, res) {
  setCorsHeaders(res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  return res.status(200).json({
    ok: true,
    model: GEMINI_MODEL,
    configured: Boolean(process.env.GEMINI_API_KEY),
  })
}
