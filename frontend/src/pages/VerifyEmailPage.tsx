import React, { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import apiClient from '@services/api'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const token = searchParams.get('token')
  const email = sessionStorage.getItem('registrationEmail')

  useEffect(() => {
    if (!token) {
      setError('No verification token provided')
      setLoading(false)
      return
    }

    const verify = async () => {
      try {
        await apiClient.post('/api/auth/verify-email', { token })
        setSuccess(true)
        setTimeout(() => navigate('/login'), 2000)
      } catch (err: any) {
        setError(err.response?.data?.error || 'Verification failed')
      } finally {
        setLoading(false)
      }
    }

    verify()
  }, [token, navigate])

  return (
    <div className="max-w-md mx-auto text-center">
      {loading && (
        <div>
          <p className="text-xl">Verifying your email...</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 p-6 rounded text-green-700">
          <p className="text-lg font-bold mb-2">Email Verified!</p>
          <p>Your email has been verified. Redirecting to login...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded">
          <p className="text-lg font-bold mb-2">Verification Failed</p>
          <p>{error}</p>
        </div>
      )}
    </div>
  )
}
