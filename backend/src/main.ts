import express, { NextFunction, Request, Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import compression from 'compression'
import jwt from 'jsonwebtoken'
import calendarRoutes, {
  adminUpdateDemoReservationWorkflow,
  appendAdminAuditLog,
  appendDemoNotification,
  cancelDemoReservationByUser,
  getAdminAuditLogs,
  getAllDemoNotifications,
  getAllDemoReservations,
  getDemoReservationById,
  getDemoNotificationsForUser,
  getDemoReservationsForUser,
  respondToDemoAlternativeByUser,
  resetDemoReservationData,
  updateDemoReservationByUser,
  updateDemoReservationStatus
} from './routes/calendar'
import authRoutes from './routes/authDemo'
// import { AppDataSource } from '@config/database'
// import { errorHandler } from '@middlewares/errorHandler'
// import { apiLimiter } from '@middlewares/rateLimiter'

dotenv.config()

const app = express()
const PORT = Number(process.env.BACKEND_PORT || 3000)
const JWT_SECRET = process.env.JWT_SECRET || 'secret'

interface DecodedToken {
  id?: string
  email?: string
  role?: string
}

const escapeCsv = (value: unknown): string => {
  const raw = value === null || value === undefined ? '' : String(value)
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`
  }
  return raw
}

const formatIcsTimestamp = (isoDate: string): string => {
  const date = new Date(isoDate)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')
  const seconds = String(date.getUTCSeconds()).padStart(2, '0')
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`
}

const buildReservationIcs = (reservation: {
  id: string
  reservationCode?: string
  technology: string
  selectedTechnologies: string[]
  startTime: string
  endTime: string
  purpose?: string | null
}): string => {
  const uid = `${reservation.reservationCode || reservation.id}@kira-demo.local`
  const nowStamp = formatIcsTimestamp(new Date().toISOString())
  const startStamp = formatIcsTimestamp(reservation.startTime)
  const endStamp = formatIcsTimestamp(reservation.endTime)
  const technologies = reservation.selectedTechnologies.length > 0
    ? reservation.selectedTechnologies.join(', ')
    : reservation.technology
  const summary = `KIRA rezervacia ${reservation.reservationCode || reservation.id}`
  const description = [
    `Technologie: ${technologies}`,
    `Ucel: ${reservation.purpose || 'Nezadany'}`,
    `Demo ICS subor - simulovana pozvanka`
  ].join('\\n')

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KIRA//Demo Reservation//SK',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'LOCATION:STEM naves - demo',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n')
}

const getReservationTechnologiesForLog = (reservation: {
  technology?: string
  selectedTechnologies?: string[]
}): string => {
  const technologies = Array.isArray(reservation.selectedTechnologies) && reservation.selectedTechnologies.length > 0
    ? reservation.selectedTechnologies
    : reservation.technology
      ? [reservation.technology]
      : []

  return technologies.join(', ')
}

const getReservationWhenForLog = (reservation: {
  startTime?: string
  endTime?: string
}): string => {
  if (!reservation.startTime || !reservation.endTime) {
    return 'neznamy termin'
  }

  return `${reservation.startTime} -> ${reservation.endTime}`
}

const getUserFromRequest = (req: Request): DecodedToken | null => {
  const authorization = req.headers.authorization

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return null
  }

  const token = authorization.slice(7).trim()
  if (!token) {
    return null
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as Record<string, unknown>
    return {
      id: typeof decoded.id === 'string' ? decoded.id : undefined,
      email: typeof decoded.email === 'string' ? decoded.email : undefined,
      role: typeof decoded.role === 'string' ? decoded.role : undefined
    }
  } catch {
    return null
  }
}

// Middleware
app.use(helmet())
app.use(cors())
app.use(compression())
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ limit: '10mb', extended: true }))

// Rate limiting (to be implemented)
// app.use('/api/', apiLimiter)

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date() })
})

