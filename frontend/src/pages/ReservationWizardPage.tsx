import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import apiClient from '@services/api'

type EventType = 'school' | 'public'

interface WizardFormData {
  numberOfParticipants: string
  reservationDays: string
  eventType: EventType
  requestedArrivalTime: string
  truckArrivalAddress: string
  withinTtsk: boolean
  purpose: string
  additionalNotes: string
  materialRequirements: string
}

interface SlotOption {
  id: string
  technology: string
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  status: 'available' | 'full' | 'blocked'
}

export default function ReservationWizardPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const slotId = searchParams.get('slotId')
  const technology = searchParams.get('technology') || 'Vybraná technológia'
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [technologies, setTechnologies] = useState<string[]>([])
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>([technology])
  const [slotOptions, setSlotOptions] = useState<SlotOption[]>([])
  const [slotWindow, setSlotWindow] = useState<{ startTime: string; endTime: string } | null>(null)
  const [formData, setFormData] = useState<WizardFormData>({
    numberOfParticipants: '',
    reservationDays: '2',
    eventType: 'school',
    requestedArrivalTime: '10:00',
    truckArrivalAddress: '',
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

  useEffect(() => {
    const fetchTechnologies = async () => {
      try {
        if (!slotId) {
          return
        }

        const slotResponse = await apiClient.get(`/api/calendar/${slotId}`)
        const baseSlot = slotResponse.data?.data as SlotOption | undefined
        if (!baseSlot) {
          return
        }

        setSlotWindow({ startTime: baseSlot.startTime, endTime: baseSlot.endTime })

        const allSlotsResponse = await apiClient.get('/api/calendar')
        const allSlots = (allSlotsResponse.data?.data || []) as SlotOption[]

        const relatedSlots = allSlots.filter((slot) => slot.startTime === baseSlot.startTime)

        setSlotOptions(relatedSlots)
        setTechnologies(relatedSlots.map((slot) => slot.technology))

        const initiallyAvailable = relatedSlots
          .filter((slot) => slot.status === 'available' && slot.capacity - slot.bookedCount > 0)
          .map((slot) => slot.technology)

        if (initiallyAvailable.includes(technology)) {
          setSelectedTechnologies([technology])
        } else if (initiallyAvailable.length > 0) {
          setSelectedTechnologies([initiallyAvailable[0]])
        } else {
          setSelectedTechnologies([])
        }
      } catch (fetchError) {
        console.error('Nepodarilo sa nacitat technologie:', fetchError)
      }
    }

    fetchTechnologies()
  }, [technology, slotId])

  const isTechnologyAvailable = (technologyName: string) => {
    const option = slotOptions.find((slot) => slot.technology === technologyName)
    if (!option) {
      return false
    }

    const participants = Number(formData.numberOfParticipants) || 0
    const remaining = option.capacity - option.bookedCount

    return option.status === 'available' && (participants < 1 || remaining >= participants)
  }

  const toggleTechnology = (technologyName: string) => {
    setSelectedTechnologies((prev) => {
      if (prev.includes(technologyName)) {
        if (prev.length === 1) {
          return prev
        }

        return prev.filter((item) => item !== technologyName)
      }

      if (!isTechnologyAvailable(technologyName)) {
        return prev
      }

      return [...prev, technologyName]
    })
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
        setError('Dĺžka rezervácie musí byť aspoň 1 deň.')
        return false
      }

      if (selectedTechnologies.length === 0) {
        setError('Vyber aspon jednu technológiu.')
        return false
      }

      const hasUnavailableSelectedTechnology = selectedTechnologies.some(
        (technologyName) => !isTechnologyAvailable(technologyName)
      )
      if (hasUnavailableSelectedTechnology) {
        setError('Niektora z vybranych technologii uz nie je dostupna pre zvoleny pocet ucastnikov.')
        return false
      }
    }

    if (step === 2) {
      if (!formData.purpose.trim()) {
        setError('Doplň účel návštevy.')
        return false
      }

      if (!formData.truckArrivalAddress.trim()) {
        setError('Doplň adresu príchodu kamióna.')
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
      setError('Chyba slotId. Vráť sa do kalendára a vyber termín znovu.')
      return
    }

    setLoading(true)

    try {
      const response = await apiClient.post(`/api/calendar/${slotId}/book`, {
        numberOfParticipants: parseInt(formData.numberOfParticipants, 10),
        reservationDays: parseInt(formData.reservationDays, 10),
        eventType: formData.eventType,
        requestedArrivalTime: formData.requestedArrivalTime,
        truckArrivalAddress: formData.truckArrivalAddress,
        withinTtsk: formData.withinTtsk,
        selectedTechnologies,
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
      setError(error?.response?.data?.message || 'Rezervácia zlyhala. Skús to prosím znova.')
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
          <p className="kira-eyebrow">Rezervačný wizard</p>
          <h1 className="text-4xl font-bold text-slate-950">Vytvorenie rezervácie</h1>
          <p className="text-slate-600">
          Primárna technológia slotu: <strong>{technology}</strong>
          </p>
          {slotWindow && (
            <p className="text-sm text-slate-500">
              Dostupné kombinácie platia pre čas štartu: {new Date(slotWindow.startTime).toLocaleString('sk-SK')}.
              Dĺžka jednotlivých technológií sa môže líšiť.
            </p>
          )}
        </div>

        {/* Progress Indicator */}
        <div className="mb-8 mt-8 flex justify-between gap-3">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex-1 rounded-full border px-4 py-2 text-center text-sm font-semibold ${
              step >= s ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}>
              Krok {s}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Participants */}
          {step === 1 && (
            <>
              <div>
                <label className="kira-label mb-3">Technológie pre rezerváciu</label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {technologies.map((tech) => {
                    const isSelected = selectedTechnologies.includes(tech)
                    const isAvailable = isTechnologyAvailable(tech)
                    const slotOption = slotOptions.find((slot) => slot.technology === tech)
                    const remainingSpaces = slotOption ? slotOption.capacity - slotOption.bookedCount : 0

                    return (
                      <button
                        key={tech}
                        type="button"
                        onClick={() => toggleTechnology(tech)}
                        disabled={!isAvailable && !isSelected}
                        className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${
                          isSelected
                            ? 'border-blue-300 bg-blue-50 text-blue-800'
                            : isAvailable
                              ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        }`}
                      >
                        <span className="block">{tech}</span>
                        <span className="mt-1 block text-xs font-normal">
                          {isAvailable ? `Voľné miesta: ${remainingSpaces}` : `Nedostupné (voľné: ${Math.max(remainingSpaces, 0)})`}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="kira-help mt-2">Môžeš zvoliť jednu alebo viac technológií.</p>
              </div>

              <div>
                <label className="kira-label mb-2">Počet účastníkov</label>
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
                <label className="kira-label mb-2">Dĺžka rezervácie (dni)</label>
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
                    Jednodenná rezervácia je povolená, ale berie sa ako výnimka.
                  </p>
                )}
              </div>

              <div>
                <label className="kira-label mb-2">Typ podujatia</label>
                <select
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleTextChange}
                  className="kira-select"
                >
                  <option value="school">Školský workshop</option>
                  <option value="public">Verejné / festivalové podujatie</option>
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
                <label className="kira-label mb-2">Účel návštevy</label>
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
                <label className="kira-label mb-2">Požadovaný príchod v prvý deň</label>
                <input
                  type="time"
                  name="requestedArrivalTime"
                  value={formData.requestedArrivalTime}
                  onChange={handleTextChange}
                  className="kira-input"
                />
                <p className="kira-help mt-2">Predpokladany prichod je od 10:00.</p>
              </div>

              <div>
                <label className="kira-label mb-2">Adresa príchodu kamióna</label>
                <textarea
                  name="truckArrivalAddress"
                  value={formData.truckArrivalAddress}
                  onChange={handleTextChange}
                  required
                  rows={2}
                  className="kira-textarea"
                />
                <p className="kira-help mt-2">Uveď presnú adresu alebo miesto, kde má pristaviť kamión.</p>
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
                <label className="kira-label mb-2">Dopĺňujúce poznámky</label>
                <textarea
                  name="additionalNotes"
                  value={formData.additionalNotes}
                  onChange={handleTextChange}
                  rows={3}
                  className="kira-textarea"
                />
              </div>

              <div>
                <label className="kira-label mb-2">Materiálové požiadavky</label>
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
              <h3 className="text-2xl font-bold text-slate-950">Kontrola rezervácie</h3>
              <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                <p><strong>Technológia:</strong> {technology}</p>
                <p><strong>Zvolené technológie:</strong> {selectedTechnologies.join(', ')}</p>
                <p><strong>Účastníci:</strong> {formData.numberOfParticipants}</p>
                <p><strong>Dĺžka rezervácie:</strong> {formData.reservationDays} deň/dni</p>
                <p><strong>Typ podujatia:</strong> {formData.eventType === 'school' ? 'Školský workshop' : 'Verejné / festivalové podujatie'}</p>
                <p><strong>Príchod v prvý deň:</strong> {formData.requestedArrivalTime}</p>
                <p><strong>Adresa príchodu kamióna:</strong> {formData.truckArrivalAddress}</p>
                <p><strong>Region:</strong> {formData.withinTtsk ? 'TTSK' : 'Mimo TTSK'}</p>
              </div>
              <p className="text-sm text-slate-700"><strong>Účel:</strong> {formData.purpose}</p>

              {isPublicEvent && (
                <p className="kira-alert-info">
                  Poznamka pre verejnost: VR/AR moze byt interaktivne, ostatne technologie su typicky prezentacne.
                </p>
              )}

              <p className="kira-help mt-4">Kliknutím na Odoslať pošlete rezerváciu na schválenie administrátorovi.</p>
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
              Späť
            </button>
            
            {step < 3 ? (
              <button
                type="button"
                onClick={goToNextStep}
                className="kira-btn-primary px-6 py-2"
              >
                Ďalej
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="kira-btn-primary bg-emerald-600 px-6 py-2 hover:bg-emerald-700"
              >
                {loading ? 'Odosielam...' : 'Odoslať rezerváciu'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
