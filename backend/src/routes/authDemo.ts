import { Router, Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import fs from 'fs/promises'
import path from 'path'

type UserRole = 'user' | 'admin'

interface DemoUser {
  id: string
  email: string
  passwordHash: string
  firstName: string
  lastName: string
  schoolName: string
  schoolCity: string
  schoolAddress?: string
  schoolIco?: string
  contactPerson: string
  contactPhone: string
  role: UserRole
  emailVerified: boolean
  active: boolean
  gdprConsent: boolean
  createdAt: string
  updatedAt: string
  verificationToken?: string | null
  passwordResetToken?: string | null
  passwordResetTokenExpiry?: string | null
}

interface RegisterBody {
  email?: string
  password?: string
  firstName?: string
  lastName?: string
  schoolName?: string
  schoolCity?: string
  schoolAddress?: string
  schoolIco?: string
  contactPerson?: string
  contactPhone?: string
  gdprConsent?: boolean
}

interface LoginBody {
  email?: string
  password?: string
}

interface VerifyBody {
  token?: string
}

interface ResetBody {
  token?: string
  password?: string
}

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET || 'secret'
const ADMIN_DEFAULT_EMAIL = process.env.DEMO_ADMIN_EMAIL || 'admin@kira.local'
const ADMIN_DEFAULT_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'Admin123!'
const AUTH_DATA_DIR = path.resolve(__dirname, '..', '..', 'data')
const AUTH_DATA_FILE = path.join(AUTH_DATA_DIR, 'demo-auth-users.json')

const sanitizeUser = (user: DemoUser) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  schoolName: user.schoolName,
  schoolCity: user.schoolCity,
  schoolAddress: user.schoolAddress,
  schoolIco: user.schoolIco,
  contactPerson: user.contactPerson,
  contactPhone: user.contactPhone,
  role: user.role,
  emailVerified: user.emailVerified,
  active: user.active,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
})

const saveUsers = async (users: DemoUser[]): Promise<void> => {
  await fs.mkdir(AUTH_DATA_DIR, { recursive: true })
  await fs.writeFile(AUTH_DATA_FILE, JSON.stringify(users, null, 2), 'utf-8')
}

