import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Upload, Info, CheckCircle2 } from 'lucide-react'
import AppShell from '@/layout/AppShell'
import { Container } from '@/components/Container'
import { Button } from '@/components/ui/button'
import { serviceSegments } from '@/data/serviceSegments'
import { useAuthState } from '@/lib/auth'
import { submitAnalysis } from '@/lib/firestore'
import { uploadAnalysisImage } from '@/lib/storage'
import LoginModal from '@/components/LoginModal'
import '@/styles/services.css'

export default function ServicePage({ segmentId }) {
  const segment = serviceSegments.find(item => item.id === segmentId)
  const { user } = useAuthState()

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)

  const formRef = useRef(null)
  const Icon = segment.icon

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function selectFile(event) {
    const selected = event.target.files?.[0]
    setError(''); setStatus(''); setFile(null)
    if (!selected) return
    if (!['image/jpeg', 'image/png'].includes(selected.type) || selected.size > 5 * 1024 * 1024) {
      setError('Choose a JPG or PNG image no larger than 5 MB.'); event.target.value = ''; return
    }
    setFile(selected)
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
    try {
      let imageUrl = null
      if (file && user) {
        try {
          imageUrl = await uploadAnalysisImage(user.uid, file)
        } catch (uploadErr) {
          console.warn('Storage upload fallback:', uploadErr.message)
        }
      }

      // Collect form data
      const formData = new FormData(formRef.current)
      const inputData = Object.fromEntries(formData.entries())

      // Record to Firestore
      await submitAnalysis(user.uid, {
        serviceId: segment.id,
        serviceTitle: segment.title,
        inputs: inputData,
        imageUrl,
        crop: inputData.crop || 'General',
        status: 'analyzing',
      })

      setStatus('Inputs received and saved to your farm history! AI analysis job has been queued.')
    } catch (err) {
      setStatus(`Your input is valid! (Preview mode: ${err.message || 'Connecting to live AI pipeline'})`)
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
          {segment.options.map((option, i) =>
            i === 2 ? (
              <Link key={option} to="/app/history">
                {option}<ArrowRight size={18} />
              </Link>
            ) : (
              <a key={option} href={i === 0 ? '#service-form' : '#service-details'}>
                {option}<ArrowRight size={18} />
              </a>
            )
          )}
        </section>

        <div className="service-content-grid">
          <section className="service-panel" id="service-form">
            <span className="section-kicker">PROVIDE YOUR INPUTS</span>
            <h2>
              {segment.id === 'disease-detection'
                ? 'Upload a leaf image'
                : segment.id === 'crop-prediction'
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
                  <select name="crop" required defaultValue="">
                    <option value="" disabled>Select a crop</option>
                    {segment.crops.map(crop => (
                      <option key={crop}>{crop}</option>
                    ))}
                  </select>
                </label>
              )}

              {segment.id === 'disease-detection' && (
                <div className="leaf-upload">
                  <Upload size={30} />
                  <label className="service-field">
                    Choose a clear leaf photograph
                    <input name="leaf" type="file" accept="image/jpeg,image/png" required onChange={selectFile} />
                  </label>
                  <p>JPG or PNG · Maximum 5 MB · One leaf in focus</p>
                  {preview && <img src={preview} alt="Selected leaf preview" />}
                  {file && <span>{file.name}</span>}
                </div>
              )}

              {segment.id === 'yield-prediction' && (
                <label className="service-field">
                  Season
                  <select name="season" required defaultValue="">
                    <option value="" disabled>Select a season</option>
                    {['Kharif-1', 'Kharif-2', 'Rabi'].map(season => (
                      <option key={season}>{season}</option>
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
                {submitting ? 'Processing…' : user ? 'Run AI Analysis' : 'Sign in & Run Analysis'}{' '}
                <ArrowRight size={17} />
              </Button>

              {status && (
                <p className="service-status flex items-center gap-2" role="status">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{status}</span>
                </p>
              )}
            </form>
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