// API Info
app.get('/api', (_req: Request, res: Response) => {
  res.json({
    message: 'KIRA Workshop Reservation System API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: 'GET /health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        verifyEmail: 'POST /api/auth/verify-email',
        forgotPassword: 'POST /api/auth/forgot-password'
      },
      reservations: {
        getAll: 'GET /api/reservations',
        getMy: 'GET /api/reservations/me',
        updateMine: 'PATCH /api/reservations/:id',
        cancelMine: 'DELETE /api/reservations/:id',
        approve: 'POST /api/reservations/:id/approve',
        reject: 'POST /api/reservations/:id/reject',
        needsInfo: 'POST /api/reservations/:id/request-info',
        proposeAlternative: 'POST /api/reservations/:id/propose-alternative',
        acceptAlternative: 'POST /api/reservations/:id/accept-alternative',
        rejectAlternative: 'POST /api/reservations/:id/reject-alternative',
        markCompleted: 'POST /api/reservations/:id/complete',
        exportCsv: 'GET /api/exports/reservations.csv',
        downloadIcs: 'GET /api/reservations/:id/ics'
      },
      technologies: 'GET /api/technologies',
      calendar: {
        getSlots: 'GET /api/calendar',
        getTechnologies: 'GET /api/calendar/technologies',
        getBusinessRules: 'GET /api/calendar/business-rules',
        bookSlot: 'POST /api/calendar/:id/book'
      },
      admin: {
        dashboard: 'GET /api/admin/dashboard',
        auditLogs: 'GET /api/admin/audit-logs'
      }
    }
  })
})

// API Routes (demo mode)
app.use('/api/auth', authRoutes)

app.get('/api/reservations/me', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const reservations = getDemoReservationsForUser(user.id, user.email)

  return res.json({
    success: true,
    data: reservations,
    total: reservations.length
  })
})

app.get('/api/notifications/me', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const notifications = getDemoNotificationsForUser(user.id, user.email)
  return res.json({
    success: true,
    data: notifications,
    total: notifications.length
  })
})

app.get('/api/reservations', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const reservations = getAllDemoReservations()

  return res.json({
    success: true,
    data: reservations,
    total: reservations.length
  })
})

app.post('/api/reservations/:id/approve', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const reservationId = req.params.id
  const approvalNotes =
    typeof req.body?.approvalNotes === 'string' ? req.body.approvalNotes.trim() : undefined

  const updated = updateDemoReservationStatus(reservationId, 'approved', approvalNotes)
  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  if (updated.status !== 'approved') {
    return res.status(409).json({
      error: 'Reservation cannot be approved in current state',
      reservation: updated
    })
  }

  const reservationAuditId = updated.reservationCode || reservationId

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.approve',
    location: `POST /api/reservations/${reservationId}/approve`,
    entityType: 'reservation',
    entityId: reservationAuditId,
    summary: `Akceptovana rezervacia ID ${reservationAuditId}; termin: ${getReservationWhenForLog(updated)}; technologie: ${getReservationTechnologiesForLog(updated)}`,
    newValues: {
      status: updated.status,
      reservationCode: updated.reservationCode || null,
      approvalNotes: updated.approvalNotes || null,
      reservationWhen: getReservationWhenForLog(updated),
      reservationTechnologies: getReservationTechnologiesForLog(updated)
    }
  })

  appendDemoNotification({
    type: 'reservation-approved',
    recipient: {
      id: updated.user?.id,
      email: updated.user?.email
    },
    reservationId: updated.id,
    reservationCode: updated.reservationCode,
    subject: `Rezervacia ${updated.reservationCode || updated.id} bola schvalena`,
    message: `Vasa rezervacia bola schvalena. Termin: ${updated.startTime}`
  })

  return res.json({
    success: true,
    message: 'Reservation approved',
    data: updated
  })
})

app.post('/api/reservations/:id/reject', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const reservationId = req.params.id
  const rejectionReason =
    typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim() : undefined

  const updated = updateDemoReservationStatus(reservationId, 'rejected', rejectionReason)
  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  if (updated.status !== 'rejected') {
    return res.status(409).json({
      error: 'Reservation cannot be rejected in current state',
      reservation: updated
    })
  }

  const reservationAuditId = updated.reservationCode || reservationId

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.reject',
    location: `POST /api/reservations/${reservationId}/reject`,
    entityType: 'reservation',
    entityId: reservationAuditId,
    summary: `Zamietnuta rezervacia ID ${reservationAuditId}; termin: ${getReservationWhenForLog(updated)}; technologie: ${getReservationTechnologiesForLog(updated)}`,
    newValues: {
      status: updated.status,
      reservationCode: updated.reservationCode || null,
      rejectionReason: updated.rejectionReason || null,
      reservationWhen: getReservationWhenForLog(updated),
      reservationTechnologies: getReservationTechnologiesForLog(updated)
    }
  })

  appendDemoNotification({
    type: 'reservation-rejected',
    recipient: {
      id: updated.user?.id,
      email: updated.user?.email
    },
    reservationId: updated.id,
    reservationCode: updated.reservationCode,
    subject: `Rezervacia ${updated.reservationCode || updated.id} bola zamietnuta`,
    message: updated.rejectionReason || 'Rezervacia bola zamietnuta administratorom.'
  })

  return res.json({
    success: true,
    message: 'Reservation rejected',
    data: updated
  })
})

