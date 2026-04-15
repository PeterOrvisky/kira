import React, { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import apiClient from '@services/api'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Heslá sa nezhodujú')
      return
    }

    if (!token) {
      setError('Neplatný reset odkaz')
      return
    }

    setLoading(true)
    try {
      await apiClient.post('/api/auth/reset-password', {
        token,
        password: formData.password
      })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Obnova hesla zlyhala')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="kira-panel p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Obnova účtu</p>
          <h1 className="text-4xl font-bold text-slate-950">Nové heslo</h1>
        </div>

        {success ? (
          <div className="kira-alert-success mt-6 text-center">
            <p className="font-bold">Heslo bolo úspešne zmenené.</p>
            <p>Presmerovávam na prihlásenie...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="kira-alert-error">
                {error}
              </div>
            )}

            <input
              type="password"
              name="password"
              placeholder="Nové heslo"
              value={formData.password}
              onChange={handleChange}
              required
              className="kira-input"
            />

            <input
              type="password"
              name="confirmPassword"
              placeholder="Potvrdenie hesla"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              className="kira-input"
            />

            <button
              type="submit"
              disabled={loading}
              className="kira-btn-primary w-full"
            >
              {loading ? 'Obnovujem...' : 'Zmeniť heslo'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
