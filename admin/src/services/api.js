import * as mock from '../data/adminMockData'

const API_BASE = '/api'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('agrisense_admin_token')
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
    console.warn(`[Admin API] Request to ${endpoint} failed, falling back to mock:`, err.message)
    return null
  }
}

export const adminApi = {
  // Stats
  async getDashboardStats() {
    const res = await request('/admin/stats')
    return res?.data || mock.adminStats
  },

  // Farmers
  async getFarmers() {
    const res = await request('/admin/farmers')
    return res?.data || mock.farmersList
  },

  async updateFarmerStatus(farmerId, status) {
    const res = await request(`/admin/farmers/${farmerId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    return res?.data || { success: true }
  },

  // Outbreaks
  async getOutbreaks() {
    const res = await request('/admin/outbreaks')
    return res?.data || mock.diseaseOutbreaks
  },

  async createOutbreak(payload) {
    const res = await request('/admin/outbreaks', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return res?.data || { id: `OUT-${Date.now()}`, ...payload }
  },

  // AI Models
  async getModels() {
    const res = await request('/admin/models')
    return res?.data || mock.aiModels
  },

  // Market
  async getMarketCommodities() {
    const res = await request('/admin/market')
    return res?.data || mock.marketCommodities
  },

  async updateMarketPrice(id, mandiPrice, retailPrice) {
    const res = await request(`/admin/market/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ mandiPrice, retailPrice }),
    })
    return res?.data || { success: true }
  },

  // Sensors
  async getSensors() {
    const res = await request('/admin/sensors')
    return res?.data || mock.iotSensors
  },

  // Broadcasts
  async getBroadcasts() {
    const res = await request('/admin/broadcasts')
    return res?.data || mock.broadcastHistory
  },

  async sendBroadcast(payload) {
    const res = await request('/admin/broadcasts', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return res?.data || { id: `BC-${Date.now()}`, ...payload, sentDate: 'Just now', status: 'Sent' }
  },
}

export default adminApi