app.post('/api/reservations/reset', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const result = resetDemoReservationData()

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.reset',
    location: 'POST /api/reservations/reset',
    entityType: 'reservation',
    summary: 'Vymazane demo rezervacie',
    newValues: {
      clearedReservations: result.clearedReservations
    }
  })

  return res.json({
    success: true,
    message: 'All demo reservations were reset',
    clearedReservations: result.clearedReservations
  })
})

app.patch('/api/reservations/:id', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const reservationId = req.params.id
  const updated = updateDemoReservationByUser(reservationId, user.id, user.email, {
    purpose: typeof req.body?.purpose === 'string' ? req.body.purpose : undefined,
    additionalNotes:
      typeof req.body?.additionalNotes === 'string' ? req.body.additionalNotes : undefined,
    materialRequirements:
      typeof req.body?.materialRequirements === 'string' ? req.body.materialRequirements : undefined,
    truckArrivalAddress:
      typeof req.body?.truckArrivalAddress === 'string' ? req.body.truckArrivalAddress : undefined,
    numberOfParticipants:
      typeof req.body?.numberOfParticipants === 'number'
        ? req.body.numberOfParticipants
        : undefined
  })

  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  appendDemoNotification({
    type: 'reservation-updated',
    recipient: {
      id: updated.user?.id,
      email: updated.user?.email
    },
    reservationId: updated.id,
    reservationCode: updated.reservationCode,
    subject: `Rezervacia ${updated.reservationCode || updated.id} bola upravena`,
    message: 'Uprava rezervacie bola v demo systeme uspesne ulozena.'
  })

  return res.json({
    success: true,
    message: 'Reservation updated',
    data: updated
  })
})

app.delete('/api/reservations/:id', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const result = cancelDemoReservationByUser(req.params.id, user.id, user.email)
  if (!result.reservation) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  if (!result.allowed) {
    return res.status(409).json({
      error: result.message,
      reservation: result.reservation
    })
  }

  appendDemoNotification({
    type: 'reservation-cancelled',
    recipient: {
      id: result.reservation.user?.id,
      email: result.reservation.user?.email
    },
    reservationId: result.reservation.id,
    reservationCode: result.reservation.reservationCode,
    subject: `Rezervacia ${result.reservation.reservationCode || result.reservation.id} bola zrusena`,
    message: 'Rezervacia bola zrusena podla storno podmienok demo verzie.'
  })

  return res.json({
    success: true,
    message: result.message,
    data: result.reservation
  })
})

app.post('/api/reservations/:id/request-info', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const updated = adminUpdateDemoReservationWorkflow(req.params.id, 'needs_info', {
    reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined
  })

  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.request-info',
    location: `POST /api/reservations/${req.params.id}/request-info`,
    entityType: 'reservation',
    entityId: updated.reservationCode || updated.id,
    summary: `Rezervacia ${updated.reservationCode || updated.id} vratena na doplnenie; termin: ${getReservationWhenForLog(updated)}; technologie: ${getReservationTechnologiesForLog(updated)}`,
    newValues: {
      status: updated.status,
      reason: updated.needsInfoReason || null,
      reservationWhen: getReservationWhenForLog(updated),
      reservationTechnologies: getReservationTechnologiesForLog(updated)
    }
  })

  appendDemoNotification({
    type: 'reservation-needs-info',
    recipient: {
      id: updated.user?.id,
      email: updated.user?.email
    },
    reservationId: updated.id,
    reservationCode: updated.reservationCode,
    subject: `Doplnenie udajov k rezervacii ${updated.reservationCode || updated.id}`,
    message: updated.needsInfoReason || 'Administrator poziadal o doplnenie informacii.'
  })

  return res.json({ success: true, data: updated })
})

