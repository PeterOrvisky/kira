import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

const router = Router()

type EventType = 'school' | 'public'
type SlotStatus = 'available' | 'full' | 'blocked'
type PublicAccessMode = 'interactive-vr-ar' | 'presentation-only'
type ReservationStatus =
  | 'draft'
  | 'submitted'
  | 'needs_info'
  | 'alternative_proposed'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'completed'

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
  truckArrivalAddress?: string
  withinTtsk?: boolean
  selectedTechnologies?: string[]
  purpose?: string
  additionalNotes?: string
  materialRequirements?: string
}

interface TechnologyConfig {
  name: string
  capacity: number
  durationHours: number
}

interface TechnologyConfigPayload {
  name?: string
  capacity?: number
  durationHours?: number
}

interface AdminSlotPayload {
  technology?: string
  startTime?: string
  endTime?: string
  capacity?: number
  status?: SlotStatus
}

interface AuthenticatedUser {
  id?: string
  email?: string
  role?: string
}

export interface AdminAuditLogEntry {
  id: string
  timestamp: string
  actor: {
    id?: string
    email?: string
    role?: string
  }
  action: string
  location: string
  entityType: string
  entityId?: string
  summary: string
  oldValues?: Record<string, unknown>
  newValues?: Record<string, unknown>
}

export interface DemoReservation {
  id: string
  reservationCode: string
  slotId: string
  technology: string
  selectedTechnologies: string[]
  linkedSlotIds: string[]
  startTime: string
  endTime: string
  numberOfParticipants: number
  reservationDays: number
  eventType: EventType
  requestedArrivalTime: string
  truckArrivalAddress?: string | null
  withinTtsk: boolean
  publicAccessMode: PublicAccessMode | null
  purpose?: string | null
  additionalNotes?: string | null
  materialRequirements?: string | null
  status: ReservationStatus
  createdAt: string
  approvedAt?: string | null
  rejectedAt?: string | null
  cancelledAt?: string | null
  completedAt?: string | null
  approvalNotes?: string | null
  rejectionReason?: string | null
  needsInfoReason?: string | null
  alternativeProposal?: {
    startTime: string
    endTime: string
    note?: string | null
  } | null
  userAlternativeResponse?: {
    decision: 'accepted' | 'rejected'
    reason?: string | null
    decidedAt: string
  } | null
  user?: {
    id?: string
    email?: string
    schoolName?: string
  }
}

export interface DemoNotification {
  id: string
  timestamp: string
  channel: 'email-simulated'
  type:
    | 'reservation-submitted'
    | 'reservation-approved'
    | 'reservation-rejected'
    | 'reservation-needs-info'
    | 'reservation-alternative-proposed'
    | 'reservation-alternative-accepted'
    | 'reservation-alternative-rejected'
    | 'reservation-updated'
    | 'reservation-cancelled'
  recipient: {
    id?: string
    email?: string
  }
  reservationId: string
  reservationCode?: string
  subject: string
  message: string
}

const BOOKING_RULES = {
  minDays: 1,
  preferredMinDays: 2,
  transportRegion: 'TTSK',
  firstDayArrivalNotBeforeHour: 10,
  trailerSetupHoursMax: 1
}

const ONE_DAY_EXCEPTION_NOTE =
  'Jednodnova rezervacia je povolena ako vynimka. Preferovana dlzka je aspon 2 dni.'

const LOGISTICS_NOTE =
  'Priprava privesu trva maximalne 1 hodinu a planuje sa na vikend.'

const PUBLIC_EVENT_NOTE =
  'Pri verejnych festivalovych podujatiach je interaktivne pouzitie urcene len pre VR/AR. Ostatne technologie su prezentacne.'

const PUBLIC_INTERACTIVE_TECH_KEYWORDS = ['vr', 'ar']

const DEFAULT_TECHNOLOGY_CONFIGS: TechnologyConfig[] = [
  { name: 'Robotika', capacity: 16, durationHours: 2 },
  { name: 'VR/AR', capacity: 10, durationHours: 2 },
  { name: '3D Printing', capacity: 8, durationHours: 2 },
  { name: 'Pneumatika', capacity: 12, durationHours: 1.5 },
  { name: 'IoT Sensory', capacity: 20, durationHours: 2 },
  { name: 'Programovanie', capacity: 24, durationHours: 2 }
]

let TECHNOLOGY_CONFIGS: TechnologyConfig[] = [...DEFAULT_TECHNOLOGY_CONFIGS]

