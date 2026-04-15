import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '@services/api'

export default function RegisterPage() {
  const navigate = useNavigate()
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
      setError('Passwords do not match')
      return
    }

    if (!gdprAccepted) {
      setError('You must accept the GDPR consent')
      return
    }

    setLoading(true)
    try {
      const { confirmPassword, ...registerData } = formData
      const response = await apiClient.post('/api/auth/register', {
        ...registerData,
        gdprConsent: gdprAccepted
      })

      // Store in session
      sessionStorage.setItem('registrationEmail', response.data.email)

      const verificationToken = response.data.verificationToken as string | undefined

      if (verificationToken) {
        navigate(`/verify-email?token=${encodeURIComponent(verificationToken)}`)
        return
      }
      
      navigate('/verify-email', {
        state: { email: response.data.email }
      })
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="kira-panel overflow-hidden p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">New school account</p>
          <h1 className="text-4xl font-bold text-slate-950">Register Your School</h1>
          <p className="max-w-2xl text-slate-600">Create an account for the school coordinator, confirm consent, and start booking workshops.</p>
        </div>

        {error && (
          <div className="kira-alert-error mt-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Personal Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Personal Information</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                name="firstName"
                placeholder="First Name"
                value={formData.firstName}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <input
                type="text"
                name="lastName"
                placeholder="Last Name"
                value={formData.lastName}
                onChange={handleChange}
                required
                className="kira-input"
              />
            </div>
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={formData.email}
              onChange={handleChange}
              required
              className="kira-input mt-4"
            />
          </fieldset>

          {/* School Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">School Information</legend>
            <div className="space-y-4">
              <input
                type="text"
                name="schoolName"
                placeholder="School Name"
                value={formData.schoolName}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  name="schoolCity"
                  placeholder="City"
                  value={formData.schoolCity}
                  onChange={handleChange}
                  required
                  className="kira-input"
                />
                <input
                  type="text"
                  name="schoolIco"
                  placeholder="School ID (ICO)"
                  value={formData.schoolIco}
                  onChange={handleChange}
                  className="kira-input"
                />
              </div>
              <input
                type="text"
                name="schoolAddress"
                placeholder="School Address"
                value={formData.schoolAddress}
                onChange={handleChange}
                className="kira-input"
              />
            </div>
          </fieldset>

          {/* Contact Information */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Contact Person</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                name="contactPerson"
                placeholder="Contact Person Name"
                value={formData.contactPerson}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <input
                type="tel"
                name="contactPhone"
                placeholder="Contact Phone"
                value={formData.contactPhone}
                onChange={handleChange}
                required
                className="kira-input"
              />
            </div>
          </fieldset>

          {/* Password */}
          <fieldset className="kira-card-soft space-y-4 border-0 p-6">
            <legend className="kira-tag mb-2">Password</legend>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
                className="kira-input"
              />
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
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
              I agree to the processing of my personal data in accordance with GDPR regulations and the KIRA privacy policy.
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="kira-btn-primary w-full"
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="mt-6 text-center text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-800">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
