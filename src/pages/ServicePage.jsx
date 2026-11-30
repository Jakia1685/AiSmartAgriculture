import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Upload, Info, Sparkles, Loader2, CheckCircle2 } from 'lucide-react'
import AppShell from '@/layout/AppShell'
import { Container } from '@/components/Container'
import { Button } from '@/components/ui/button'
import { serviceSegments } from '@/data/serviceSegments'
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
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const formRef = useRef(null)
  const Icon = segment.icon

  useEffect(() => {
    setFile(null)
    setPreview('')
    setError('')
    setResult(null)
    setLoading(false)
  }, [segmentId])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function selectFile(event) {
    const selected = event.target.files?.[0]
    setError(''); setResult(null); setFile(null)
    if (!selected) return
    if (!['image/jpeg', 'image/png'].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
      setError('Choose a JPG or PNG image no larger than 5 MB.'); event.target.value = ''; return
    }
    setFile(selected)
  }

  async function submit(event) {
    event.preventDefault()
    if (segment.id === 'disease-detection' && !file) {
      setError('Upload a leaf photograph to continue.')
      return
    }

    const formData = new FormData(event.currentTarget)
    setError('')
    setResult(null)
    setLoading(true)

    try {
      let endpoint = ''
      let payload = {}

      if (segment.id === 'disease-detection') {
        endpoint = '/api/predict/disease'
        const { base64, mimeType } = await compressImageToBase64(file)
        payload = {
          crop: formData.get('crop'),
          imageBase64: base64,
          mimeType,
        }
      } else if (segment.id === 'crop-prediction') {
        endpoint = '/api/predict/crop'
        payload = {
          nitrogen: formData.get('nitrogen'),
          phosphorus: formData.get('phosphorus'),
          potassium: formData.get('potassium'),
          ph: formData.get('ph'),
          temperature: formData.get('temperature'),
          humidity: formData.get('humidity'),
          rainfall: formData.get('rainfall'),
        }
      } else {
        endpoint = '/api/predict/yield'
        payload = {
          crop: formData.get('crop'),
          season: formData.get('season'),
          area: formData.get('area'),
          historicalYield: formData.get('historicalYield'),
          temperature: formData.get('temperature'),
          rainfall: formData.get('rainfall'),
        }
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'AI prediction failed. Make sure the AI server is running.')
      }
      setResult(data)
    } catch (err) {
      setError(err.message || 'Could not reach the AI server. Run "npm run server" in a terminal.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell><><Container className="service-container">
      <Link className="back-link" to="/app"><ArrowLeft size={17} /> Back to dashboard</Link>
      <header className="service-header"><span className="service-icon"><Icon size={30} /></span><span className="section-kicker">SERVICE {segment.number} / {segment.eyebrow}</span><h1>{segment.title}</h1><p>{segment.description}</p></header>
      <section aria-label="Service options" className="service-options">{segment.options.map((option, i) => i === 2 ? <Link key={option} to="/app/history">{option}<ArrowRight size={18} /></Link> : <a key={option} href={i === 0 ? '#service-form' : '#service-details'}>{option}<ArrowRight size={18} /></a>)}</section>
      <div className="service-content-grid">
        <section className="service-panel" id="service-form"><span className="section-kicker">PROVIDE YOUR INPUTS</span><h2>{segment.id === 'disease-detection' ? 'Upload a leaf image' : segment.id === 'crop-prediction' ? 'Soil & weather measurements' : 'Harvest & seasonal information'}</h2><p className="form-description">All fields are required. Use measurements from the same farm and period.</p>
          <form ref={formRef} onSubmit={submit} onChange={() => setResult(null)}>
            {segment.crops && <label className="service-field">{segment.id === 'disease-detection' ? 'Plant type' : 'Crop'}<select name="crop" required defaultValue=""><option value="" disabled>Select a crop</option>{segment.crops.map(crop => <option key={crop}>{crop}</option>)}</select></label>}
            {segment.id === 'disease-detection' && <div className="leaf-upload"><Upload size={30} /><label className="service-field">Choose a clear leaf photograph<input name="leaf" type="file" accept="image/jpeg,image/png" required onChange={selectFile} /></label><p>JPG or PNG · Maximum 5 MB · One leaf in focus</p>{preview && <img src={preview} alt="Selected leaf preview" />}{file && <span>{file.name}</span>}</div>}
            {segment.id === 'yield-prediction' && <label className="service-field">Season<select name="season" required defaultValue=""><option value="" disabled>Select a season</option>{['Kharif-1', 'Kharif-2', 'Rabi'].map(season => <option key={season}>{season}</option>)}</select></label>}
            <div className="measurement-grid">{segment.fields?.map(([name, label, unit, min, max]) => <label className="service-field" key={name}>{label}<span className="field-unit">{unit}</span><input type="number" name={name} min={min} max={max} step="any" required placeholder="Enter value" /></label>)}</div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 size={17} className="animate-spin" /> Analyzing with AI…</> : <><Sparkles size={17} /> Run AI {segment.shortTitle}</>}
            </Button>

            {result && (
              <div className="mt-6 rounded-2xl border border-primary/25 bg-secondary-container/25 p-5 space-y-4" role="status">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <CheckCircle2 size={14} /> AI Result
                    </span>
                    <h3 className="text-xl font-bold text-on-surface mt-1">
                      {segment.id === 'disease-detection' && result.disease}
                      {segment.id === 'crop-prediction' && result.recommendedCrop}
                      {segment.id === 'yield-prediction' && `${result.estimatedYieldTonnes} tonnes (${result.yieldPerHectare} t/ha)`}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {result.severity && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface text-on-surface border border-outline-variant">
                        Severity: {result.severity}
                      </span>
                    )}
                    {result.errorMargin && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface text-on-surface border border-outline-variant">
                        Margin: {result.errorMargin}
                      </span>
                    )}
                    {typeof result.confidence === 'number' && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary text-primary-foreground">
                        {result.confidence}% confidence
                      </span>
                    )}
                  </div>
                </div>

                {result.summary && <p className="text-sm text-on-surface-variant leading-relaxed">{result.summary}</p>}

                {Array.isArray(result.alternatives) && result.alternatives.length > 0 && (
                  <p className="text-sm text-on-surface">
                    <strong>Alternative crops:</strong> {result.alternatives.join(', ')}
                  </p>
                )}

                {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-outline-variant/60">
                    <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Recommended Actions</p>
                    <ul className="space-y-1 text-sm text-on-surface">
                      {result.recommendations.map((tip) => (
                        <li key={tip} className="flex items-start gap-2">
                          <span className="text-primary font-bold">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </form>
        </section>
        <aside className="service-aside" id="service-details"><section className="service-panel"><span className="section-kicker">HOW THIS SERVICE WORKS</span><h2>From input to insight</h2><p>{segment.detail}</p><h3>Required inputs</h3><p>{segment.input}</p><h3>Planned result</h3><p>{segment.output}</p></section><section className="service-info"><Info size={22} /><div><h3>Gemini AI Prototype</h3><p>Currently powered by Gemini 3.8 Flash via the local API server for live disease detection, crop recommendation, and yield estimation.</p><Link to="/project-summary">Read the project summary <ArrowRight size={16} /></Link></div></section></aside>
      </div>
    </Container></></AppShell>
  )
}
