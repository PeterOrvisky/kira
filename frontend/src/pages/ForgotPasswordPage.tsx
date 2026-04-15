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
      setError(err.response?.data?.error || 'Nepodarilo sa odoslať reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="kira-panel p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Obnova hesla</p>
          <h1 className="text-4xl font-bold text-slate-950">Zabudnuté heslo</h1>
          <p className="text-slate-600">Na e-mail odošleme odkaz na obnovu hesla.</p>
        </div>

        {success ? (
          <div className="kira-alert-success mt-6 text-center">
            <p className="mb-2 font-bold">Skontrolujte e-mail</p>
            <p>Odkaz na reset hesla bol odoslaný na {email}</p>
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
              placeholder="Zadajte e-mail"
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
              {loading ? 'Odosielam...' : 'Odoslať odkaz na reset'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">Späť na prihlásenie</Link>
        </p>
      </div>
    </div>
  )
}
