import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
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
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  const [slots, setSlots] = useState<Slot[]>([])
  const [technologies, setTechnologies] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedTechnology, setSelectedTechnology] = useState<string>('')
  const [calendarDays, setCalendarDays] = useState<(number | null)[]>([])
  const [businessRules, setBusinessRules] = useState<BusinessRules | null>(null)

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
        setTechnologies(techResponse.data.data || [])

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
  }, [])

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

  const getStatusColor = (status: string, booked: number, capacity: number) => {
    if (status === 'blocked') return 'bg-gray-300'
    if (booked >= capacity) return 'bg-red-400'
    if (booked > 0) return 'bg-yellow-400'
    return 'bg-green-400'
  }

  const getStatusText = (status: string, booked: number, capacity: number) => {
    if (status === 'blocked') return 'Blocked'
    if (booked >= capacity) return 'Full'
    return `${capacity - booked}/${capacity}`
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const monthName = selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-gray-900">Workshop Calendar</h1>
        <p className="text-gray-600 mt-2">Browse and book available STEM workshops</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Month Header */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">{monthName}</h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="px-4 py-2 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-lg font-semibold transition"
                >
                  ← Previous
                </button>
                <button
                  onClick={handleNextMonth}
                  className="px-4 py-2 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-lg font-semibold transition"
                >
                  Next →
                </button>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Loading calendar...</p>
              </div>
            ) : (
              <>
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center font-semibold text-gray-700 py-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((day, idx) => {
                    const isSelected =
                      day === selectedDate.getDate()
                    const hasSlots = day && slotsByDate[day] && slotsByDate[day] > 0

                    return (
                      <button
                        key={idx}
                        onClick={() => handleDateClick(day)}
                        className={`aspect-square rounded-lg font-semibold transition flex flex-col items-center justify-center text-sm
                          ${day === null
                            ? 'bg-gray-50 cursor-default'
                            : isSelected
                              ? 'bg-cyan-600 text-white'
                              : hasSlots
                                ? 'bg-cyan-50 text-cyan-900 hover:bg-cyan-100 cursor-pointer border border-cyan-200'
                                : 'bg-gray-50 text-gray-600 hover:bg-gray-100 cursor-pointer'
                          }
                        `}
                      >
                        <span>{day}</span>
                        {hasSlots && (
                          <span className="text-xs mt-0.5">
                            {slotsByDate[day]} slot{slotsByDate[day] > 1 ? 's' : ''}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Legend */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="font-bold text-lg mb-4 text-gray-900">Legend</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-green-400 rounded"></div>
                <span className="text-sm text-gray-700">Available</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-yellow-400 rounded"></div>
                <span className="text-sm text-gray-700">Partially Booked</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-red-400 rounded"></div>
                <span className="text-sm text-gray-700">Full</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-gray-300 rounded"></div>
                <span className="text-sm text-gray-700">Blocked</span>
              </div>
            </div>
          </div>

          {/* Technology Filter */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="font-bold text-lg mb-4 text-gray-900">Filter by Technology</h3>
            <div className="space-y-2">
              <button
                onClick={() => setSelectedTechnology('')}
                className={`w-full px-4 py-2 rounded-lg text-left transition ${
                  selectedTechnology === ''
                    ? 'bg-cyan-600 text-white'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                All Technologies
              </button>
              {technologies.map((tech) => (
                <button
                  key={tech}
                  onClick={() => setSelectedTechnology(tech)}
                  className={`w-full px-4 py-2 rounded-lg text-left transition ${
                    selectedTechnology === tech
                      ? 'bg-cyan-600 text-white'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {tech}
                </button>
              ))}
            </div>
          </div>

          {/* Booking Rules */}
          {businessRules && (
            <div className="bg-blue-50 rounded-lg border border-blue-100 p-6">
              <h3 className="font-bold text-lg mb-4 text-gray-900">Booking Rules</h3>
              <ul className="text-sm text-gray-700 space-y-2">
                <li>Minimum length: {businessRules.minDays} day(s)</li>
                <li>Preferred length: {businessRules.preferredMinDays}+ days</li>
                <li>Transport region: {businessRules.transportRegion}</li>
                <li>First-day arrival: from {businessRules.firstDayArrivalNotBeforeHour}:00</li>
                <li>Trailer setup: up to {businessRules.trailerSetupHoursMax} hour</li>
              </ul>
              <p className="text-xs text-gray-600 mt-4">{businessRules.oneDayExceptionNote}</p>
              <p className="text-xs text-gray-600 mt-2">{businessRules.publicEventNote}</p>
            </div>
          )}
        </div>
      </div>

      {/* Slots for Selected Date */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {selectedDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </h2>
        </div>

        {slotsForDate.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">
              {!selectedTechnology
                ? 'No workshops available on this date'
                : `No ${selectedTechnology} workshops available on this date`}
            </p>
            <p className="text-gray-500 mt-2">Try selecting a different date or technology</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {slotsForDate.map((slot) => {
              const availableSpaces = slot.capacity - slot.bookedCount
              const isAvailable = slot.status === 'available' && availableSpaces > 0

              return (
                <div
                  key={slot.id}
                  className={`rounded-lg border-2 p-4 transition ${
                    isAvailable
                      ? 'border-green-200 bg-green-50'
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900">{slot.technology}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                      </p>
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full text-white text-sm font-semibold ${getStatusColor(
                        slot.status,
                        slot.bookedCount,
                        slot.capacity
                      )}`}
                    >
                      {getStatusText(slot.status, slot.bookedCount, slot.capacity)}
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between items-center text-sm mb-2">
                      <span className="text-gray-600">Capacity</span>
                      <span className="font-semibold text-gray-900">
                        {slot.bookedCount} / {slot.capacity}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-full rounded-full ${
                          availableSpaces > 0 ? 'bg-cyan-600' : 'bg-red-500'
                        }`}
                        style={{
                          width: `${(slot.bookedCount / slot.capacity) * 100}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  {isAvailable ? (
                    <button
                      onClick={() => handleSlotBook(slot)}
                      className="w-full px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-semibold transition"
                    >
                      {isAuthenticated ? 'Book Now' : 'Sign in to Book'}
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full px-4 py-2 bg-gray-300 text-gray-600 rounded-lg font-semibold cursor-not-allowed"
                    >
                      Fully Booked
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

