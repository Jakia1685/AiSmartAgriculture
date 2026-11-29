/**
 * Admin Accounts Configuration
 * ---------------------------------------------------------
 * Hardcoded admin account for the frontend demo.
 * Replace this with real API calls when the backend is ready.
 *
 * Roles:
 *   super_admin   — Full access to every section
 *   agronomist    — Outbreaks, AI Models, Broadcasts (read Market/Sensors)
 *   data_operator — Market prices & IoT Sensors (read-only elsewhere)
 */

export const ADMIN_ACCOUNTS = [
  {
    email: 'sultanatana685@gmail.com',
    password: '00000000',
    name: 'Super Admin',
    initials: 'SA',
    role: 'super_admin',
    roleLabel: 'Super Admin',
    avatar_color: '#0d631b',
  },
]

/**
 * Which nav items each role can SEE.
 * Super Admin gets everything automatically.
 */
export const ROLE_NAV_ACCESS = {
  super_admin: ['/', 'farmers', 'outbreaks', 'models', 'market', 'sensors', 'broadcasts', 'settings'],
  agronomist:  ['/', 'outbreaks', 'models', 'broadcasts', 'market', 'sensors'],
  data_operator: ['/', 'market', 'sensors'],
}

/**
 * Which nav items each role can EDIT (vs read-only).
 */
export const ROLE_WRITE_ACCESS = {
  super_admin:   ['farmers', 'outbreaks', 'models', 'market', 'sensors', 'broadcasts', 'settings'],
  agronomist:    ['outbreaks', 'broadcasts'],
  data_operator: ['market', 'sensors'],
}

/** Utility: find account by email+password */
export function authenticate(email, password) {
  return ADMIN_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === email.toLowerCase() && a.password === password
  ) || null
}

/** Utility: get the current logged-in admin from localStorage */
export function getCurrentAdmin() {
  try {
    const raw = localStorage.getItem('agrisense_admin_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Utility: check if current user can write to a section */
export function canWrite(section) {
  const user = getCurrentAdmin()
  if (!user) return false
  return ROLE_WRITE_ACCESS[user.role]?.includes(section) ?? false
}
