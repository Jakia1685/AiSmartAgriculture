import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Upload, Info, CheckCircle2, History, Trash2, Sparkles, Loader2 } from 'lucide-react'
import AppShell from '@/layout/AppShell'
import { Container } from '@/components/Container'
import { Button } from '@/components/ui/button'
import { serviceSegments } from '@/data/serviceSegments'
import { useAuthState } from '@/lib/auth'
import { submitAnalysis, listenFarmerAnalyses, clearFarmerSectionAnalyses } from '@/lib/firestore'
import LoginModal from '@/components/LoginModal'
import '@/styles/services.css'

function compressImageToBase64(file, maxSize = 800, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let { width, height } = img
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = Math.round((height * maxSize) / width)
          width = maxSize
        } else {
          width = Math.round((width * maxSize) / height)
          height = maxSize
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      const comma = dataUrl.indexOf(',')
      resolve({
        base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
        dataUrl,
        mimeType: 'image/jpeg',
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read the selected image.'))
    }
    img.src = url
  })
}

export default function ServicePage({ segmentId }) {
  const segment = serviceSegments.find(item => item.id === segmentId)
  const { user } = useAuthState()

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [result, setResult] = useState(null)
  const [selectedCrop, setSelectedCrop] = useState('')
  const [selectedSeason, setSelectedSeason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [history, setHistory] = useState([])

  const formRef = useRef(null)
  const Icon = segment.icon

  useEffect(() => {
    setFile(null)
    setPreview('')
    setError('')
    setResult(null)
    setSelectedCrop('')
    setSelectedSeason('')
    setStatus('')
  }, [segmentId])

  useEffect(() => {
    if (user?.uid) {
      const unsub = listenFarmerAnalyses(
        user.uid,
        (items) => {
          setHistory(items.filter(i => i.serviceId === segmentId))
        },
        () => {
          // Fallback to localStorage if Firestore read fails
          try {
            const raw = localStorage.getItem('agrisense_prediction_history')
            const parsed = raw ? JSON.parse(raw) : []
            setHistory(Array.isArray(parsed) ? parsed.filter(i => i.serviceId === segmentId) : [])
          } catch {
            setHistory([])
          }
        }
      )
      return () => unsub()
    }

    try {
      const raw = localStorage.getItem('agrisense_prediction_history')
      const parsed = raw ? JSON.parse(raw) : []
      setHistory(Array.isArray(parsed) ? parsed.filter(i => i.serviceId === segmentId) : [])
    } catch {
      setHistory([])
    }
  }, [segmentId, user?.uid])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handleSelectedFile(selected) {
    setError(''); setStatus(''); setResult(null); setFile(null)
    if (!selected) return
    const validType =
      ['image/jpeg', 'image/png'].includes(selected.type) ||
      /\.(jpe?g|png)$/i.test(selected.name || '')
    if (!validType || selected.size > 5 * 1024 * 1024) {
      setError('Choose a JPG or PNG image no larger than 5 MB.')
      return false
    }
    setFile(selected)
    return true
  }

  function selectFile(event) {
    const selected = event.target.files?.[0]
    const ok = handleSelectedFile(selected)
    if (selected && !ok) {
      event.target.value = ''
    }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setStatus('')

    // Require login ONLY when user attempts to execute/submit the service
    if (!user) {
      setShowLoginModal(true)
      return
    }

    if (segment.id === 'disease-detection' && !file) {
      setError('Upload a leaf photograph to continue.')
      return
    }

    setSubmitting(true)
    setResult(null)
    try {
      // Collect form data without raw File objects (Firestore rejects File instances)
      const formData = new FormData(formRef.current)
      const inputData = {}
      for (const [k, v] of formData.entries()) {
        inputData[k] = v instanceof File ? v.name : v
      }

      // Call Gemini AI endpoint
      let endpoint = ''
      let aiPayload = {}
      let imageDataUrl = null
      if (segment.id === 'disease-detection') {
        endpoint = '/api/predict/disease'
        const compressed = await compressImageToBase64(file, 600, 0.75)
        imageDataUrl = compressed.dataUrl
        aiPayload = { crop: inputData.crop, imageBase64: compressed.base64, mimeType: compressed.mimeType }
      } else if (segment.id === 'crop-recommendation') {
        endpoint = '/api/predict/crop'
        aiPayload = {
          nitrogen: inputData.nitrogen,
          phosphorus: inputData.phosphorus,
          potassium: inputData.potassium,
          ph: inputData.ph,
          temperature: inputData.temperature,
          humidity: inputData.humidity,
          rainfall: inputData.rainfall,
        }
      } else {
        endpoint = '/api/predict/yield'
        aiPayload = {
          crop: inputData.crop,
          season: inputData.season,
          area: inputData.area,
          historicalYield: inputData.historicalYield,
          temperature: inputData.temperature,
          rainfall: inputData.rainfall,
        }
      }

      const aiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aiPayload),
      })
      const aiData = await aiRes.json().catch(() => ({}))
      if (!aiRes.ok) {
        throw new Error(aiData.error || `AI prediction failed (${aiRes.status}). Make sure the AI server is running (npm run server).`)
      }
      setResult(aiData)

      const headline =
        segment.id === 'disease-detection'
          ? aiData.disease
          : segment.id === 'crop-recommendation'
          ? aiData.recommendedCrop
          : `${aiData.estimatedYieldTonnes} tonnes (${aiData.yieldPerHectare} t/ha)`

      const inputsSummary = Object.entries(inputData).map(([k, v]) => `${k}: ${v}`).join(' · ')

      // Save permanently to Firestore (including compressed imageDataUrl)
      await submitAnalysis(user.uid, {
        serviceId: segment.id,
        serviceTitle: segment.shortTitle,
        userName: user.displayName || user.email || 'Farmer',
        userEmail: user.email || '',
        inputs: inputData,
        inputsSummary,
        imageDataUrl,
        crop: inputData.crop || 'General',
        result: aiData,
        headline: headline || segment.shortTitle,
        confidence: aiData.confidence ?? null,
        summary: aiData.summary || '',
        recommendations: aiData.recommendations || [],
        status: 'completed',
      })

      const entry = {
        id: `${Date.now()}`,
        serviceId: segment.id,
        serviceTitle: segment.shortTitle,
        headline: headline || segment.shortTitle,
        confidence: aiData.confidence ?? null,
        summary: aiData.summary || '',
        imageDataUrl,
        inputsSummary,
        createdAt: new Date().toISOString(),
      }
      try {
        const raw = localStorage.getItem('agrisense_prediction_history')
        const prev = raw ? JSON.parse(raw) : []
        const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 60)
        localStorage.setItem('agrisense_prediction_history', JSON.stringify(next))
      } catch {}

      setStatus('Analysis completed and saved permanently to Firestore!')
    } catch (err) {
      setError(err.message || 'Could not complete analysis. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell>
      <Container className="service-container">
        <Link className="back-link" to="/app">
          <ArrowLeft size={17} /> Back to dashboard
        </Link>

        <header className="service-header">
          <span className="service-icon"><Icon size={30} /></span>
          <span className="section-kicker">SERVICE {segment.number} / {segment.eyebrow}</span>
          <h1>{segment.title}</h1>
          <p>{segment.description}</p>
        </header>

        <section aria-label="Service options" className="service-options">
          {segment.options.map((option, i) => (
            <a key={option} href={i === 0 ? '#service-form' : '#service-history'}>
              {option}<ArrowRight size={18} />
            </a>
          ))}
        </section>

        <div className="service-content-grid">
          <section className="service-panel" id="service-form">
            <span className="section-kicker">PROVIDE YOUR INPUTS</span>
            <h2>
              {segment.id === 'disease-detection'
                ? 'Upload a leaf image'
                : segment.id === 'crop-recommendation'
                ? 'Soil & weather measurements'
                : 'Harvest & seasonal information'}
            </h2>
            <p className="form-description">
              You can freely inspect all required measurements below. Sign in is only needed when you run the diagnostic.
            </p>

            <form ref={formRef} onSubmit={submit} onChange={() => setStatus('')}>
              {segment.crops && (
                <label className="service-field">
                  {segment.id === 'disease-detection' ? 'Plant type' : 'Crop'}
                  <select
                    name="crop"
                    required
                    value={selectedCrop}
                    onChange={(e) => {
                      setSelectedCrop(e.target.value)
                      setSelectedSeason('')
                    }}
                  >
                    <option value="" disabled>Select a crop</option>
                    {segment.crops.map(crop => (
                      <option key={crop} value={crop}>{crop}</option>
                    ))}
                  </select>
                </label>
              )}

              {segment.id === 'disease-detection' && (
                <div
                  className="leaf-upload"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleSelectedFile(e.dataTransfer.files?.[0])
                  }}
                >
                  <Upload size={30} />
                  <label className="service-field">
                    Choose a clear leaf photograph
                    <input name="leaf" type="file" accept=".jpg,.jpeg,.png" required={!file} onChange={selectFile} />
                  </label>
                  <p>JPG or PNG · Maximum 5 MB · Drag &amp; drop or click to browse</p>
                  {preview && <img src={preview} alt="Selected leaf preview" />}
                  {file && <span>{file.name}</span>}
                </div>
              )}

              {segment.id === 'yield-prediction' && (
                <label className="service-field">
                  Season
                  <select
                    name="season"
                    required
                    value={selectedSeason}
                    onChange={(e) => setSelectedSeason(e.target.value)}
                    disabled={!selectedCrop}
                  >
                    <option value="" disabled>
                      {selectedCrop ? `Select a ${selectedCrop} season` : 'Select a crop first'}
                    </option>
                    {(segment.seasonsByCrop?.[selectedCrop] || []).map(season => (
                      <option key={season} value={season}>{season}</option>
                    ))}
                  </select>
                </label>
              )}

              <div className="measurement-grid">
                {segment.fields?.map(([name, label, unit, min, max]) => (
                  <label className="service-field" key={name}>
                    {label}
                    <span className="field-unit">{unit}</span>
                    <input type="number" name={name} min={min} max={max} step="any" required placeholder="Enter value" />
                  </label>
                ))}
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <><Loader2 size={17} className="animate-spin" /> Analyzing with AI…</> : <><Sparkles size={17} /> {user ? 'Run AI Analysis' : 'Sign in & Run Analysis'}</>}
              </Button>

              {result && (
                <div className="mt-6 rounded-2xl border border-primary/25 bg-secondary-container/25 p-5 space-y-3" role="status">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                        <CheckCircle2 size={14} /> AI Result
                      </span>
                      <h3 className="text-xl font-bold text-on-surface mt-1">
                        {segment.id === 'disease-detection' && result.disease}
                        {segment.id === 'crop-recommendation' && result.recommendedCrop}
                        {segment.id === 'yield-prediction' && `${result.estimatedYieldTonnes} tonnes (${result.yieldPerHectare} t/ha)`}
                      </h3>
                    </div>
                    {typeof result.confidence === 'number' && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary text-primary-foreground">
                        {result.confidence}% confidence
                      </span>
                    )}
                  </div>
                  {result.summary && <p className="text-sm text-on-surface-variant leading-relaxed">{result.summary}</p>}
                  {Array.isArray(result.alternatives) && result.alternatives.length > 0 && (
                    <p className="text-sm text-on-surface"><strong>Alternative crops:</strong> {result.alternatives.join(', ')}</p>
                  )}
                  {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
                    <ul className="space-y-1 text-sm text-on-surface pt-2 border-t border-outline-variant/60">
                      {result.recommendations.map(tip => (
                        <li key={tip} className="flex items-start gap-2">
                          <span className="text-primary font-bold">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {status && (
                <p className="service-status flex items-center gap-2" role="status">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{status}</span>
                </p>
              )}
            </form>

            <div id="service-history" className="mt-8 pt-6 border-t border-outline-variant">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="text-lg font-semibold text-on-surface flex items-center gap-2">
                  <History size={18} className="text-primary" />
                  {segment.shortTitle} History ({history.length})
                </h3>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (user?.uid) {
                        try {
                          await clearFarmerSectionAnalyses(user.uid, segment.id)
                        } catch {}
                      }
                      try {
                        const raw = localStorage.getItem('agrisense_prediction_history')
                        const prev = raw ? JSON.parse(raw) : []
                        const remaining = Array.isArray(prev) ? prev.filter(i => i.serviceId !== segment.id) : []
                        localStorage.setItem('agrisense_prediction_history', JSON.stringify(remaining))
                      } catch {}
                      setHistory([])
                    }}
                    className="text-xs font-semibold text-on-surface-variant hover:text-error flex items-center gap-1"
                  >
                    <Trash2 size={14} /> Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-on-surface-variant">
                  No {segment.shortTitle.toLowerCase()} history yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {history.map(item => {
                    const ts = item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt)
                    return (
                      <div key={item.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 flex gap-3 items-start">
                        {item.imageDataUrl && (
                          <img
                            src={item.imageDataUrl}
                            alt={item.headline}
                            className="w-14 h-14 rounded-lg object-cover shrink-0 border border-outline-variant"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <p className="font-semibold text-on-surface">{item.headline}</p>
                            <div className="flex items-center gap-2">
                              {typeof item.confidence === 'number' && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                  {item.confidence}%
                                </span>
                              )}
                              <span className="text-xs text-on-surface-variant">
                                {Number.isNaN(ts.getTime()) ? '' : ts.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          {item.inputsSummary && <p className="text-xs text-on-surface-variant">{item.inputsSummary}</p>}
                          {item.summary && <p className="text-sm text-on-surface-variant leading-relaxed">{item.summary}</p>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          <aside className="service-aside" id="service-details">
            <section className="service-panel">
              <span className="section-kicker">HOW THIS SERVICE WORKS</span>
              <h2>From input to insight</h2>
              <p>{segment.detail}</p>
              <h3>Required inputs</h3>
              <p>{segment.input}</p>
              <h3>Planned result</h3>
              <p>{segment.output}</p>
            </section>

            <section className="service-info">
              <Info size={22} />
              <div>
                <h3>Open Preview</h3>
                <p>
                  Farmers can explore all calculations and guides freely without an account. Only saving your results and tailored crop alerts require logging in.
                </p>
                <Link to="/project-summary">Read the project summary <ArrowRight size={16} /></Link>
              </div>
            </section>
          </aside>
        </div>
      </Container>

      {/* Login modal shown only when service is requested */}
      <LoginModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        reason="Please sign in to analyze your crops and save results to your farm profile."
        onSuccess={() => {
          // Once logged in, trigger submit again or inform user
          setStatus('Signed in! Click "Run AI Analysis" to proceed.')
        }}
      />
    </AppShell>
  )
}
