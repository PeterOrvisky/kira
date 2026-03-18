import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { AppDataSource } from '@config/database'
import { User, UserRole } from '@entities/User'
import { AuditLog } from '@entities/AuditLog'
import nodemailer from 'nodemailer'
import crypto from 'crypto'

interface RegisterDTO {
  email: string
  password: string
  firstName: string
  lastName: string
  schoolName: string
  schoolCity: string
  schoolAddress?: string
  schoolIco?: string
  contactPerson: string
  contactPhone: string
  gdprConsent: boolean
}

interface LoginDTO {
  email: string
  password: string
}

export class AuthService {
  private userRepository = AppDataSource.getRepository(User)
  private auditRepository = AppDataSource.getRepository(AuditLog)
  private transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  })

  async register(data: RegisterDTO) {
    // Check if user exists
    const existingUser = await this.userRepository.findOne({
      where: { email: data.email }
    })

    if (existingUser) {
      throw new Error('User with this email already exists')
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 10)

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Create user
    const user = this.userRepository.create({
      ...data,
      password: hashedPassword,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpiry: tokenExpiry,
      gdprConsentDate: new Date()
    })

    const savedUser = await this.userRepository.save(user)

    // Send verification email
    await this.sendVerificationEmail(savedUser.email, verificationToken)

    // Audit log
    await this.createAuditLog('USER_REGISTERED', `User registered: ${savedUser.email}`, null, savedUser.id)

    return {
      id: savedUser.id,
      email: savedUser.email,
      message: 'Registration successful. Please verify your email.'
    }
  }

  async verifyEmail(token: string) {
    const user = await this.userRepository.findOne({
      where: { emailVerificationToken: token }
    })

    if (!user) {
      throw new Error('Invalid or expired token')
    }

    if (user.emailVerificationTokenExpiry < new Date()) {
      throw new Error('Email verification token expired')
    }

    user.emailVerified = true
    user.emailVerificationToken = null
    user.emailVerificationTokenExpiry = null

    const savedUser = await this.userRepository.save(user)

    await this.createAuditLog('EMAIL_VERIFIED', `Email verified for: ${user.email}`, null, user.id)

    return { message: 'Email verified successfully' }
  }

  async login(data: LoginDTO) {
    const user = await this.userRepository.findOne({
      where: { email: data.email }
    })

    if (!user) {
      throw new Error('Invalid credentials')
    }

    if (!user.emailVerified) {
      throw new Error('Please verify your email before login')
    }

    const passwordValid = await bcrypt.compare(data.password, user.password)

    if (!passwordValid) {
      throw new Error('Invalid credentials')
    }

    // Update last login
    user.lastLoginAt = new Date()
    await this.userRepository.save(user)

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    )

    await this.createAuditLog('LOGIN', `User logged in: ${user.email}`, null, user.id)

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        schoolName: user.schoolName
      }
    }
  }

  async forgotPassword(email: string) {
    const user = await this.userRepository.findOne({
      where: { email }
    })

    if (!user) {
      // Don't reveal if user exists for security
      return { message: 'If user exists, reset link will be sent to email' }
    }

    const resetToken = crypto.randomBytes(32).toString('hex')
    const tokenExpiry = new Date(Date.now() + 1 * 60 * 60 * 1000) // 1 hour

    user.passwordResetToken = resetToken
    user.passwordResetTokenExpiry = tokenExpiry

    await this.userRepository.save(user)

    await this.sendPasswordResetEmail(user.email, resetToken)

    await this.createAuditLog('PASSWORD_RESET_REQUESTED', `Password reset requested for: ${user.email}`, null, user.id)

    return { message: 'Password reset link sent to email' }
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.userRepository.findOne({
      where: { passwordResetToken: token }
    })

    if (!user) {
      throw new Error('Invalid or expired reset token')
    }

    if (user.passwordResetTokenExpiry < new Date()) {
      throw new Error('Reset token expired')
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10)

    user.password = hashedPassword
    user.passwordResetToken = null
    user.passwordResetTokenExpiry = null

    await this.userRepository.save(user)

    await this.createAuditLog('PASSWORD_RESET', `Password reset for: ${user.email}`, null, user.id)

    return { message: 'Password reset successful' }
  }

  async sendVerificationEmail(email: string, token: string) {
    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'KIRA - Verify Your Email',
      html: `
        <h2>Welcome to KIRA Workshop Reservation System!</h2>
        <p>Please verify your email address by clicking the link below:</p>
        <a href="${verificationLink}">${verificationLink}</a>
        <p>This link expires in 24 hours.</p>
      `
    }

    try {
      await this.transporter.sendMail(mailOptions)
    } catch (error) {
      console.error('Error sending email:', error)
      // Fail silently for now
    }
  }

  async sendPasswordResetEmail(email: string, token: string) {
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'KIRA - Password Reset',
      html: `
        <h2>Password Reset Request</h2>
        <p>Click the link below to reset your password:</p>
        <a href="${resetLink}">${resetLink}</a>
        <p>This link expires in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    }

    try {
      await this.transporter.sendMail(mailOptions)
    } catch (error) {
      console.error('Error sending email:', error)
    }
  }

  async sendNotificationEmail(email: string, subject: string, message: string) {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `KIRA - ${subject}`,
      html: message
    }

    try {
      await this.transporter.sendMail(mailOptions)
    } catch (error) {
      console.error('Error sending notification email:', error)
    }
  }

  private async createAuditLog(action: string, description: string, changes?: any, userId?: string) {
    try {
      const auditLog = this.auditRepository.create({
        action,
        description,
        changes,
        user: userId ? { id: userId } : null
      })
      await this.auditRepository.save(auditLog)
    } catch (error) {
      console.error('Error creating audit log:', error)
    }
  }

  async verifyToken(token: string) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret')
      return decoded
    } catch (error) {
      throw new Error('Invalid or expired token')
    }
  }
}

export const authService = new AuthService()