const getTechnologyNames = (): string[] => TECHNOLOGY_CONFIGS.map((config) => config.name)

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

  if (TECHNOLOGY_CONFIGS.length === 0) {
    return slots
  }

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
    const sessions: Array<{ primaryTech: TechnologyConfig; hour: number; minute: number }> = [
      { primaryTech: morningTechnology, hour: 10, minute: 0 },
      { primaryTech: noonTechnology, hour: 13, minute: 0 }
    ]

    // Mid-week and Friday get one additional slot.
    if (dayOfWeek === 3 || dayOfWeek === 5) {
      sessions.push({
        primaryTech: TECHNOLOGY_CONFIGS[(dayOffset + 4) % TECHNOLOGY_CONFIGS.length],
        hour: 15,
        minute: 30
      })
    }

    for (let sessionIndex = 0; sessionIndex < sessions.length; sessionIndex += 1) {
      const session = sessions[sessionIndex]
      const startDate = getDateWithTime(dayDate, session.hour, session.minute)
      const technologiesForTime: TechnologyConfig[] = [session.primaryTech]
      if (TECHNOLOGY_CONFIGS.length > 1) {
        const secondaryTechIndexBase = (dayOffset + sessionIndex + 3) % TECHNOLOGY_CONFIGS.length
        const secondaryTechnology =
          TECHNOLOGY_CONFIGS[secondaryTechIndexBase].name === session.primaryTech.name
            ? TECHNOLOGY_CONFIGS[(secondaryTechIndexBase + 1) % TECHNOLOGY_CONFIGS.length]
            : TECHNOLOGY_CONFIGS[secondaryTechIndexBase]
        technologiesForTime.push(secondaryTechnology)
      }

      for (let techIndex = 0; techIndex < technologiesForTime.length; techIndex += 1) {
        const technologyConfig = technologiesForTime[techIndex]
        const endDate = new Date(
          startDate.getTime() + technologyConfig.durationHours * 60 * 60 * 1000
        )

        // Start demo slots as fully available; bookedCount is increased by actual demo bookings.
        let bookedCount = 0
        let status: SlotStatus = 'available'

        if ((dayOffset + sessionIndex + techIndex) % 29 === 0) {
          status = 'blocked'
          bookedCount = 0
        } else if ((dayOffset + sessionIndex + techIndex) % 19 === 0) {
          status = 'full'
          bookedCount = technologyConfig.capacity
        }

        slots.push({
          id: `slot-${slotCounter}`,
          technology: technologyConfig.name,
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          capacity: technologyConfig.capacity,
          bookedCount,
          status
        })

        slotCounter += 1
      }
    }
  }

  return slots
}

// Large demo calendar: multiple slots per day for approximately 4 months.
const MOCK_SLOTS: CalendarSlot[] = generateMockSlots(120)
const DEMO_RESERVATIONS: DemoReservation[] = []
const DEMO_NOTIFICATIONS: DemoNotification[] = []
const ADMIN_AUDIT_LOGS: AdminAuditLogEntry[] = []
let reservationSequence = 1

const generateReservationCode = (): string => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const sequence = String(reservationSequence).padStart(4, '0')
  reservationSequence += 1
  return `KIRA-${year}${month}${day}-${sequence}`
}

export const appendAdminAuditLog = (
  input: Omit<AdminAuditLogEntry, 'id' | 'timestamp'>
): AdminAuditLogEntry => {
  const entry: AdminAuditLogEntry = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    ...input
  }

  ADMIN_AUDIT_LOGS.unshift(entry)

  if (ADMIN_AUDIT_LOGS.length > 500) {
    ADMIN_AUDIT_LOGS.length = 500
  }

  return entry
}

export const getAdminAuditLogs = (): AdminAuditLogEntry[] => [...ADMIN_AUDIT_LOGS]

export const appendDemoNotification = (
  input: Omit<DemoNotification, 'id' | 'timestamp' | 'channel'>
): DemoNotification => {
  const entry: DemoNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    channel: 'email-simulated',
    ...input
  }

  DEMO_NOTIFICATIONS.unshift(entry)

  if (DEMO_NOTIFICATIONS.length > 800) {
    DEMO_NOTIFICATIONS.length = 800
  }

  return entry
}

export const getDemoNotificationsForUser = (userId?: string, userEmail?: string): DemoNotification[] => {
  const normalizedEmail = userEmail?.toLowerCase()
  return DEMO_NOTIFICATIONS.filter((entry) => {
    if (userId && entry.recipient.id === userId) {
      return true
    }

    if (normalizedEmail && entry.recipient.email?.toLowerCase() === normalizedEmail) {
      return true
    }

    return false
  })
}

export const getAllDemoNotifications = (): DemoNotification[] => [...DEMO_NOTIFICATIONS]

const regenerateCalendarSlots = (): void => {
  const regeneratedSlots = generateMockSlots(120)
  MOCK_SLOTS.splice(0, MOCK_SLOTS.length, ...regeneratedSlots)
}

export const resetDemoReservationData = (): { clearedReservations: number } => {
  const clearedReservations = DEMO_RESERVATIONS.length
  DEMO_RESERVATIONS.splice(0, DEMO_RESERVATIONS.length)
  DEMO_NOTIFICATIONS.splice(0, DEMO_NOTIFICATIONS.length)

  regenerateCalendarSlots()

  return { clearedReservations }
}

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

