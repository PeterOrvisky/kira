import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@store/authStore'
import apiClient from '@services/api'

interface Slot {
  id: string
  technology: string
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  status: 'available' | 'full' | 'blocked'
}

interface BusinessRules {
  minDays: number
  preferredMinDays: number
  transportRegion: string
  firstDayArrivalNotBeforeHour: number
  trailerSetupHoursMax: number
  oneDayExceptionNote: string
  logisticsNote: string
  publicEventNote: string
}

export default function CalendarPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  const [slots, setSlots] = useState<Slot[]>([])
  const [technologies, setTechnologies] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedTechnology, setSelectedTechnology] = useState<string>('')
  const [calendarDays, setCalendarDays] = useState<(number | null)[]>([])
  const [businessRules, setBusinessRules] = useState<BusinessRules | null>(null)
  const initialTechnologyFilter = searchParams.get('technology') || ''

  // Fetch slots
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Fetch all slots
        const slotsResponse = await apiClient.get('/api/calendar')
        const slotsData = slotsResponse.data.data || []
        setSlots(slotsData)

        if (slotsData.length > 0) {
          setSelectedDate(new Date(slotsData[0].startTime))
        }

        // Fetch technologies
        const techResponse = await apiClient.get('/api/calendar/technologies')
        const fetchedTechnologies = techResponse.data.data || []
        setTechnologies(fetchedTechnologies)

        if (initialTechnologyFilter && fetchedTechnologies.includes(initialTechnologyFilter)) {
          setSelectedTechnology(initialTechnologyFilter)
        }

        // Fetch reservation business rules
        const rulesResponse = await apiClient.get('/api/calendar/business-rules')
        setBusinessRules(rulesResponse.data.data || null)
      } catch (error) {
        console.error('Failed to fetch calendar data:',  error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [initialTechnologyFilter])

  useEffect(() => {
    const urlTechnology = searchParams.get('technology') || ''
    if (urlTechnology !== selectedTechnology) {
      setSelectedTechnology(urlTechnology)
    }
  }, [searchParams, selectedTechnology])

  // Generate calendar day numbers
  useEffect(() => {
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days: (number | null)[] = []
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i)
    }
    setCalendarDays(days)
  }, [selectedDate])

  // Filter slots by selected month, year, and technology
  const filteredSlots = slots.filter((slot) => {
    const slotDate = new Date(slot.startTime)
    const isInMonth =
      slotDate.getFullYear() === selectedDate.getFullYear() &&
      slotDate.getMonth() === selectedDate.getMonth()

    const matchesTechnology =
      !selectedTechnology || slot.technology === selectedTechnology

    return isInMonth && matchesTechnology
  })

  // Count slots by date
  const slotsByDate: { [key: number]: number } = {}
  filteredSlots.forEach((slot) => {
    const day = new Date(slot.startTime).getDate()
    slotsByDate[day] = (slotsByDate[day] || 0) + 1
  })

  // Get slots for selected date
  const slotsForDate = slots.filter((slot) => {
    const slotDate = new Date(slot.startTime)
    const isOnDate =
      slotDate.getFullYear() === selectedDate.getFullYear() &&
      slotDate.getMonth() === selectedDate.getMonth() &&
      slotDate.getDate() === selectedDate.getDate()

    const matchesTechnology =
      !selectedTechnology || slot.technology === selectedTechnology

    return isOnDate && matchesTechnology
  }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  const handlePrevMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1))
  }

  const handleNextMonth = () => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1))
  }

  const handleDateClick = (day: number | null) => {
    if (day !== null) {
      setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day))
    }
  }

  const handleSlotBook = (slot: Slot) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/calendar' } })
      return
    }
    navigate(`/reserve?slotId=${slot.id}&technology=${encodeURIComponent(slot.technology)}`)
  }

  const handleTechnologyChange = (technology: string) => {
    setSelectedTechnology(technology)

    const nextParams = new URLSearchParams(searchParams)
    if (technology) {
      nextParams.set('technology', technology)
    } else {
      nextParams.delete('technology')
    }

    setSearchParams(nextParams, { replace: true })
  }

  const getStatusColor = (status: string, booked: number, capacity: number) => {
    if (status === 'blocked') return 'bg-gray-300'
    if (booked >= capacity) return 'bg-red-400'
    if (booked > 0) return 'bg-yellow-400'
    return 'bg-green-400'
  }

  const getStatusText = (status: string, booked: number, capacity: number) => {
    if (status === 'blocked') return 'Blokované'
    if (booked >= capacity) return 'Plné'
    return `${capacity - booked}/${capacity}`
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('sk-SK', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const monthName = selectedDate.toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-8 pb-4">
      <section className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Prehľad dostupnosti</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Kalendár workshopov</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Prechádzajte a rezervujte dostupné STEM workshopy s mesačným prehľadom, filtrami a detailom slotov.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <div className="kira-card">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-950 sm:text-3xl">{monthName}</h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="kira-btn-secondary px-4 py-2"
                >
                  ← Predchádzajúci
                </button>
                <button
                  onClick={handleNextMonth}
                  className="kira-btn-secondary px-4 py-2"
                >
                  Ďalší →
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center">
                <p className="text-slate-600">Načítavam kalendár...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'].map((day) => (
                    <div key={day} className="py-2 text-center font-semibold text-slate-600">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((day, idx) => {
                    const isSelected =
                      day === selectedDate.getDate()
                    const hasSlots = day && slotsByDate[day] && slotsByDate[day] > 0

                    return (
                      <button
                        key={idx}
                        onClick={() => handleDateClick(day)}
                        className={`h-14 rounded-lg font-semibold transition flex flex-col items-center justify-center text-sm sm:h-16
                          ${day === null
                            ? 'cursor-default bg-slate-50'
                            : isSelected
                              ? 'bg-blue-700 text-white shadow-lg shadow-blue-700/20'
                              : hasSlots
                                ? 'cursor-pointer border border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100'
                                : 'cursor-pointer bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }
                        `}
                      >
                        <span>{day}</span>
                        {hasSlots && (
                          <span className="text-xs mt-0.5">
                            {slotsByDate[day]} termin{slotsByDate[day] > 1 ? 'y' : ''}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>

          <div className="kira-card">
            <div className="mb-6">
              <h2 className="text-3xl font-bold text-slate-950">
                {selectedDate.toLocaleDateString('sk-SK', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </h2>
            </div>

            {slotsForDate.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-lg text-gray-600">
                  {!selectedTechnology
                    ? 'V tento deň nie sú dostupné žiadne workshopy'
                    : `V tento deň nie sú dostupné workshopy pre ${selectedTechnology}`}
                </p>
                <p className="mt-2 text-gray-500">Skúste vybrať iný dátum alebo technológiu</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {slotsForDate.map((slot) => {
                  const availableSpaces = slot.capacity - slot.bookedCount
                  const isAvailable = slot.status === 'available' && availableSpaces > 0

                  return (
                    <div
                      key={slot.id}
                      className={`rounded-[1.5rem] border-2 p-5 transition ${
                        isAvailable
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-rose-200 bg-rose-50/70'
                      }`}
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <div>
                          <h3 className="text-2xl font-bold text-slate-950">{slot.technology}</h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                          </p>
                        </div>
                        <div
                          className={`rounded-full px-3 py-1 text-sm font-semibold text-white ${getStatusColor(
                            slot.status,
                            slot.bookedCount,
                            slot.capacity
                          )}`}
                        >
                          {getStatusText(slot.status, slot.bookedCount, slot.capacity)}
                        </div>
                      </div>

                      <div className="mb-4">
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="text-slate-600">Kapacita</span>
                          <span className="font-semibold text-slate-900">
                            {slot.bookedCount} / {slot.capacity}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${availableSpaces > 0 ? 'bg-blue-600' : 'bg-red-500'}`}
                            style={{
                              width: `${(slot.bookedCount / slot.capacity) * 100}%`
                            }}
                          ></div>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          Voľné miesta: {availableSpaces}. Toto číslo znamená, koľko účastníkov sa ešte môže pridať do tohto termínu.
                        </p>
                      </div>

                      {isAvailable ? (
                        <button
                          onClick={() => handleSlotBook(slot)}
                          className="kira-btn-primary w-full px-4 py-2"
                        >
                          {isAuthenticated ? 'Rezervovať' : 'Prihláste sa pre rezerváciu'}
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full cursor-not-allowed rounded-full bg-slate-200 px-4 py-2 font-semibold text-slate-500"
                        >
                          Obsadené
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="kira-card">
            <h3 className="mb-4 text-2xl font-bold text-slate-950">Legenda</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-green-400 rounded"></div>
                  <span className="text-sm text-slate-700">Voľné</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                  <span className="text-sm text-slate-700">Čiastočne obsadené</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-red-400 rounded"></div>
                  <span className="text-sm text-slate-700">Plné</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-gray-300 rounded"></div>
                  <span className="text-sm text-slate-700">Blokované</span>
              </div>
            </div>
          </div>

          <div className="kira-card">
            <h3 className="mb-4 text-2xl font-bold text-slate-950">Filter podľa technológie</h3>
            <div className="space-y-2">
              <button
                onClick={() => handleTechnologyChange('')}
                className={`w-full px-4 py-2 rounded-lg text-left transition ${
                  selectedTechnology === ''
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Všetky technológie
              </button>
              {technologies.map((tech) => (
                <button
                  key={tech}
                  onClick={() => handleTechnologyChange(tech)}
                  className={`w-full px-4 py-2 rounded-lg text-left transition ${
                    selectedTechnology === tech
                      ? 'bg-blue-700 text-white'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tech}
                </button>
              ))}
            </div>
          </div>

          {businessRules && (
            <div className="kira-card-soft">
              <h3 className="mb-4 text-2xl font-bold text-slate-950">Pravidlá rezervácie</h3>
              <ul className="space-y-2 text-sm text-slate-700">
                <li>Minimálna dĺžka: {businessRules.minDays} deň/dni</li>
                <li>Preferovaná dĺžka: {businessRules.preferredMinDays}+ dni</li>
                <li>Region pre transport: {businessRules.transportRegion}</li>
                <li>Príchod v prvý deň: od {businessRules.firstDayArrivalNotBeforeHour}:00</li>
                <li>Príprava prívesu: do {businessRules.trailerSetupHoursMax} hodiny</li>
              </ul>
              <p className="mt-4 text-xs text-slate-600">{businessRules.oneDayExceptionNote}</p>
              <p className="mt-2 text-xs text-slate-600">{businessRules.publicEventNote}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

