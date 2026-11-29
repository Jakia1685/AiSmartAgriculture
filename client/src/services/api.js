// Central API service for Client Frontend
// Automatically falls back to mock data if the backend server is unreachable

import * as mockData from '@/data/mock'

const API_BASE = '/api'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('agrisense_token')
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    })
    if (!res.ok) {
      throw new Error(`API Error: ${res.statusText}`)
    }
    return await res.json()
  } catch (err) {
    console.warn(`[Client API] Request to ${endpoint} failed, falling back to mock:`, err.message)
    return null
  }
}

export const api = {
  // Auth
  async login(email, password) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    if (res?.token) {
      localStorage.setItem('agrisense_token', res.token)
      return res.user
    }
    return { name: 'Abdul Karim', email, role: 'farmer' }
  },

  async getProfile() {
    const res = await request('/auth/me')
    return res?.user || mockData.farmerProfile
  },

  // Analysis
  async getAnalyses() {
    const res = await request('/analysis')
    return res?.data || mockData.analysisHistory || []
  },

  async submitAnalysis(payload) {
    const res = await request('/analysis', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return res?.data || { id: Date.now().toString(), status: 'completed', ...payload }
  },

  // Market Prices
  async getMarketPrices() {
    const res = await request('/market')
    return res?.data || mockData.marketPrices || []
  },

  // Sensors & IoT
  async getSensors() {
    const res = await request('/sensors')
    return res?.data || []
  },

  // AI Farming Assistant
  async sendChatMessage(message, history = []) {
    const res = await request('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    })
    return res?.reply
  },
}

export default api