app.post('/api/reservations/:id/propose-alternative', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const start = typeof req.body?.alternativeStartTime === 'string' ? req.body.alternativeStartTime : ''
  const end = typeof req.body?.alternativeEndTime === 'string' ? req.body.alternativeEndTime : ''
  if (!start || !end) {
    return res.status(400).json({ error: 'alternativeStartTime and alternativeEndTime are required' })
  }

  const updated = adminUpdateDemoReservationWorkflow(req.params.id, 'alternative_proposed', {
    reason: typeof req.body?.reason === 'string' ? req.body.reason : undefined,
    alternativeStartTime: start,
    alternativeEndTime: end
  })

  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.propose-alternative',
    location: `POST /api/reservations/${req.params.id}/propose-alternative`,
    entityType: 'reservation',
    entityId: updated.reservationCode || updated.id,
    summary: `Navrhnuty alternativny termin pre ${updated.reservationCode || updated.id}; povodny termin: ${getReservationWhenForLog(updated)}; technologie: ${getReservationTechnologiesForLog(updated)}`,
    newValues: {
      status: updated.status,
      alternativeProposal: updated.alternativeProposal || null,
      reservationWhen: getReservationWhenForLog(updated),
      reservationTechnologies: getReservationTechnologiesForLog(updated)
    }
  })

  appendDemoNotification({
    type: 'reservation-alternative-proposed',
    recipient: {
      id: updated.user?.id,
      email: updated.user?.email
    },
    reservationId: updated.id,
    reservationCode: updated.reservationCode,
    subject: `Alternativny termin pre ${updated.reservationCode || updated.id}`,
    message:
      updated.alternativeProposal
        ? `Navrh terminu: ${updated.alternativeProposal.startTime} - ${updated.alternativeProposal.endTime}`
        : 'Administrator navrhol alternativny termin.'
  })

  return res.json({ success: true, data: updated })
})

app.post('/api/reservations/:id/complete', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const updated = adminUpdateDemoReservationWorkflow(req.params.id, 'completed')
  if (!updated) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.complete',
    location: `POST /api/reservations/${req.params.id}/complete`,
    entityType: 'reservation',
    entityId: updated.reservationCode || updated.id,
    summary: `Rezervacia ${updated.reservationCode || updated.id} oznacena ako prebehla; termin: ${getReservationWhenForLog(updated)}; technologie: ${getReservationTechnologiesForLog(updated)}`,
    newValues: {
      status: updated.status,
      completedAt: updated.completedAt || null,
      reservationWhen: getReservationWhenForLog(updated),
      reservationTechnologies: getReservationTechnologiesForLog(updated)
    }
  })

  return res.json({ success: true, data: updated })
})

app.post('/api/reservations/:id/accept-alternative', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const result = respondToDemoAlternativeByUser(req.params.id, user.id, user.email, 'accept')
  if (result.code === 'not_found') {
    return res.status(404).json({ error: result.message })
  }

  if (result.code === 'unauthorized') {
    return res.status(403).json({ error: result.message })
  }

  if (result.code === 'invalid_state') {
    return res.status(409).json({ error: result.message, reservation: result.reservation })
  }

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.accept-alternative-by-user',
    location: `POST /api/reservations/${req.params.id}/accept-alternative`,
    entityType: 'reservation',
    entityId: result.reservation?.reservationCode || result.reservation?.id,
    summary: `Pouzivatel akceptoval alternativu pre ${result.reservation?.reservationCode || result.reservation?.id}; novy termin: ${getReservationWhenForLog(result.reservation || {})}; technologie: ${getReservationTechnologiesForLog(result.reservation || {})}`,
    newValues: {
      status: result.reservation?.status,
      startTime: result.reservation?.startTime,
      endTime: result.reservation?.endTime,
      reservationWhen: getReservationWhenForLog(result.reservation || {}),
      reservationTechnologies: getReservationTechnologiesForLog(result.reservation || {})
    }
  })

  appendDemoNotification({
    type: 'reservation-alternative-accepted',
    recipient: {
      id: result.reservation?.user?.id,
      email: result.reservation?.user?.email
    },
    reservationId: result.reservation?.id || req.params.id,
    reservationCode: result.reservation?.reservationCode,
    subject: `Alternativny termin prijaty pre ${result.reservation?.reservationCode || req.params.id}`,
    message: 'Alternativny termin bol akceptovany a rezervacia je znovu v stave odoslana.'
  })

  return res.json({ success: true, message: result.message, data: result.reservation })
})

