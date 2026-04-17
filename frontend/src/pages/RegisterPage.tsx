import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '@services/api'
import { useAuthStore } from '@store/authStore'

export default function RegisterPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [gdprAccepted, setGdprAccepted] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    schoolName: '',
    schoolCity: '',
    schoolAddress: '',
    schoolIco: '',
    contactPerson: '',
    contactPhone: ''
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

    if (!gdprAccepted) {
      setError('Musíte potvrdiť GDPR súhlas')
      return
    }

    setLoading(true)
    try {
      const { confirmPassword, ...registerData } = formData
      const response = await apiClient.post('/api/auth/register', {
        ...registerData,
        gdprConsent: gdprAccepted
      })

      const verificationToken = response.data.verificationToken as string | undefined

      if (verificationToken) {
        try {
          await apiClient.post('/api/auth/verify-email', { token: verificationToken })
          const loginResponse = await apiClient.post('/api/auth/login', {
            email: registerData.email,
            password: registerData.password
          })

          const { token, user } = loginResponse.data
          localStorage.setItem('token', token)
          localStorage.setItem('user', JSON.stringify(user))
          setAuth(user, token)
          navigate(user.role === 'admin' ? '/admin' : '/profile')
        } catch {
          navigate(`/verify-email?token=${encodeURIComponent(verificationToken)}`)
        }
        return
      }

      sessionStorage.setItem('registrationEmail', response.data.email)
      
      navigate('/verify-email', {
        state: { email: response.data.email }
      })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registrácia zlyhala')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="kira-panel overflow-hidden p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Nový školský účet</p>
          <h1 className="text-4xl font-bold text-slate-950">Registrácia školy</h1>
          <p className="max-w-2xl text-slate-600">Vytvorte účet pre školského koordinátora, potvrďte súhlas a začnite rezervovať workshopy.</p>
        </div>

        {error && (
          <div className="kira-alert-error mt-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Personal Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Osobné údaje</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                name="firstName"
                placeholder="Meno"
                value={formData.firstName}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <input
                type="text"
                name="lastName"
                placeholder="Priezvisko"
                value={formData.lastName}
                onChange={handleChange}
                required
                className="kira-input"
              />
            </div>
            <input
              type="email"
              name="email"
              placeholder="E-mailová adresa"
              value={formData.email}
              onChange={handleChange}
              required
              className="kira-input mt-4"
            />
          </fieldset>

          {/* School Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Údaje o škole</legend>
            <div className="space-y-4">
              <input
                type="text"
                name="schoolName"
                placeholder="Názov školy"
                value={formData.schoolName}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  name="schoolCity"
                  placeholder="Mesto"
                  value={formData.schoolCity}
                  onChange={handleChange}
                  required
                  className="kira-input"
                />
                <input
                  type="text"
                  name="schoolIco"
                  placeholder="IČO školy"
                  value={formData.schoolIco}
                  onChange={handleChange}
                  className="kira-input"
                />
              </div>
              <input
                type="text"
                name="schoolAddress"
                placeholder="Adresa školy"
                value={formData.schoolAddress}
                onChange={handleChange}
                className="kira-input"
              />
            </div>
          </fieldset>

          {/* Contact Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Kontaktná osoba</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                name="contactPerson"
                placeholder="Meno kontaktnej osoby"
                value={formData.contactPerson}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <input
                type="tel"
                name="contactPhone"
                placeholder="Telefón"
                value={formData.contactPhone}
                onChange={handleChange}
                required
                className="kira-input"
              />
            </div>
          </fieldset>

          {/* Password */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Heslo</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="password"
                name="password"
                placeholder="Heslo"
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
            </div>
          </fieldset>

          {/* GDPR Consent */}
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="gdpr"
              checked={gdprAccepted}
              onChange={(e) => setGdprAccepted(e.target.checked)}
              className="mt-1"
            />
            <label htmlFor="gdpr" className="text-sm text-slate-700">
              Súhlasím so spracovaním osobných údajov v súlade s GDPR a pravidlami ochrany súkromia KIRA.
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="kira-btn-primary w-full"
          >
            {loading ? 'Vytváram účet...' : 'Registrovať'}
          </button>
        </form>

        <p className="mt-6 text-center text-slate-600">
          Už máte účet?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">
            Prihlásiť sa
          </Link>
        </p>
      </div>
    </div>
  )
}
