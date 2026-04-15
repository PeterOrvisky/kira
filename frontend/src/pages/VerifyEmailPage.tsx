import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import apiClient from '@services/api'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const token = searchParams.get('token')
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
    <div className="mx-auto max-w-lg text-center">
      <div className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Email verification</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Verify your email</h1>

        {loading && (
          <div className="kira-alert-info mt-6">
            <p className="text-lg font-bold">Verifying your email...</p>
          </div>
        )}

        {success && (
          <div className="kira-alert-success mt-6">
            <p className="text-lg font-bold mb-2">Email Verified!</p>
            <p>Your email has been verified. Redirecting to login...</p>
          </div>
        )}

        {error && (
          <div className="kira-alert-error mt-6">
            <p className="text-lg font-bold mb-2">Verification Failed</p>
            <p>{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}