export const updateDemoReservationStatus = (
  reservationId: string,
  status: Extract<ReservationStatus, 'approved' | 'rejected'>,
  note?: string
): DemoReservation | null => {
  const reservation = DEMO_RESERVATIONS.find((item) => item.id === reservationId)

  if (!reservation) {
    return null
  }

  if (reservation.status !== 'submitted') {
    return reservation
  }

  const now = new Date().toISOString()
  reservation.status = status
  reservation.needsInfoReason = null
  reservation.alternativeProposal = null
  reservation.userAlternativeResponse = null
  reservation.cancelledAt = null
  reservation.completedAt = null

  if (status === 'approved') {
    reservation.approvedAt = now
    reservation.rejectedAt = null
    reservation.approvalNotes = note || null
    reservation.rejectionReason = null
  } else {
    // Rejection returns reserved capacity back to linked slots.
    const relatedSlots = MOCK_SLOTS.filter((slot) => reservation.linkedSlotIds.includes(slot.id))
    relatedSlots.forEach((slot) => {
      slot.bookedCount = Math.max(0, slot.bookedCount - reservation.numberOfParticipants)
      slot.status = getSlotStatus(slot)
    })

    reservation.rejectedAt = now
    reservation.approvedAt = null
    reservation.rejectionReason = note || null
    reservation.approvalNotes = null
  }

  return reservation
}

export const getDemoReservationById = (reservationId: string): DemoReservation | null => {
  return DEMO_RESERVATIONS.find((item) => item.id === reservationId) || null
}

export const updateDemoReservationByUser = (
  reservationId: string,
  userId?: string,
  userEmail?: string,
  payload?: {
    purpose?: string
    additionalNotes?: string
    materialRequirements?: string
    truckArrivalAddress?: string
    numberOfParticipants?: number
  }
): DemoReservation | null => {
  const reservation = DEMO_RESERVATIONS.find((item) => item.id === reservationId)
  if (!reservation) {
    return null
  }

  const normalizedEmail = userEmail?.toLowerCase()
  const isOwner =
    (userId && reservation.user?.id === userId) ||
    (normalizedEmail && reservation.user?.email?.toLowerCase() === normalizedEmail)

  if (!isOwner) {
    return null
  }

  if (!['draft', 'submitted', 'needs_info', 'alternative_proposed'].includes(reservation.status)) {
    return reservation
  }

  if (payload?.purpose !== undefined) {
    reservation.purpose = payload.purpose.trim() || null
  }
  if (payload?.additionalNotes !== undefined) {
    reservation.additionalNotes = payload.additionalNotes.trim() || null
  }
  if (payload?.materialRequirements !== undefined) {
    reservation.materialRequirements = payload.materialRequirements.trim() || null
  }
  if (payload?.truckArrivalAddress !== undefined) {
    reservation.truckArrivalAddress = payload.truckArrivalAddress.trim() || null
  }

  if (payload?.numberOfParticipants !== undefined) {
    const requestedParticipants = Number(payload.numberOfParticipants)
    if (Number.isFinite(requestedParticipants) && requestedParticipants > 0) {
      const relatedSlots = MOCK_SLOTS.filter((slot) => reservation.linkedSlotIds.includes(slot.id))
      const minimumCapacity = relatedSlots.reduce((acc, slot) => {
        const availabilityWithoutThisReservation = slot.capacity - (slot.bookedCount - reservation.numberOfParticipants)
        return Math.min(acc, availabilityWithoutThisReservation)
      }, Number.MAX_SAFE_INTEGER)

      if (requestedParticipants <= minimumCapacity) {
        const diff = requestedParticipants - reservation.numberOfParticipants
        relatedSlots.forEach((slot) => {
          slot.bookedCount += diff
          slot.status = getSlotStatus(slot)
        })
        reservation.numberOfParticipants = requestedParticipants
      }
    }
  }

  return reservation
}

export const cancelDemoReservationByUser = (
  reservationId: string,
  userId?: string,
  userEmail?: string
): { reservation: DemoReservation | null; allowed: boolean; message: string } => {
  const reservation = DEMO_RESERVATIONS.find((item) => item.id === reservationId)
  if (!reservation) {
    return { reservation: null, allowed: false, message: 'Reservation not found' }
  }

  const normalizedEmail = userEmail?.toLowerCase()
  const isOwner =
    (userId && reservation.user?.id === userId) ||
    (normalizedEmail && reservation.user?.email?.toLowerCase() === normalizedEmail)

  if (!isOwner) {
    return { reservation: null, allowed: false, message: 'Unauthorized' }
  }

  const now = new Date()
  const start = new Date(reservation.startTime)
  const msDiff = start.getTime() - now.getTime()
  const daysUntilStart = msDiff / (1000 * 60 * 60 * 24)
  if (daysUntilStart < 14) {
    return {
      reservation,
      allowed: false,
      message: 'Storno je mozne najneskor 14 dni pred terminom. Kontaktujte admina.'
    }
  }

  if (['cancelled', 'rejected', 'completed'].includes(reservation.status)) {
    return { reservation, allowed: false, message: 'Rezervaciu uz nie je mozne zrusit.' }
  }

  reservation.status = 'cancelled'
  reservation.cancelledAt = new Date().toISOString()

  const relatedSlots = MOCK_SLOTS.filter((slot) => reservation.linkedSlotIds.includes(slot.id))
  relatedSlots.forEach((slot) => {
    slot.bookedCount = Math.max(0, slot.bookedCount - reservation.numberOfParticipants)
    slot.status = getSlotStatus(slot)
  })

  return { reservation, allowed: true, message: 'Rezervacia bola zrusena.' }
}