app.post('/api/reservations/:id/reject-alternative', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined
  const result = respondToDemoAlternativeByUser(req.params.id, user.id, user.email, 'reject', reason)
  if (result.code === 'not_found') {
    return res.status(404).json({ error: result.message })
  }

  if (result.code === 'unauthorized') {
    return res.status(403).json({ error: result.message })
  }

  if (result.code === 'invalid_state') {
    return res.status(409).json({ error: result.message, reservation: result.reservation })
  }

  appendAdminAuditLog({
    actor: user,
    action: 'reservation.reject-alternative-by-user',
    location: `POST /api/reservations/${req.params.id}/reject-alternative`,
    entityType: 'reservation',
    entityId: result.reservation?.reservationCode || result.reservation?.id,
    summary: `Pouzivatel odmietol alternativu pre ${result.reservation?.reservationCode || result.reservation?.id}; termin: ${getReservationWhenForLog(result.reservation || {})}; technologie: ${getReservationTechnologiesForLog(result.reservation || {})}`,
    newValues: {
      status: result.reservation?.status,
      needsInfoReason: result.reservation?.needsInfoReason || null,
      reservationWhen: getReservationWhenForLog(result.reservation || {}),
      reservationTechnologies: getReservationTechnologiesForLog(result.reservation || {})
    }
  })

  appendDemoNotification({
    type: 'reservation-alternative-rejected',
    recipient: {
      id: result.reservation?.user?.id,
      email: result.reservation?.user?.email
    },
    reservationId: result.reservation?.id || req.params.id,
    reservationCode: result.reservation?.reservationCode,
    subject: `Alternativny termin odmietnuty pre ${result.reservation?.reservationCode || req.params.id}`,
    message: result.reservation?.needsInfoReason || 'Alternativny termin bol odmietnuty pouzivatelom.'
  })

  return res.json({ success: true, message: result.message, data: result.reservation })
})

app.get('/api/reservations/:id/ics', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const reservation = getDemoReservationById(req.params.id)
  if (!reservation) {
    return res.status(404).json({ error: 'Reservation not found' })
  }

  const isOwner = reservation.user?.id === user.id || reservation.user?.email?.toLowerCase() === user.email?.toLowerCase()
  if (!isOwner && user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const ics = buildReservationIcs(reservation)
  const filename = `${reservation.reservationCode || reservation.id}.ics`

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  return res.send(ics)
})

app.get('/api/exports/reservations.csv', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const rows = getAllDemoReservations().map((reservation) => [
    reservation.reservationCode || reservation.id,
    reservation.status,
    reservation.user?.schoolName || '',
    reservation.user?.email || '',
    reservation.startTime,
    reservation.endTime,
    reservation.numberOfParticipants,
    reservation.selectedTechnologies.join('; '),
    reservation.createdAt,
    reservation.approvedAt || '',
    reservation.rejectedAt || '',
    reservation.cancelledAt || '',
    reservation.completedAt || ''
  ])

  const header = [
    'reservationCode',
    'status',
    'schoolName',
    'email',
    'startTime',
    'endTime',
    'participants',
    'technologies',
    'createdAt',
    'approvedAt',
    'rejectedAt',
    'cancelledAt',
    'completedAt'
  ]

  const csvContent = [header, ...rows]
    .map((row) => row.map((value) => escapeCsv(value)).join(','))
    .join('\n')

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="reservations-demo-export.csv"')
  return res.send(csvContent)
})

app.get('/api/admin/notifications', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const notifications = getAllDemoNotifications()
  return res.json({
    success: true,
    data: notifications,
    total: notifications.length
  })
})

app.use('/api/reservations', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Reservations endpoint not implemented in demo mode for this route' })
})

app.use('/api/technologies', (_req: Request, res: Response) => {
  res.json({ message: 'Technologies routes coming soon' })
})

app.use('/api/calendar', calendarRoutes)

app.get('/api/admin/audit-logs', (req: Request, res: Response) => {
  const user = getUserFromRequest(req)

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' })
  }

  const logs = getAdminAuditLogs()

  return res.json({
    success: true,
    data: logs,
    total: logs.length
  })
})

app.use('/api/users', (_req: Request, res: Response) => {
  res.json({ message: 'Users routes coming soon' })
})

app.use('/api/admin', (_req: Request, res: Response) => {
  res.json({ message: 'Admin routes coming soon' })
})

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found', path: req.url })
})

// Error handler (built-in)
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err)
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    status: err.status || 500
  })
})

// Initialize database and start server
const startServer = async () => {
  try {
    // Database initialization temporarily disabled - configure in .env and uncomment when ready
    // await AppDataSource.initialize()
    // console.log('Database connection established')

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║     KIRA Backend API Server                                ║
╚════════════════════════════════════════════════════════════╝
✓ Server running: http://localhost:${PORT}
✓ Environment: ${process.env.NODE_ENV || 'development'}
✓ API Info: http://localhost:${PORT}/api
✓ Health Check: http://localhost:${PORT}/health
✓ Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}
✓ Database: ${process.env.DB_HOST || 'Not configured - set up when ready'}
`)
    })

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('\nShutting down gracefully...')
      server.close(() => {
        console.log('Server closed')
        process.exit(0)
      })
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()

export default app
