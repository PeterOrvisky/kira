import React, { useState } from 'react'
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
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow p-8">
        <h1 className="text-3xl font-bold mb-8">Create Reservation</h1>
        <p className="text-gray-600 mb-6">
          Vybrana technologia: <strong>{technology}</strong>
        </p>

        {/* Progress Indicator */}
        <div className="mb-8 flex justify-between">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 text-center pb-2 border-b-2 ${
              step >= s ? 'border-blue-600 text-blue-600' : 'border-gray-300 text-gray-600'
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
                <label className="block font-bold mb-2">Number of Participants</label>
                <input
                  type="number"
                  name="numberOfParticipants"
                  value={formData.numberOfParticipants}
                  onChange={handleTextChange}
                  required
                  min="1"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold mb-2">Reservation Length (days)</label>
                <input
                  type="number"
                  name="reservationDays"
                  value={formData.reservationDays}
                  onChange={handleTextChange}
                  required
                  min="1"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <p className="text-sm text-gray-600 mt-2">
                  Minimum je 1 den (vynimka), preferovane su 2+ dnove akcie.
                </p>
                {oneDayException && (
                  <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 mt-2">
                    Jednodenna rezervacia je povolena, ale berie sa ako vynimka.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold mb-2">Event Type</label>
                <select
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleTextChange}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="school">School workshop</option>
                  <option value="public">Public / festival event</option>
                </select>
                {isPublicEvent && (
                  <p className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded p-2 mt-2">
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
                <label className="block font-bold mb-2">Purpose of Visit</label>
                <textarea
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleTextChange}
                  required
                  rows={4}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold mb-2">Requested First-Day Arrival</label>
                <input
                  type="time"
                  name="requestedArrivalTime"
                  value={formData.requestedArrivalTime}
                  onChange={handleTextChange}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <p className="text-sm text-gray-600 mt-2">Predpokladany prichod je od 10:00.</p>
              </div>

              <div className="flex items-start gap-3 rounded border border-gray-200 bg-gray-50 p-3">
                <input
                  id="withinTtsk"
                  type="checkbox"
                  name="withinTtsk"
                  checked={formData.withinTtsk}
                  onChange={handleCheckboxChange}
                  className="mt-1"
                />
                <label htmlFor="withinTtsk" className="text-sm text-gray-700">
                  Potvrdzujem, ze vyjazd je v ramci TTSK.
                </label>
              </div>

              <div>
                <label className="block font-bold mb-2">Additional Notes</label>
                <textarea
                  name="additionalNotes"
                  value={formData.additionalNotes}
                  onChange={handleTextChange}
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold mb-2">Material Requirements</label>
                <textarea
                  name="materialRequirements"
                  value={formData.materialRequirements}
                  onChange={handleTextChange}
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <p className="text-sm text-gray-600 mt-2">Priprava techniky je planovana do 1 hodiny (zvycajne cez vikend).</p>
              </div>
            </>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-4 bg-gray-50 p-4 rounded">
              <h3 className="font-bold text-lg mb-4">Review Your Reservation</h3>
              <p><strong>Technology:</strong> {technology}</p>
              <p><strong>Participants:</strong> {formData.numberOfParticipants}</p>
              <p><strong>Reservation Length:</strong> {formData.reservationDays} day(s)</p>
              <p><strong>Event Type:</strong> {formData.eventType === 'school' ? 'School workshop' : 'Public / festival event'}</p>
              <p><strong>First-day Arrival:</strong> {formData.requestedArrivalTime}</p>
              <p><strong>Region:</strong> {formData.withinTtsk ? 'TTSK' : 'Outside TTSK'}</p>
              <p><strong>Purpose:</strong> {formData.purpose}</p>

              {isPublicEvent && (
                <p className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded p-2">
                  Poznamka pre verejnost: VR/AR moze byt interaktivne, ostatne technologie su typicky prezentacne.
                </p>
              )}

              <p className="text-sm text-gray-600 mt-4">Click Submit to send your reservation for admin approval.</p>
            </div>
          )}

          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-4 justify-between">
            <button
              type="button"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
              className="px-6 py-2 border rounded-lg disabled:opacity-50"
            >
              Back
            </button>
            
            {step < 3 ? (
              <button
                type="button"
                onClick={goToNextStep}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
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