export const respondToDemoAlternativeByUser = (
  reservationId: string,
  userId: string | undefined,
  userEmail: string | undefined,
  decision: 'accept' | 'reject',
  reason?: string
): {
  code: 'ok' | 'not_found' | 'unauthorized' | 'invalid_state'
  reservation: DemoReservation | null
  message: string
} => {
  const reservation = DEMO_RESERVATIONS.find((item) => item.id === reservationId)
  if (!reservation) {
    return {
      code: 'not_found',
      reservation: null,
      message: 'Reservation not found'
    }
  }

  const normalizedEmail = userEmail?.toLowerCase()
  const isOwner =
    (userId && reservation.user?.id === userId) ||
    (normalizedEmail && reservation.user?.email?.toLowerCase() === normalizedEmail)

  if (!isOwner) {
    return {
      code: 'unauthorized',
      reservation: null,
      message: 'Unauthorized'
    }
  }

  if (reservation.status !== 'alternative_proposed' || !reservation.alternativeProposal) {
    return {
      code: 'invalid_state',
      reservation,
      message: 'Pre tuto rezervaciu nie je aktivny navrh alternativneho terminu.'
    }
  }

  if (decision === 'accept') {
    reservation.startTime = reservation.alternativeProposal.startTime
    reservation.endTime = reservation.alternativeProposal.endTime
    reservation.status = 'submitted'
    reservation.alternativeProposal = null
    reservation.needsInfoReason = null
    reservation.userAlternativeResponse = {
      decision: 'accepted',
      reason: null,
      decidedAt: new Date().toISOString()
    }

    return {
      code: 'ok',
      reservation,
      message: 'Alternativny termin bol prijaty a rezervacia bola znovu odoslana.'
    }
  }

  reservation.status = 'submitted'
  reservation.needsInfoReason = null
  reservation.userAlternativeResponse = {
    decision: 'rejected',
    reason: reason?.trim() || 'Pouzivatel odmietol navrhnuty alternativny termin.',
    decidedAt: new Date().toISOString()
  }
  reservation.alternativeProposal = null

  return {
    code: 'ok',
    reservation,
    message: 'Alternativny termin bol odmietnuty a rezervacia bola vratena adminovi na schvalenie alebo zamietnutie.'
  }
}

export const adminUpdateDemoReservationWorkflow = (
  reservationId: string,
  action: 'needs_info' | 'alternative_proposed' | 'completed',
  payload?: {
    reason?: string
    alternativeStartTime?: string
    alternativeEndTime?: string
  }
): DemoReservation | null => {
  const reservation = DEMO_RESERVATIONS.find((item) => item.id === reservationId)
  if (!reservation) {
    return null
  }

  if (action === 'needs_info') {
    if (!['submitted', 'alternative_proposed'].includes(reservation.status)) {
      return reservation
    }
    reservation.status = 'needs_info'
    reservation.needsInfoReason = payload?.reason?.trim() || 'Doplnte potrebne informacie k rezervacii.'
    return reservation
  }

  if (action === 'alternative_proposed') {
    if (!['submitted', 'needs_info'].includes(reservation.status)) {
      return reservation
    }

    const startTime = payload?.alternativeStartTime
    const endTime = payload?.alternativeEndTime
    if (!startTime || !endTime) {
      return reservation
    }

    reservation.status = 'alternative_proposed'
    reservation.alternativeProposal = {
      startTime,
      endTime,
      note: payload?.reason?.trim() || null
    }
    reservation.userAlternativeResponse = null
    return reservation
  }

  if (action === 'completed') {
    if (reservation.status !== 'approved') {
      return reservation
    }
    reservation.status = 'completed'
    reservation.completedAt = new Date().toISOString()
    return reservation
  }

  return reservation
}

const ensureAdmin = (req: Request): AuthenticatedUser | null => {
  const user = getUserFromRequest(req)

  if (!user || user.role !== 'admin') {
    return null
  }

  return user
}

const validateTechnologyPayload = (payload: TechnologyConfigPayload): { error?: string; data?: TechnologyConfig } => {
  const name = typeof payload.name === 'string' ? payload.name.trim() : ''
  const capacity = Number(payload.capacity)
  const durationHours = Number(payload.durationHours)

  if (!name) {
    return { error: 'Nazov technologie je povinny.' }
  }

  if (!Number.isFinite(capacity) || capacity < 1 || !Number.isInteger(capacity)) {
    return { error: 'Kapacita musi byt kladne cele cislo.' }
  }

  if (!Number.isFinite(durationHours) || durationHours <= 0) {
    return { error: 'Trvanie musi byt kladne cislo (v hodinach).' }
  }

  return {
    data: {
      name,
      capacity,
      durationHours
    }
  }
}

