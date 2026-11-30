export const GEMINI_MODEL = 'gemini-flash-lite-latest'
const FALLBACK_MODELS = [GEMINI_MODEL, 'gemini-flash-latest', 'gemini-3.8-flash']

function getEndpoint(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

/**
 * Call Gemini REST API with structured JSON output, fast timeout, and model fallback on 429/503.
 */
export async function callGemini(parts, apiKey = process.env.GEMINI_API_KEY) {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.')
  }

  const body = JSON.stringify({
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 512,
      responseMimeType: 'application/json',
    },
  })

  let lastError = 'Gemini API is temporarily unavailable. Please try again.'

  for (const model of FALLBACK_MODELS) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 7500)

    try {
      const response = await fetch(`${getEndpoint(model)}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: controller.signal,
      })

      const payload = await response.json().catch(() => ({}))
      if (response.ok) {
        const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text
        if (!text) throw new Error('Empty response from Gemini')
        return JSON.parse(text)
      }

      lastError = payload?.error?.message || `Gemini API error (${response.status})`
      if (response.status === 429 || response.status === 503) {
        continue
      }
      throw new Error(lastError)
    } catch (err) {
      if (err.name === 'AbortError') {
        lastError = `${model} timed out.`
        continue
      }
      throw err
    } finally {
      clearTimeout(timer)
    }
  }

  throw new Error(lastError)
}

export function buildDiseasePrompt(crop) {
  return [
    'You are an agricultural plant pathology assistant for farmers in Bangladesh.',
    `Analyze this ${crop} leaf photograph for plant diseases or nutrient stress.`,
    'Return strict JSON with these exact keys:',
    '{',
    '  "disease": "Disease name or Healthy",',
    '  "confidence": 0-100 integer,',
    '  "severity": "Healthy" | "Low" | "Moderate" | "High",',
    '  "summary": "2-sentence clear explanation of what is visible",',
    '  "recommendations": ["3 short actionable steps for the farmer"]',
    '}',
  ].join('\n')
}

export function buildCropPrompt({ nitrogen, phosphorus, potassium, ph, temperature, humidity, rainfall }) {
  return [
    'You are an agronomy expert for Bangladesh agriculture.',
    'Given these soil and weather measurements:',
    `- Nitrogen (N): ${nitrogen} mg/kg`,
    `- Phosphorus (P): ${phosphorus} mg/kg`,
    `- Potassium (K): ${potassium} mg/kg`,
    `- Soil pH: ${ph}`,
    `- Temperature: ${temperature} °C`,
    `- Relative Humidity: ${humidity} %`,
    `- Rainfall: ${rainfall} mm`,
    'Recommend the best crop to grow and return strict JSON with these exact keys:',
    '{',
    '  "recommendedCrop": "Primary crop name",',
    '  "confidence": 0-100 integer,',
    '  "alternatives": ["2 suitable alternative crops"],',
    '  "summary": "2-sentence explanation based on the soil NPK, pH, and climate",',
    '  "recommendations": ["3 practical soil/planting tips"]',
    '}',
  ].join('\n')
}

export function buildYieldPrompt({ crop, season, area, historicalYield, temperature, rainfall }) {
  return [
    'You are an agricultural yield estimation assistant for Bangladesh.',
    'Estimate the expected harvest given:',
    `- Crop: ${crop}`,
    `- Season: ${season}`,
    `- Cultivated Area: ${area} hectares`,
    `- Previous Comparable Yield: ${historicalYield} tonnes/hectare`,
    `- Seasonal Average Temperature: ${temperature} °C`,
    `- Seasonal Rainfall: ${rainfall} mm`,
    'Return strict JSON with these exact keys:',
    '{',
    '  "estimatedYieldTonnes": number (total tonnes for the cultivated area),',
    '  "yieldPerHectare": number (tonnes per hectare),',
    '  "confidence": 0-100 integer,',
    '  "errorMargin": "e.g. ±8%",',
    '  "summary": "2-sentence explanation of how season and weather affect this yield estimate",',
    '  "recommendations": ["3 practical tips to protect or improve this yield"]',
    '}',
  ].join('\n')
}

export function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}
