import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER || process.env.SMTP_USER,
    pass: process.env.EMAIL_PASSWORD || process.env.SMTP_PASSWORD
  },
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true'
})

export interface EmailTemplate {
  to: string
  subject: string
  html: string
}

export const sendEmail = async (template: EmailTemplate): Promise<void> => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: template.to,
      subject: template.subject,
      html: template.html
    })
  } catch (error) {
    console.error('Email sending error:', error)
    throw error
  }
}

export const generateVerificationEmail = (email: string, token: string): EmailTemplate => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`
  return {
    to: email,
    subject: 'Verify your email - KIRA',
    html: `
      <h2>Email Verification</h2>
      <p>Please verify your email by clicking the link below:</p>
      <a href="${verificationUrl}">${verificationUrl}</a>
      <p>This link will expire in 24 hours.</p>
    `
  }
}

export const generateResetPasswordEmail = (email: string, token: string): EmailTemplate => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`
  return {
    to: email,
    subject: 'Reset your password - KIRA',
    html: `
      <h2>Password Reset</h2>
      <p>Click the link below to reset your password:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>This link will expire in 24 hours.</p>
    `
  }
}

export const generateReservationSubmittedEmail = (email: string, reservationTitle: string, technology: string): EmailTemplate => {
  return {
    to: email,
    subject: `Reservation Submitted - ${reservationTitle}`,
    html: `
      <h2>Reservation Submitted</h2>
      <p>Your reservation for <strong>${technology}</strong> has been submitted successfully.</p>
      <p>Reservation: <strong>${reservationTitle}</strong></p>
      <p>You will receive an email when the administrator approves or replies to your request.</p>
    `
  }
}

export const generateReservationApprovedEmail = (email: string, reservationTitle: string, startTime: Date): EmailTemplate => {
  return {
    to: email,
    subject: `Reservation Approved - ${reservationTitle}`,
    html: `
      <h2>Reservation Approved</h2>
      <p>Your reservation <strong>${reservationTitle}</strong> has been approved.</p>
      <p>Date & Time: <strong>${startTime.toLocaleString()}</strong></p>
      <p>Please check your calendar for further details.</p>
    `
  }
}

export const generateReservationRejectedEmail = (email: string, reservationTitle: string, reason: string): EmailTemplate => {
  return {
    to: email,
    subject: `Reservation Rejected - ${reservationTitle}`,
    html: `
      <h2>Reservation Rejected</h2>
      <p>Your reservation <strong>${reservationTitle}</strong> has been rejected.</p>
      <p>Reason: <strong>${reason}</strong></p>
      <p>Please contact the administrator for more information.</p>
    `
  }
}