const validateAdminSlotPayload = (
  payload: AdminSlotPayload,
  mode: 'create' | 'update',
  existingSlot?: CalendarSlot
): {
  error?: string
  data?: {
    technology: string
    startTime: string
    endTime: string
    capacity: number
    status: SlotStatus
  }
} => {
  const technology = typeof payload.technology === 'string'
    ? payload.technology.trim()
    : existingSlot?.technology

  if (!technology) {
    return { error: 'Technologia je povinna.' }
  }

  const technologyConfig = TECHNOLOGY_CONFIGS.find(
    (item) => item.name.toLowerCase() === technology.toLowerCase()
  )
  if (!technologyConfig) {
    return { error: 'Vybrana technologia neexistuje.' }
  }

  const parsedStart = payload.startTime
    ? new Date(payload.startTime)
    : existingSlot
      ? new Date(existingSlot.startTime)
      : null

  if (!parsedStart || Number.isNaN(parsedStart.getTime())) {
    return { error: 'Neplatny datum a cas zaciatku.' }
  }

  if (mode === 'create') {
    const minCreateDate = new Date()
    minCreateDate.setHours(0, 0, 0, 0)
    minCreateDate.setDate(minCreateDate.getDate() + 1)

    if (parsedStart < minCreateDate) {
      return { error: 'Novy termin je mozne vytvorit najskor od zajtra.' }
    }
  }

  let parsedEnd: Date | null = null
  if (payload.endTime) {
    parsedEnd = new Date(payload.endTime)
    if (Number.isNaN(parsedEnd.getTime())) {
      return { error: 'Neplatny datum a cas konca.' }
    }
  }

  if (!parsedEnd) {
    if (mode === 'create') {
      parsedEnd = new Date(parsedStart.getTime() + technologyConfig.durationHours * 60 * 60 * 1000)
    } else if (existingSlot) {
      parsedEnd = new Date(existingSlot.endTime)
    }
  }

  if (!parsedEnd || parsedEnd <= parsedStart) {
    return { error: 'Cas konca musi byt neskor ako cas zaciatku.' }
  }

  const capacityRaw = payload.capacity ?? existingSlot?.capacity ?? technologyConfig.capacity
  const capacity = Number(capacityRaw)
  if (!Number.isFinite(capacity) || capacity < 1 || !Number.isInteger(capacity)) {
    return { error: 'Kapacita musi byt kladne cele cislo.' }
  }

  const bookedCount = existingSlot?.bookedCount ?? 0
  if (capacity < bookedCount) {
    return { error: 'Kapacita nemoze byt mensia ako aktualne obsadene miesta.' }
  }

  const status: SlotStatus = payload.status || existingSlot?.status || 'available'
  if (!['available', 'full', 'blocked'].includes(status)) {
    return { error: 'Neplatny stav slotu.' }
  }

  return {
    data: {
      technology: technologyConfig.name,
      startTime: parsedStart.toISOString(),
      endTime: parsedEnd.toISOString(),
      capacity,
      status
    }
  }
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
      note: 'Demo data: vygenerovane sloty na najblizsich 120 dni. Rezervacia aktualizuje kapacitu v pamati.'
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Nepodarilo sa nacitat sloty',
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
      data: getTechnologyNames(),
      total: TECHNOLOGY_CONFIGS.length
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Nepodarilo sa nacitat technologie'
    })
  }
})

router.get('/technology-configs', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    data: TECHNOLOGY_CONFIGS,
    total: TECHNOLOGY_CONFIGS.length
  })
})

router.post('/technology-configs', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  const validation = validateTechnologyPayload(req.body as TechnologyConfigPayload)
  if (validation.error || !validation.data) {
    return res.status(400).json({ success: false, message: validation.error })
  }

  const alreadyExists = TECHNOLOGY_CONFIGS.some(
    (item) => item.name.toLowerCase() === validation.data!.name.toLowerCase()
  )
  if (alreadyExists) {
    return res.status(409).json({ success: false, message: 'Technologia s tymto nazvom uz existuje.' })
  }

  TECHNOLOGY_CONFIGS = [...TECHNOLOGY_CONFIGS, validation.data]

  appendAdminAuditLog({
    actor: adminUser,
    action: 'technology.create',
    location: 'POST /api/calendar/technology-configs',
    entityType: 'technology',
    entityId: validation.data.name,
    summary: `Vytvorena technologia ${validation.data.name}`,
    newValues: {
      name: validation.data.name,
      capacity: validation.data.capacity,
      durationHours: validation.data.durationHours
    }
  })

  return res.status(201).json({
    success: true,
    message: 'Technologia bola pridana. Termin si admin nastavi manualne v tabu Terminy.',
    data: validation.data
  })
})