const loadUsers = async (): Promise<DemoUser[]> => {
  try {
    const raw = await fs.readFile(AUTH_DATA_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as DemoUser[]
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed
  } catch {
    return []
  }
}

const ensureDemoAdmin = async (users: DemoUser[]): Promise<DemoUser[]> => {
  const existingAdmin = users.find((user) => user.email.toLowerCase() === ADMIN_DEFAULT_EMAIL.toLowerCase())

  if (existingAdmin) {
    return users
  }

  const now = new Date().toISOString()
  const passwordHash = await bcrypt.hash(ADMIN_DEFAULT_PASSWORD, 10)

  const adminUser: DemoUser = {
    id: crypto.randomUUID(),
    email: ADMIN_DEFAULT_EMAIL,
    passwordHash,
    firstName: 'Demo',
    lastName: 'Admin',
    schoolName: 'KIRA Admin',
    schoolCity: 'Trnava',
    contactPerson: 'Demo Admin',
    contactPhone: '+421000000000',
    role: 'admin',
    emailVerified: true,
    active: true,
    gdprConsent: true,
    createdAt: now,
    updatedAt: now,
    verificationToken: null,
    passwordResetToken: null,
    passwordResetTokenExpiry: null
  }

  const updatedUsers = [...users, adminUser]
  await saveUsers(updatedUsers)
  return updatedUsers
}

const getUsersWithAdmin = async (): Promise<DemoUser[]> => {
  const users = await loadUsers()
  return ensureDemoAdmin(users)
}

router.get('/demo-admin', (_req: Request, res: Response) => {
  return res.json({
    email: ADMIN_DEFAULT_EMAIL,
    password: ADMIN_DEFAULT_PASSWORD,
    note: 'Demo admin account available in non-database mode.'
  })
})

router.post('/register', async (req: Request, res: Response) => {
  try {
    const body = req.body as RegisterBody
    const requiredFields: Array<keyof RegisterBody> = [
      'email',
      'password',
      'firstName',
      'lastName',
      'schoolName',
      'schoolCity',
      'contactPerson',
      'contactPhone'
    ]

    for (const field of requiredFields) {
      if (!body[field] || typeof body[field] !== 'string' || body[field]?.trim() === '') {
        return res.status(400).json({ error: `Missing required field: ${field}` })
      }
    }

    if (!body.gdprConsent) {
      return res.status(400).json({ error: 'GDPR consent is required' })
    }

    const users = await getUsersWithAdmin()
    const emailNormalized = body.email!.trim().toLowerCase()
    const existing = users.find((user) => user.email.toLowerCase() === emailNormalized)

    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' })
    }

    const now = new Date().toISOString()
    const verificationToken = crypto.randomBytes(24).toString('hex')
    const passwordHash = await bcrypt.hash(body.password!, 10)

    const newUser: DemoUser = {
      id: crypto.randomUUID(),
      email: emailNormalized,
      passwordHash,
      firstName: body.firstName!.trim(),
      lastName: body.lastName!.trim(),
      schoolName: body.schoolName!.trim(),
      schoolCity: body.schoolCity!.trim(),
      schoolAddress: body.schoolAddress?.trim() || '',
      schoolIco: body.schoolIco?.trim() || '',
      contactPerson: body.contactPerson!.trim(),
      contactPhone: body.contactPhone!.trim(),
      role: 'user',
      emailVerified: false,
      active: true,
      gdprConsent: true,
      createdAt: now,
      updatedAt: now,
      verificationToken,
      passwordResetToken: null,
      passwordResetTokenExpiry: null
    }

    const updatedUsers = [...users, newUser]
    await saveUsers(updatedUsers)

    return res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      message: 'Registration successful. Please verify your email.',
      verificationToken,
      verifyUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${verificationToken}`
    })
  } catch (error) {
    return res.status(500).json({ error: 'Registration failed' })
  }
})

router.post('/verify-email', async (req: Request, res: Response) => {
  try {
    const body = req.body as VerifyBody

    if (!body.token) {
      return res.status(400).json({ error: 'Token is required' })
    }

    const users = await getUsersWithAdmin()
    const user = users.find((item) => item.verificationToken === body.token)

    if (!user) {
      return res.status(400).json({ error: 'Invalid verification token' })
    }

    user.emailVerified = true
    user.verificationToken = null
    user.updatedAt = new Date().toISOString()

    await saveUsers(users)

    return res.json({ message: 'Email verified successfully' })
  } catch {
    return res.status(500).json({ error: 'Email verification failed' })
  }
})

router.post('/login', async (req: Request, res: Response) => {
  try {
    const body = req.body as LoginBody

    if (!body.email || !body.password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const users = await getUsersWithAdmin()
    const user = users.find((item) => item.email.toLowerCase() === body.email!.trim().toLowerCase())

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const passwordValid = await bcrypt.compare(body.password, user.passwordHash)
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    if (!user.emailVerified) {
      return res.status(401).json({ error: 'Please verify your email before login' })
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    return res.json({
      token,
      user: sanitizeUser(user)
    })
  } catch {
    return res.status(500).json({ error: 'Login failed' })
  }
})

router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const email = (req.body?.email as string | undefined)?.trim().toLowerCase()

    if (!email) {
      return res.status(400).json({ error: 'Email is required' })
    }

    const users = await getUsersWithAdmin()
    const user = users.find((item) => item.email.toLowerCase() === email)

    if (!user) {
      return res.json({ message: 'If user exists, reset link will be sent to email' })
    }

    const resetToken = crypto.randomBytes(24).toString('hex')
    const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString()

    user.passwordResetToken = resetToken
    user.passwordResetTokenExpiry = expiry
    user.updatedAt = new Date().toISOString()

    await saveUsers(users)

    return res.json({
      message: 'Password reset link generated (demo mode)',
      resetToken,
      resetUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`
    })
  } catch {
    return res.status(500).json({ error: 'Failed to process password reset request' })
  }
})

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const body = req.body as ResetBody

    if (!body.token || !body.password) {
      return res.status(400).json({ error: 'Token and password are required' })
    }

    const users = await getUsersWithAdmin()
    const user = users.find((item) => item.passwordResetToken === body.token)

    if (!user) {
      return res.status(400).json({ error: 'Invalid reset token' })
    }

    if (!user.passwordResetTokenExpiry || new Date(user.passwordResetTokenExpiry) < new Date()) {
      return res.status(400).json({ error: 'Reset token expired' })
    }

    user.passwordHash = await bcrypt.hash(body.password, 10)
    user.passwordResetToken = null
    user.passwordResetTokenExpiry = null
    user.updatedAt = new Date().toISOString()

    await saveUsers(users)

    return res.json({ message: 'Password reset successful' })
  } catch {
    return res.status(500).json({ error: 'Password reset failed' })
  }
})

export default router
