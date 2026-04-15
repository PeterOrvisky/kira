import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import apiClient from '@services/api'

type EventType = 'school' | 'public'

interface WizardFormData {
  numberOfParticipants: string
  reservationDays: string
  eventType: EventType
  requestedArrivalTime: string
  withinTtsk: boolean
  purpose: string
  additionalNotes: string
  materialRequirements: string
}

export default function ReservationWizardPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const slotId = searchParams.get('slotId')
  const technology = searchParams.get('technology') || 'Selected technology'
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<WizardFormData>({
    numberOfParticipants: '',
    reservationDays: '2',
    eventType: 'school',
    requestedArrivalTime: '10:00',
    withinTtsk: true,
    purpose: '',
    additionalNotes: '',
    materialRequirements: ''
  })

  const handleTextChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setError(null)
  }

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target
    setFormData((prev) => ({ ...prev, [name]: checked }))
    setError(null)
  }

  const validateCurrentStep = () => {
    if (step === 1) {
      const participants = Number(formData.numberOfParticipants)
      const reservationDays = Number(formData.reservationDays)

      if (!Number.isInteger(participants) || participants < 1) {
        setError('Zadaj platny pocet ucastnikov (minimalne 1).')
        return false
      }

      if (!Number.isInteger(reservationDays) || reservationDays < 1) {
        setError('Dlzka rezervacie musi byt aspon 1 den.')
        return false
      }
    }

    if (step === 2) {
      if (!formData.purpose.trim()) {
        setError('Dopln ucel navstevy.')
        return false
      }

      if (!formData.withinTtsk) {
        setError('Aktualne je mozne rezervovat vyjazd len v ramci TTSK.')
        return false
      }

      const timePattern = /^([01]?\d|2[0-3]):([0-5]\d)$/
      if (!timePattern.test(formData.requestedArrivalTime)) {
        setError('Cas prichodu musi byt vo formate HH:mm.')
        return false
      }

      const hour = parseInt(formData.requestedArrivalTime.split(':')[0], 10)
      if (hour < 10) {
        setError('Predpokladany prichod je od 10:00.')
        return false
      }
    }

    setError(null)
    return true
  }

  const goToNextStep = () => {
    if (!validateCurrentStep()) {
      return
    }

    setStep((prev) => Math.min(3, prev + 1))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateCurrentStep()) {
      return
    }

    if (!slotId) {
      setError('Chyba slotId. Vrat sa do kalendara a vyber termin znovu.')
      return
    }

    setLoading(true)

    try {
      const response = await apiClient.post(`/api/calendar/${slotId}/book`, {
        numberOfParticipants: parseInt(formData.numberOfParticipants, 10),
        reservationDays: parseInt(formData.reservationDays, 10),
        eventType: formData.eventType,
        requestedArrivalTime: formData.requestedArrivalTime,
        withinTtsk: formData.withinTtsk,
        purpose: formData.purpose,
        additionalNotes: formData.additionalNotes,
        materialRequirements: formData.materialRequirements
      })

      navigate('/profile', {
        state: {
          success: true,
          bookingMessage: response.data?.message,
          bookingWarnings: response.data?.warnings || []
        }
      })
    } catch (error: any) {
      setError(error?.response?.data?.message || 'Rezervacia zlyhala. Skus to prosim znova.')
    } finally {
      setLoading(false)
    }
  }

  const oneDayException = formData.reservationDays === '1'
  const isPublicEvent = formData.eventType === 'public'

  return (
    <div className="mx-auto max-w-4xl">
      <div className="kira-panel p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Reservation wizard</p>
          <h1 className="text-4xl font-bold text-slate-950">Create Reservation</h1>
          <p className="text-slate-600">
          Vybrana technologia: <strong>{technology}</strong>
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8 mt-8 flex justify-between gap-3">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 rounded-full border px-4 py-2 text-center text-sm font-semibold ${
              step >= s ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}>
              Step {s}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Participants */}
          {step === 1 && (
            <>
              <div>
                <label className="kira-label mb-2">Number of Participants</label>
                <input
                  type="number"
                  name="numberOfParticipants"
                  value={formData.numberOfParticipants}
                  onChange={handleTextChange}
                  required
                  min="1"
                  className="kira-input"
                />
              </div>

              <div>
                <label className="kira-label mb-2">Reservation Length (days)</label>
                <input
                  type="number"
                  name="reservationDays"
                  value={formData.reservationDays}
                  onChange={handleTextChange}
                  required
                  min="1"
                  className="kira-input"
                />
                <p className="kira-help mt-2">
                  Minimum je 1 den (vynimka), preferovane su 2+ dnove akcie.
                </p>
                {oneDayException && (
                  <p className="kira-alert-info mt-2">
                    Jednodenna rezervacia je povolena, ale berie sa ako vynimka.
                  </p>
                )}
              </div>

              <div>
                <label className="kira-label mb-2">Event Type</label>
                <select
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleTextChange}
                  className="kira-select"
                >
                  <option value="school">School workshop</option>
                  <option value="public">Public / festival event</option>
                </select>
                {isPublicEvent && (
                  <p className="kira-alert-info mt-2">
                    Pri verejnych podujatiach je interaktivny kontakt urceny najma pre VR/AR.
                    Ostatne technologie su vacsinou v prezentacnom rezime.
                  </p>
                )}
              </div>
            </>
          )}

          {/* Step 2: Purpose & Notes */}
          {step === 2 && (
            <>
              <div>
                <label className="kira-label mb-2">Purpose of Visit</label>
                <textarea
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleTextChange}
                  required
                  rows={4}
                  className="kira-textarea"
                />
              </div>

              <div>
                <label className="kira-label mb-2">Requested First-Day Arrival</label>
                <input
                  type="time"
                  name="requestedArrivalTime"
                  value={formData.requestedArrivalTime}
                  onChange={handleTextChange}
                  className="kira-input"
                />
                <p className="kira-help mt-2">Predpokladany prichod je od 10:00.</p>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <input
                  id="withinTtsk"
                  type="checkbox"
                  name="withinTtsk"
                  checked={formData.withinTtsk}
                  onChange={handleCheckboxChange}
                  className="mt-1"
                />
                <label htmlFor="withinTtsk" className="text-sm text-slate-700">
                  Potvrdzujem, ze vyjazd je v ramci TTSK.
                </label>
              </div>

              <div>
                <label className="kira-label mb-2">Additional Notes</label>
                <textarea
                  name="additionalNotes"
                  value={formData.additionalNotes}
                  onChange={handleTextChange}
                  rows={3}
                  className="kira-textarea"
                />
              </div>

              <div>
                <label className="kira-label mb-2">Material Requirements</label>
                <textarea
                  name="materialRequirements"
                  value={formData.materialRequirements}
                  onChange={handleTextChange}
                  rows={3}
                  className="kira-textarea"
                />
                <p className="kira-help mt-2">Priprava techniky je planovana do 1 hodiny (zvycajne cez vikend).</p>
              </div>
            </>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-4 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-2xl font-bold text-slate-950">Review Your Reservation</h3>
              <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                <p><strong>Technology:</strong> {technology}</p>
                <p><strong>Participants:</strong> {formData.numberOfParticipants}</p>
                <p><strong>Reservation Length:</strong> {formData.reservationDays} day(s)</p>
                <p><strong>Event Type:</strong> {formData.eventType === 'school' ? 'School workshop' : 'Public / festival event'}</p>
                <p><strong>First-day Arrival:</strong> {formData.requestedArrivalTime}</p>
                <p><strong>Region:</strong> {formData.withinTtsk ? 'TTSK' : 'Outside TTSK'}</p>
              </div>
              <p className="text-sm text-slate-700"><strong>Purpose:</strong> {formData.purpose}</p>

              {isPublicEvent && (
                <p className="kira-alert-info">
                  Poznamka pre verejnost: VR/AR moze byt interaktivne, ostatne technologie su typicky prezentacne.
                </p>
              )}

              <p className="kira-help mt-4">Click Submit to send your reservation for admin approval.</p>
            </div>
          )}

          {error && (
            <div className="kira-alert-error text-sm">
              {error}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-4 justify-between">
            <button
              type="button"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
              className="kira-btn-secondary px-6 py-2"
            >
              Back
            </button>
            
            {step < 3 ? (
              <button
                type="button"
                onClick={goToNextStep}
                className="kira-btn-primary px-6 py-2"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="kira-btn-primary bg-emerald-600 px-6 py-2 hover:bg-emerald-700"
              >
                {loading ? 'Submitting...' : 'Submit Reservation'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
