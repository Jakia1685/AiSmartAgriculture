import { useState } from 'react'
import { Settings, Shield, Bell, Globe, Database, Key, Save, ChevronRight } from 'lucide-react'
import Card, { CardBody } from '@/components/Card'
import Button from '@/components/Button'
import Badge from '@/components/Badge'

function SettingRow({ label, description, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-100 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        {description && <p className="text-xs text-gray-400 mt-0.5">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Toggle2({ enabled, onChange }) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={`w-11 h-6 rounded-full relative transition-colors duration-200 ${enabled ? 'bg-primary' : 'bg-gray-200'}`}
    >
      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${enabled ? 'translate-x-5' : ''}`} />
    </button>
  )
}

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    emailAlerts: true,
    smsAlerts: true,
    pushNotifications: true,
    autoQuarantine: false,
    maintenanceMode: false,
    debugMode: false,
    apiRateLimit: '500',
    defaultLanguage: 'Bengali',
    timezone: 'Asia/Dhaka',
    maxUploadMB: '10',
    sessionTimeout: '30',
    twoFA: true,
  })
  const [saved, setSaved] = useState(false)

  function toggle(key) {
    setSettings(s => ({ ...s, [key]: !s[key] }))
  }

  function set(key, val) {
    setSettings(s => ({ ...s, [key]: val }))
  }

  function handleSave() {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Notifications */}
      <Card title="Notifications & Alerts">
        <CardBody className="py-0">
          <SettingRow label="Email Alerts" description="Receive admin digests and system alerts via email">
            <Toggle2 enabled={settings.emailAlerts} onChange={() => toggle('emailAlerts')} />
          </SettingRow>
          <SettingRow label="SMS Alerts" description="Critical system events sent via SMS">
            <Toggle2 enabled={settings.smsAlerts} onChange={() => toggle('smsAlerts')} />
          </SettingRow>
          <SettingRow label="Push Notifications" description="Browser and mobile push for real-time events">
            <Toggle2 enabled={settings.pushNotifications} onChange={() => toggle('pushNotifications')} />
          </SettingRow>
          <SettingRow label="Auto-Quarantine on Critical Outbreak" description="Automatically lock down affected district data on Critical severity">
            <Toggle2 enabled={settings.autoQuarantine} onChange={() => toggle('autoQuarantine')} />
          </SettingRow>
        </CardBody>
      </Card>

      {/* Platform */}
      <Card title="Platform Configuration">
        <CardBody className="py-0">
          <SettingRow label="Default Language" description="Default language for farmer communications">
            <select
              value={settings.defaultLanguage}
              onChange={e => set('defaultLanguage', e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-primary"
            >
              <option>Bengali</option>
              <option>English</option>
              <option>Hindi</option>
            </select>
          </SettingRow>
          <SettingRow label="Server Timezone" description="Used for all timestamps and scheduled tasks">
            <select
              value={settings.timezone}
              onChange={e => set('timezone', e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-primary"
            >
              <option>Asia/Dhaka</option>
              <option>Asia/Kolkata</option>
              <option>UTC</option>
            </select>
          </SettingRow>
          <SettingRow label="Max Upload Size (MB)" description="Maximum file size for image analysis uploads">
            <input
              type="number"
              value={settings.maxUploadMB}
              onChange={e => set('maxUploadMB', e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-primary w-20"
            />
          </SettingRow>
          <SettingRow label="API Rate Limit (req/min)" description="Per-user API rate limit for the AI engine">
            <input
              type="number"
              value={settings.apiRateLimit}
              onChange={e => set('apiRateLimit', e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-primary w-20"
            />
          </SettingRow>
          <SettingRow label="Session Timeout (min)" description="Automatically log out inactive admin users">
            <input
              type="number"
              value={settings.sessionTimeout}
              onChange={e => set('sessionTimeout', e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-primary w-20"
            />
          </SettingRow>
        </CardBody>
      </Card>

      {/* Security */}
      <Card title="Security">
        <CardBody className="py-0">
          <SettingRow label="Two-Factor Authentication" description="Require TOTP 2FA for all admin logins">
            <Toggle2 enabled={settings.twoFA} onChange={() => toggle('twoFA')} />
          </SettingRow>
          <SettingRow label="Maintenance Mode" description="Take the platform offline for maintenance (farmers see a notice)">
            <div className="flex items-center gap-3">
              {settings.maintenanceMode && <Badge variant="warning">ACTIVE</Badge>}
              <Toggle2 enabled={settings.maintenanceMode} onChange={() => toggle('maintenanceMode')} />
            </div>
          </SettingRow>
          <SettingRow label="Debug Mode" description="Enable verbose API logging (disable in production)">
            <div className="flex items-center gap-3">
              {settings.debugMode && <Badge variant="danger">ON</Badge>}
              <Toggle2 enabled={settings.debugMode} onChange={() => toggle('debugMode')} />
            </div>
          </SettingRow>
        </CardBody>
      </Card>

      {/* System Info */}
      <Card title="System Information">
        <CardBody>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Platform Version', value: 'AgriSense v2.4.1' },
              { label: 'API Version', value: 'v1.8.3' },
              { label: 'AI Engine', value: 'AgriML Runtime v3.2' },
              { label: 'Database', value: 'PostgreSQL 16.2' },
              { label: 'Node Version', value: 'v20 LTS' },
              { label: 'Uptime', value: '99.94% (30d)' },
            ].map(([label, value]) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-sm font-semibold text-gray-800 font-mono mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Save button */}
      <div className="flex gap-3">
        <Button onClick={handleSave} className="flex-shrink-0">
          <Save size={14} />
          {saved ? 'Settings Saved!' : 'Save Settings'}
        </Button>
        <Button variant="outline">Reset to Defaults</Button>
      </div>
    </div>
  )
}
