import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import apiClient from '@services/api'

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [email, setEmail] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await apiClient.post('/api/auth/forgot-password', { email })
      setSuccess(true)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="kira-panel p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Password recovery</p>
          <h1 className="text-4xl font-bold text-slate-950">Forgot Password</h1>
          <p className="text-slate-600">We will send a reset link to the email address tied to your account.</p>
        </div>

        {success ? (
          <div className="kira-alert-success mt-6 text-center">
            <p className="mb-2 font-bold">Check Your Email</p>
            <p>A password reset link has been sent to {email}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="kira-alert-error">
                {error}
              </div>
            )}

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="kira-input"
            />

            <button
              type="submit"
              disabled={loading}
              className="kira-btn-primary w-full"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-800">Back to Login</Link>
        </p>
      </div>
    </div>
  )
}
