import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import apiClient from '@services/api'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [info, setInfo] = useState('')
  const token = searchParams.get('token')

  const stateEmail = (location.state as { email?: string } | null)?.email
  const registrationEmail = stateEmail || sessionStorage.getItem('registrationEmail') || ''

  useEffect(() => {
    if (!token) {
      setInfo(
        registrationEmail
          ? `Overovací odkaz bol odoslaný na ${registrationEmail}. Skontrolujte si e-mail a kliknite na odkaz.`
          : 'Overovací odkaz bol odoslaný na váš e-mail. Skontrolujte si doručenú poštu.'
      )
      setLoading(false)
      return
    }

    const verify = async () => {
      try {
        await apiClient.post('/api/auth/verify-email', { token })
        setSuccess(true)
        setTimeout(() => navigate('/login'), 2000)
      } catch (err: any) {
        setError(err.response?.data?.error || 'Overenie zlyhalo')
      } finally {
        setLoading(false)
      }
    }

    verify()
  }, [token, navigate, registrationEmail])

  return (
    <div className="mx-auto max-w-lg text-center">
      <div className="kira-panel p-8 sm:p-10">
        <p className="kira-eyebrow">Overenie e-mailu</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-950">Overte svoju e-mailovú adresu</h1>

        {loading && (
          <div className="kira-alert-info mt-6">
            <p className="text-lg font-bold">Overujem e-mail...</p>
          </div>
        )}

        {success && (
          <div className="kira-alert-success mt-6">
            <p className="text-lg font-bold mb-2">E-mail bol overený.</p>
            <p>Presmerovávam na prihlásenie...</p>
          </div>
        )}

        {info && !loading && !success && !error && (
          <div className="kira-alert-info mt-6">
            <p>{info}</p>
          </div>
        )}

        {error && (
          <div className="kira-alert-error mt-6">
            <p className="text-lg font-bold mb-2">Overenie zlyhalo</p>
            <p>{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}