router.put('/technology-configs/:name', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  const currentName = decodeURIComponent(req.params.name)
  const existingIndex = TECHNOLOGY_CONFIGS.findIndex(
    (item) => item.name.toLowerCase() === currentName.toLowerCase()
  )

  if (existingIndex < 0) {
    return res.status(404).json({ success: false, message: 'Technologia nebola najdena.' })
  }

  const validation = validateTechnologyPayload(req.body as TechnologyConfigPayload)
  if (validation.error || !validation.data) {
    return res.status(400).json({ success: false, message: validation.error })
  }

  const duplicateName = TECHNOLOGY_CONFIGS.some(
    (item, index) =>
      index !== existingIndex && item.name.toLowerCase() === validation.data!.name.toLowerCase()
  )
  if (duplicateName) {
    return res.status(409).json({ success: false, message: 'Technologia s tymto nazvom uz existuje.' })
  }

  const oldConfig = { ...TECHNOLOGY_CONFIGS[existingIndex] }
  const updatedConfigs = [...TECHNOLOGY_CONFIGS]
  updatedConfigs[existingIndex] = validation.data
  TECHNOLOGY_CONFIGS = updatedConfigs

  if (currentName.toLowerCase() !== validation.data.name.toLowerCase()) {
    MOCK_SLOTS.forEach((slot) => {
      if (slot.technology.toLowerCase() === currentName.toLowerCase()) {
        slot.technology = validation.data!.name
      }
    })

    DEMO_RESERVATIONS.forEach((reservation) => {
      if (reservation.technology.toLowerCase() === currentName.toLowerCase()) {
        reservation.technology = validation.data!.name
      }

      reservation.selectedTechnologies = reservation.selectedTechnologies.map((technologyName) =>
        technologyName.toLowerCase() === currentName.toLowerCase()
          ? validation.data!.name
          : technologyName
      )
    })
  }

  appendAdminAuditLog({
    actor: adminUser,
    action: 'technology.update',
    location: `PUT /api/calendar/technology-configs/${encodeURIComponent(currentName)}`,
    entityType: 'technology',
    entityId: validation.data.name,
    summary: `Upravena technologia ${currentName}`,
    oldValues: {
      name: oldConfig.name,
      capacity: oldConfig.capacity,
      durationHours: oldConfig.durationHours
    },
    newValues: {
      name: validation.data.name,
      capacity: validation.data.capacity,
      durationHours: validation.data.durationHours
    }
  })

  return res.json({
    success: true,
    message: 'Technologia bola upravena. Existujuce terminy zostali zachovane.',
    data: validation.data
  })
})

router.delete('/technology-configs/:name', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  if (TECHNOLOGY_CONFIGS.length <= 1) {
    return res.status(400).json({
      success: false,
      message: 'Musi zostat aspon jedna technologia.'
    })
  }

  const targetName = decodeURIComponent(req.params.name)
  const nextConfigs = TECHNOLOGY_CONFIGS.filter(
    (item) => item.name.toLowerCase() !== targetName.toLowerCase()
  )

  if (nextConfigs.length === TECHNOLOGY_CONFIGS.length) {
    return res.status(404).json({ success: false, message: 'Technologia nebola najdena.' })
  }

  const hasTechnologySlots = MOCK_SLOTS.some(
    (slot) => slot.technology.toLowerCase() === targetName.toLowerCase()
  )
  if (hasTechnologySlots) {
    return res.status(400).json({
      success: false,
      message: 'Technologia ma existujuce terminy v kalendari. Najskor ich odstran v tabu Terminy.'
    })
  }

  const hasTechnologyReservations = DEMO_RESERVATIONS.some((reservation) =>
    reservation.selectedTechnologies.some(
      (technologyName) => technologyName.toLowerCase() === targetName.toLowerCase()
    )
  )
  if (hasTechnologyReservations) {
    return res.status(400).json({
      success: false,
      message: 'Technologia je pouzita v rezervaciach. Najskor vycisti rezervacie.'
    })
  }

  TECHNOLOGY_CONFIGS = nextConfigs

  appendAdminAuditLog({
    actor: adminUser,
    action: 'technology.delete',
    location: `DELETE /api/calendar/technology-configs/${encodeURIComponent(targetName)}`,
    entityType: 'technology',
    entityId: targetName,
    summary: `Odstranena technologia ${targetName}`
  })

  return res.json({
    success: true,
    message: 'Technologia bola odstranena.'
  })
})

router.post('/admin-slots', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  const validation = validateAdminSlotPayload(req.body as AdminSlotPayload, 'create')
  if (validation.error || !validation.data) {
    return res.status(400).json({ success: false, message: validation.error })
  }

  const duplicate = MOCK_SLOTS.find(
    (slot) =>
      slot.technology.toLowerCase() === validation.data!.technology.toLowerCase() &&
      slot.startTime === validation.data!.startTime
  )

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: 'Slot pre tuto technologiu v danom case uz existuje.'
    })
  }

  const newSlotNumber =
    MOCK_SLOTS.reduce((max, slot) => {
      const parsed = Number(slot.id.replace('slot-', ''))
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max
    }, 0) + 1

  const newSlot: CalendarSlot = {
    id: `slot-${newSlotNumber}`,
    technology: validation.data.technology,
    startTime: validation.data.startTime,
    endTime: validation.data.endTime,
    capacity: validation.data.capacity,
    bookedCount: 0,
    status: validation.data.status
  }

  MOCK_SLOTS.push(newSlot)

  appendAdminAuditLog({
    actor: adminUser,
    action: 'slot.create',
    location: 'POST /api/calendar/admin-slots',
    entityType: 'slot',
    entityId: newSlot.id,
    summary: `Vytvoreny termin ${newSlot.technology}`,
    newValues: {
      technology: newSlot.technology,
      startTime: newSlot.startTime,
      endTime: newSlot.endTime,
      capacity: newSlot.capacity,
      status: newSlot.status
    }
  })

  return res.status(201).json({
    success: true,
    message: 'Termin bol ulozeny do kalendara.',
    data: {
      ...newSlot,
      status: getSlotStatus(newSlot)
    }
  })
})

