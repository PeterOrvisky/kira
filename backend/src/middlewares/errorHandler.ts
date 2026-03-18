import { Request, Response, NextFunction } from 'express'

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err)

  if (err.status) {
    return res.status(err.status).json({
      error: err.message,
      status: err.status
    })
  }

  res.status(500).json({
    error: 'Internal Server Error',
    status: 500
  })
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}
