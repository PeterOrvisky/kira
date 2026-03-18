import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

const router = Router()

type EventType = 'school' | 'public'
type SlotStatus = 'available' | 'full' | 'blocked'
type PublicAccessMode = 'interactive-vr-ar' | 'presentation-only'

interface CalendarSlot {
  id: string
  technology: string
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  status: SlotStatus
}

interface BookingPayload {
  numberOfParticipants: number
  reservationDays: number
  eventType?: EventType
  requestedArrivalTime?: string
  withinTtsk?: boolean
  purpose?: string
  additionalNotes?: string
  materialRequirements?: string
}

interface TechnologyConfig {
  name: string
  capacity: number
  durationHours: number
}

interface AuthenticatedUser {
  id?: string
  email?: string
  role?: string
}

export interface DemoReservation {
  id: string
  slotId: string
  technology: string
  startTime: string
  endTime: string
  numberOfParticipants: number
  reservationDays: number
  eventType: EventType
  requestedArrivalTime: string
  withinTtsk: boolean
  publicAccessMode: PublicAccessMode | null
  purpose?: string | null
  additionalNotes?: string | null
  materialRequirements?: string | null
  status: 'submitted'
  createdAt: string
  user?: {
    id?: string
    email?: string
    schoolName?: string
  }
}

const BOOKING_RULES = {
  minDays: 1,
  preferredMinDays: 2,
  transportRegion: 'TTSK',
  firstDayArrivalNotBeforeHour: 10,
  trailerSetupHoursMax: 1
}

const ONE_DAY_EXCEPTION_NOTE =
  'One-day reservations are allowed as an exception. Preferred duration is at least 2 days.'

const LOGISTICS_NOTE =
  'Trailer preparation is expected to take up to 1 hour and is planned for weekends.'

const PUBLIC_EVENT_NOTE =
  'For public festival events, interactive use is intended only for VR/AR. Other technologies are presentation-only.'

const PUBLIC_INTERACTIVE_TECH_KEYWORDS = ['vr', 'ar']

const TECHNOLOGY_CONFIGS: TechnologyConfig[] = [
  { name: 'Robotika', capacity: 16, durationHours: 2 },
  { name: 'VR/AR', capacity: 10, durationHours: 2 },
  { name: '3D Printing', capacity: 8, durationHours: 2 },
  { name: 'Pneumatika', capacity: 12, durationHours: 1.5 },
  { name: 'IoT Sensory', capacity: 20, durationHours: 2 },
  { name: 'Programovanie', capacity: 24, durationHours: 2 }
]

const TECHNOLOGIES = TECHNOLOGY_CONFIGS.map((config) => config.name)

const parseTimeToHourMinute = (value: string): { hour: number; minute: number } | null => {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) {
    return null
  }

  return {
    hour: parseInt(match[1], 10),
    minute: parseInt(match[2], 10)
  }
}

const isPublicInteractiveTechnology = (technologyName: string): boolean => {
  const normalized = technologyName.toLowerCase()
  return PUBLIC_INTERACTIVE_TECH_KEYWORDS.some((keyword) => normalized.includes(keyword))
}

const getSlotStatus = (slot: CalendarSlot): SlotStatus => {
  if (slot.status === 'blocked') {
    return 'blocked'
  }

  if (slot.bookedCount >= slot.capacity) {
    return 'full'
  }

  return 'available'
}

const getUserFromRequest = (req: Request): AuthenticatedUser | null => {
  const authorization = req.headers.authorization
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return null
  }

  const token = authorization.slice(7).trim()
  if (!token) {
    return null
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as Record<string, unknown>
    return {
      id: typeof decoded.id === 'string' ? decoded.id : undefined,
      email: typeof decoded.email === 'string' ? decoded.email : undefined,
      role: typeof decoded.role === 'string' ? decoded.role : undefined
    }
  } catch {
    return null
  }
}

const getDateWithTime = (baseDate: Date, hour: number, minute: number): Date =>
  new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), hour, minute, 0, 0)

