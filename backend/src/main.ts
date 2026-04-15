import express, { NextFunction, Request, Response } from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import compression from 'compression'
import jwt from 'jsonwebtoken'
import calendarRoutes, {
  appendAdminAuditLog,
  getAdminAuditLogs,
  getAllDemoReservations,
  getDemoReservationsForUser,
  resetDemoReservationData,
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
        create: 'POST /api/reservations',
        approve: 'POST /api/reservations/:id/approve',
        exportPdf: 'GET /api/reservations/:id/pdf'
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
    summary: `Akceptovana rezervacia ID ${reservationAuditId}`,
    newValues: {
      status: updated.status,
      reservationCode: updated.reservationCode || null,
      approvalNotes: updated.approvalNotes || null
    }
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
    summary: `Zamietnuta rezervacia ID ${reservationAuditId}`,
    newValues: {
      status: updated.status,
      reservationCode: updated.reservationCode || null,
      rejectionReason: updated.rejectionReason || null
    }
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