router.put('/admin-slots/:id', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  const slot = MOCK_SLOTS.find((item) => item.id === req.params.id)
  if (!slot) {
    return res.status(404).json({ success: false, message: 'Slot nebol najdeny.' })
  }

  const validation = validateAdminSlotPayload(req.body as AdminSlotPayload, 'update', slot)
  if (validation.error || !validation.data) {
    return res.status(400).json({ success: false, message: validation.error })
  }

  const duplicate = MOCK_SLOTS.find(
    (item) =>
      item.id !== slot.id &&
      item.technology.toLowerCase() === validation.data!.technology.toLowerCase() &&
      item.startTime === validation.data!.startTime
  )

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: 'Slot pre tuto technologiu v danom case uz existuje.'
    })
  }

  const oldSlot = {
    technology: slot.technology,
    startTime: slot.startTime,
    endTime: slot.endTime,
    capacity: slot.capacity,
    status: slot.status
  }

  slot.technology = validation.data.technology
  slot.startTime = validation.data.startTime
  slot.endTime = validation.data.endTime
  slot.capacity = validation.data.capacity
  slot.status = validation.data.status
  slot.status = getSlotStatus(slot)

  appendAdminAuditLog({
    actor: adminUser,
    action: 'slot.update',
    location: `PUT /api/calendar/admin-slots/${slot.id}`,
    entityType: 'slot',
    entityId: slot.id,
    summary: `Upraveny termin ${slot.technology}`,
    oldValues: oldSlot,
    newValues: {
      technology: slot.technology,
      startTime: slot.startTime,
      endTime: slot.endTime,
      capacity: slot.capacity,
      status: slot.status
    }
  })

  return res.json({
    success: true,
    message: 'Termin bol upraveny.',
    data: {
      ...slot,
      status: getSlotStatus(slot)
    }
  })
})