const generateMockSlots = (daysAhead: number): CalendarSlot[] => {
  const slots: CalendarSlot[] = []
  const now = new Date()
  let slotCounter = 1

  for (let dayOffset = 1; dayOffset <= daysAhead; dayOffset += 1) {
    const dayDate = new Date(now)
    dayDate.setHours(0, 0, 0, 0)
    dayDate.setDate(dayDate.getDate() + dayOffset)

    const dayOfWeek = dayDate.getDay()

    // Keep Sunday free for logistics/setup.
    if (dayOfWeek === 0) {
      continue
    }

    const morningTechnology = TECHNOLOGY_CONFIGS[dayOffset % TECHNOLOGY_CONFIGS.length]
    const noonTechnology = TECHNOLOGY_CONFIGS[(dayOffset + 2) % TECHNOLOGY_CONFIGS.length]
    const sessions: Array<{ tech: TechnologyConfig; hour: number; minute: number }> = [
      { tech: morningTechnology, hour: 10, minute: 0 },
      { tech: noonTechnology, hour: 13, minute: 0 }
    ]

    // Mid-week and Friday get one additional slot.
    if (dayOfWeek === 3 || dayOfWeek === 5) {
      sessions.push({
        tech: TECHNOLOGY_CONFIGS[(dayOffset + 4) % TECHNOLOGY_CONFIGS.length],
        hour: 15,
        minute: 30
      })
    }

    for (let sessionIndex = 0; sessionIndex < sessions.length; sessionIndex += 1) {
      const session = sessions[sessionIndex]
      const startDate = getDateWithTime(dayDate, session.hour, session.minute)
      const endDate = new Date(startDate.getTime() + session.tech.durationHours * 60 * 60 * 1000)

      let bookedCount = (dayOffset * (sessionIndex + 2)) % Math.max(1, session.tech.capacity - 1)
      let status: SlotStatus = 'available'

      if ((dayOffset + sessionIndex) % 23 === 0) {
        status = 'blocked'
        bookedCount = 0
      } else if ((dayOffset + sessionIndex) % 17 === 0) {
        status = 'full'
        bookedCount = session.tech.capacity
      }

      slots.push({
        id: `slot-${slotCounter}`,
        technology: session.tech.name,
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        capacity: session.tech.capacity,
        bookedCount,
        status
      })

      slotCounter += 1
    }
  }

  return slots
}

// Large demo calendar: multiple slots per day for approximately 4 months.
const MOCK_SLOTS: CalendarSlot[] = generateMockSlots(120)
const DEMO_RESERVATIONS: DemoReservation[] = []

export const getAllDemoReservations = (): DemoReservation[] =>
  [...DEMO_RESERVATIONS].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )

export const getDemoReservationsForUser = (userId?: string, userEmail?: string): DemoReservation[] => {
  const normalizedEmail = userEmail?.toLowerCase()

  return getAllDemoReservations().filter((reservation) => {
    if (userId && reservation.user?.id === userId) {
      return true
    }

    if (normalizedEmail && reservation.user?.email?.toLowerCase() === normalizedEmail) {
      return true
    }

    return false
  })
}

/**
 * GET /api/calendar
 * Get all available slots
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const { technology, startDate, endDate } = req.query

    let filtered = MOCK_SLOTS.map((slot) => ({
      ...slot,
      status: getSlotStatus(slot)
    }))

    if (technology && typeof technology === 'string') {
      filtered = filtered.filter((slot) =>
        slot.technology.toLowerCase().includes(technology.toLowerCase())
      )
    }

    if (startDate || endDate) {
      const start = startDate ? new Date(startDate as string) : new Date(0)
      const end = endDate ? new Date(endDate as string) : new Date('2099-12-31')

      filtered = filtered.filter((slot) => {
        const slotStart = new Date(slot.startTime)
        return slotStart >= start && slotStart <= end
      })
    }

    filtered.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

    return res.json({
      success: true,
      data: filtered,
      total: filtered.length,
      note: 'Demo data: generated slots for the next 120 days. Booking updates capacity in-memory.'
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch slots',
      error: process.env.NODE_ENV === 'development' ? String(error) : undefined
    })
  }
})

/**
 * GET /api/calendar/business-rules
 */
router.get('/business-rules', (_req: Request, res: Response) =>
  res.json({
    success: true,
    data: {
      minDays: BOOKING_RULES.minDays,
      preferredMinDays: BOOKING_RULES.preferredMinDays,
      transportRegion: BOOKING_RULES.transportRegion,
      firstDayArrivalNotBeforeHour: BOOKING_RULES.firstDayArrivalNotBeforeHour,
      trailerSetupHoursMax: BOOKING_RULES.trailerSetupHoursMax,
      oneDayExceptionNote: ONE_DAY_EXCEPTION_NOTE,
      logisticsNote: LOGISTICS_NOTE,
      publicEventNote: PUBLIC_EVENT_NOTE
    }
  })
)

/**
 * GET /api/calendar/technologies
 */
router.get('/technologies', (_req: Request, res: Response) => {
  try {
    return res.json({
      success: true,
      data: TECHNOLOGIES,
      total: TECHNOLOGIES.length
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch technologies'
    })
  }
})

/**
 * GET /api/calendar/:id
 */
