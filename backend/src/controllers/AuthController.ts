import { Request, Response } from 'express'
import { authService } from '@services/AuthService'

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const result = await authService.register(req.body)
      res.status(201).json(result)
    } catch (error: any) {
      res.status(400).json({ error: error.message })
    }
  }

  static async verifyEmail(req: Request, res: Response) {
    try {
      const { token } = req.body
      if (!token) {
        return res.status(400).json({ error: 'Token is required' })
      }
      const result = await authService.verifyEmail(token)
      res.json(result)
    } catch (error: any) {
      res.status(400).json({ error: error.message })
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const result = await authService.login(req.body)
      res.json(result)
    } catch (error: any) {
      res.status(401).json({ error: error.message })
    }
  }

  static async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body
      if (!email) {
        return res.status(400).json({ error: 'Email is required' })
      }
      const result = await authService.forgotPassword(email)
      res.json(result)
    } catch (error: any) {
      res.status(400).json({ error: error.message })
    }
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      const { token, password } = req.body
      if (!token || !password) {
        return res.status(400).json({ error: 'Token and password are required' })
      }
      const result = await authService.resetPassword(token, password)
      res.json(result)
    } catch (error: any) {
      res.status(400).json({ error: error.message })
    }
  }
}