router.delete('/admin-slots/:id', (req: Request, res: Response) => {
  const adminUser = ensureAdmin(req)
  if (!adminUser) {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }

  const slotIndex = MOCK_SLOTS.findIndex((item) => item.id === req.params.id)
  if (slotIndex < 0) {
    return res.status(404).json({ success: false, message: 'Slot nebol najdeny.' })
  }

  const slot = MOCK_SLOTS[slotIndex]
  if (slot.bookedCount > 0) {
    return res.status(400).json({
      success: false,
      message: 'Slot obsahuje rezervacie. Najskor vymazte alebo resetujte rezervacie.'
    })
  }

  const deletedSlot = {
    id: slot.id,
    technology: slot.technology,
    startTime: slot.startTime,
    endTime: slot.endTime,
    capacity: slot.capacity,
    status: slot.status
  }

  MOCK_SLOTS.splice(slotIndex, 1)

  appendAdminAuditLog({
    actor: adminUser,
    action: 'slot.delete',
    location: `DELETE /api/calendar/admin-slots/${deletedSlot.id}`,
    entityType: 'slot',
    entityId: deletedSlot.id,
    summary: `Odstraneny termin ${deletedSlot.technology}`,
    oldValues: deletedSlot
  })

  return res.json({
    success: true,
    message: 'Termin bol odstraneny z kalendara.'
  })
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
        message: 'Slot nebol najdeny'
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
      message: 'Nepodarilo sa nacitat slot'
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
    const truckArrivalAddress =
      typeof payload.truckArrivalAddress === 'string' ? payload.truckArrivalAddress.trim() : ''
    const withinTtsk = payload.withinTtsk === true

    const slot = MOCK_SLOTS.find((item) => item.id === id)

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot nebol najdeny'
      })
    }

    const submittedTechnologies = Array.isArray(payload.selectedTechnologies)
      ? payload.selectedTechnologies
          .filter((tech): tech is string => typeof tech === 'string')
          .map((tech) => tech.trim())
          .filter((tech) => tech.length > 0)
      : []
    const selectedTechnologies = Array.from(new Set([slot.technology, ...submittedTechnologies]))

    slot.status = getSlotStatus(slot)

    if (slot.status === 'blocked') {
      return res.status(400).json({
        success: false,
        message: 'Tento slot je blokovany a nie je mozne ho rezervovat.'
      })
    }

    if (!Number.isInteger(numberOfParticipants) || numberOfParticipants < 1) {
      return res.status(400).json({
        success: false,
        message: 'Neplatny pocet ucastnikov'
      })
    }

    if (!Number.isInteger(reservationDays) || reservationDays < BOOKING_RULES.minDays) {
      return res.status(400).json({
        success: false,
        message: `Rezervacia musi byt aspon na ${BOOKING_RULES.minDays} den/dni`
      })
    }

    if (eventType !== 'school' && eventType !== 'public') {
      return res.status(400).json({
        success: false,
        message: 'Neplatny typ podujatia. Pouzite "school" alebo "public".'
      })
    }

    if (!withinTtsk) {
      return res.status(400).json({
        success: false,
        message: 'Prevoz privesu je momentalne podporeny iba v ramci TTSK.'
      })
    }

    const hasUnknownTechnology = selectedTechnologies.some(
      (technologyName) => !getTechnologyNames().includes(technologyName)
    )
    if (hasUnknownTechnology) {
      return res.status(400).json({
        success: false,
        message: 'Rezervacia obsahuje neplatnu technologiu.'
      })
    }

    const parsedTime = parseTimeToHourMinute(requestedArrivalTime)
    if (!parsedTime) {
      return res.status(400).json({
        success: false,
        message: 'Neplatny format casu prichodu. Pouzite HH:mm.'
      })
    }

    const requestedHourDecimal = parsedTime.hour + parsedTime.minute / 60
    if (requestedHourDecimal < BOOKING_RULES.firstDayArrivalNotBeforeHour) {
      return res.status(400).json({
        success: false,
        message: `Prichod v prvy den ma byt od ${BOOKING_RULES.firstDayArrivalNotBeforeHour}:00.`
      })
    }

    if (!truckArrivalAddress) {
      return res.status(400).json({
        success: false,
        message: 'Adresa prichodu kamiona je povinna.'
      })
    }

    const relatedSlots = MOCK_SLOTS.filter((item) => item.startTime === slot.startTime)

    const requiredSlots: CalendarSlot[] = []
    let minimumAvailableSpaces = Number.MAX_SAFE_INTEGER
    for (const technologyName of selectedTechnologies) {
      const requiredSlot = relatedSlots.find((item) => item.technology === technologyName)

      if (!requiredSlot) {
        return res.status(400).json({
          success: false,
          message: `Technologia ${technologyName} nie je dostupna v tomto termine.`
        })
      }

      requiredSlot.status = getSlotStatus(requiredSlot)

      if (requiredSlot.status === 'blocked') {
        return res.status(400).json({
          success: false,
          message: `Technologia ${technologyName} je v tomto termine blokovana.`
        })
      }

      const technologyAvailableSpaces = requiredSlot.capacity - requiredSlot.bookedCount
      if (technologyAvailableSpaces <= 0) {
        return res.status(400).json({
          success: false,
          message: `Technologia ${technologyName} nema volne miesta v tomto termine.`
        })
      }

      minimumAvailableSpaces = Math.min(minimumAvailableSpaces, technologyAvailableSpaces)

      requiredSlots.push(requiredSlot)
    }

    const warnings: string[] = []
    let effectiveParticipants = numberOfParticipants

    if (numberOfParticipants > minimumAvailableSpaces) {
      effectiveParticipants = minimumAvailableSpaces
      warnings.push(
        `Pozadovany pocet ${numberOfParticipants} bol upraveny na ${effectiveParticipants} podla volnej kapacity v termine.`
      )
    }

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

    // Apply booking on all selected technologies for the same time window.
    for (const requiredSlot of requiredSlots) {
      requiredSlot.bookedCount += effectiveParticipants
      requiredSlot.status = getSlotStatus(requiredSlot)
    }

    const requestUser = getUserFromRequest(req)
    const reservation: DemoReservation = {
      id: `res-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      reservationCode: generateReservationCode(),
      slotId: slot.id,
      technology: slot.technology,
      selectedTechnologies,
      linkedSlotIds: requiredSlots.map((requiredSlot) => requiredSlot.id),
      startTime: slot.startTime,
      endTime: slot.endTime,
      numberOfParticipants: effectiveParticipants,
      reservationDays,
      eventType,
      requestedArrivalTime,
      truckArrivalAddress,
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
            schoolName: requestUser.email || 'Skolsky ucet'
          }
        : undefined
    }

    DEMO_RESERVATIONS.push(reservation)

    appendAdminAuditLog({
      actor: requestUser || {},
      action: 'reservation.submit',
      location: `POST /api/calendar/${slot.id}/book`,
      entityType: 'reservation',
      entityId: reservation.reservationCode,
      summary: `Vytvorena rezervacia ID ${reservation.reservationCode}; termin: ${reservation.startTime} -> ${reservation.endTime}; technologie: ${reservation.selectedTechnologies.join(', ')}`,
      newValues: {
        status: reservation.status,
        reservationCode: reservation.reservationCode,
        reservationWhen: `${reservation.startTime} -> ${reservation.endTime}`,
        reservationTechnologies: reservation.selectedTechnologies,
        numberOfParticipants: reservation.numberOfParticipants,
        createdAt: reservation.createdAt
      }
    })

    appendDemoNotification({
      type: 'reservation-submitted',
      recipient: {
        id: reservation.user?.id,
        email: reservation.user?.email
      },
      reservationId: reservation.id,
      reservationCode: reservation.reservationCode,
      subject: `Prijatie ziadosti ${reservation.reservationCode}`,
      message: 'Vasa rezervacia bola prijata a caka na schvalenie administratora.'
    })

    return res.json({
      success: true,
      message: 'Rezervacia bola uspesne overena a slot bol rezervovany.',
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
      },
      selectedTechnologySlotsAfterBooking: requiredSlots.map((requiredSlot) => ({
        id: requiredSlot.id,
        technology: requiredSlot.technology,
        capacity: requiredSlot.capacity,
        bookedCount: requiredSlot.bookedCount,
        remainingSpaces: requiredSlot.capacity - requiredSlot.bookedCount,
        status: getSlotStatus(requiredSlot)
      }))
    })
  } catch (error) {
    console.error('Calendar booking error:', error)
    return res.status(500).json({
      success: false,
      message: 'Nepodarilo sa rezervovat slot',
      error: process.env.NODE_ENV === 'development' ? String(error) : undefined
    })
  }
})

export default router