router.get('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const slot = MOCK_SLOTS.find((item) => item.id === id)

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      })
    }

    return res.json({
      success: true,
      data: {
        ...slot,
        status: getSlotStatus(slot)
      }
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch slot'
    })
  }
})

/**
 * POST /api/calendar/:id/book
 * Book slot and update in-memory capacity.
 */
router.post('/:id/book', (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const payload = req.body as BookingPayload

    const numberOfParticipants = Number(payload.numberOfParticipants)
    const reservationDays = Number(payload.reservationDays)
    const eventType: EventType = payload.eventType || 'school'
    const requestedArrivalTime = payload.requestedArrivalTime || '10:00'
    const withinTtsk = payload.withinTtsk === true

    const slot = MOCK_SLOTS.find((item) => item.id === id)

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      })
    }

    slot.status = getSlotStatus(slot)

    if (slot.status === 'blocked') {
      return res.status(400).json({
        success: false,
        message: 'This slot is blocked and cannot be reserved.'
      })
    }

    if (!Number.isInteger(numberOfParticipants) || numberOfParticipants < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid number of participants'
      })
    }

    if (!Number.isInteger(reservationDays) || reservationDays < BOOKING_RULES.minDays) {
      return res.status(400).json({
        success: false,
        message: `Reservation must be at least ${BOOKING_RULES.minDays} day(s)`
      })
    }

    if (eventType !== 'school' && eventType !== 'public') {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type. Use "school" or "public".'
      })
    }

    if (!withinTtsk) {
      return res.status(400).json({
        success: false,
        message: 'Trailer transport is currently supported only within TTSK.'
      })
    }

    const parsedTime = parseTimeToHourMinute(requestedArrivalTime)
    if (!parsedTime) {
      return res.status(400).json({
        success: false,
        message: 'Invalid arrival time format. Use HH:mm.'
      })
    }

    const requestedHourDecimal = parsedTime.hour + parsedTime.minute / 60
    if (requestedHourDecimal < BOOKING_RULES.firstDayArrivalNotBeforeHour) {
      return res.status(400).json({
        success: false,
        message: `First-day arrival should be at or after ${BOOKING_RULES.firstDayArrivalNotBeforeHour}:00.`
      })
    }

    const availableSpaces = slot.capacity - slot.bookedCount
    if (numberOfParticipants > availableSpaces) {
      return res.status(400).json({
        success: false,
        message: `Not enough spaces available. ${availableSpaces} spaces remaining.`
      })
    }

    const warnings: string[] = []
    if (reservationDays === BOOKING_RULES.minDays) {
      warnings.push(ONE_DAY_EXCEPTION_NOTE)
    }

    let publicAccessMode: PublicAccessMode | null = null
    if (eventType === 'public') {
      publicAccessMode = isPublicInteractiveTechnology(slot.technology)
        ? 'interactive-vr-ar'
        : 'presentation-only'
      warnings.push(PUBLIC_EVENT_NOTE)
    }

    warnings.push(LOGISTICS_NOTE)

    // Apply booking on slot capacity in demo mode.
    slot.bookedCount += numberOfParticipants
    slot.status = getSlotStatus(slot)

    const requestUser = getUserFromRequest(req)
    const reservation: DemoReservation = {
      id: `res-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      slotId: slot.id,
      technology: slot.technology,
      startTime: slot.startTime,
      endTime: slot.endTime,
      numberOfParticipants,
      reservationDays,
      eventType,
      requestedArrivalTime,
      withinTtsk,
      publicAccessMode,
      purpose: payload.purpose || null,
      additionalNotes: payload.additionalNotes || null,
      materialRequirements: payload.materialRequirements || null,
      status: 'submitted',
      createdAt: new Date().toISOString(),
      user: requestUser
        ? {
            id: requestUser.id,
            email: requestUser.email,
            schoolName: requestUser.email || 'School account'
          }
        : undefined
    }

    DEMO_RESERVATIONS.push(reservation)

    return res.json({
      success: true,
      message: 'Booking validated successfully and slot has been reserved.',
      warnings,
      guidance: {
        transportRegion: BOOKING_RULES.transportRegion,
        firstDayArrivalNotBefore: `${BOOKING_RULES.firstDayArrivalNotBeforeHour}:00`,
        trailerSetupHoursMax: BOOKING_RULES.trailerSetupHoursMax,
        preferredMinDays: BOOKING_RULES.preferredMinDays
      },
      reservation,
      slotAfterBooking: {
        ...slot,
        status: getSlotStatus(slot),
        remainingSpaces: slot.capacity - slot.bookedCount
      }
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Failed to book slot'
    })
  }
})

export default router
