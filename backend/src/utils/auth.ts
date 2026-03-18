import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { v4 as uuidv4 } from 'uuid'
import crypto from 'crypto'

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS || '10'))
  return bcrypt.hash(password, salt)
}

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash)
}

export const generateToken = (userId: string, role: string, expiresIn: string = process.env.JWT_EXPIRY || '24h'): string => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn }
  )
}

export const generateEmailToken = (): { token: string; expiry: Date } => {
  const token = uuidv4()
  const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return { token, expiry }
}

export const generatePasswordResetToken = (): { token: string; expiry: Date } => {
  const token = crypto.randomBytes(32).toString('hex')
  const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return { token, expiry }
}
