import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '@services/api'
import { useAuthStore } from '@store/authStore'

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(state => state.setAuth)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await apiClient.post('/api/auth/login', formData)
      const { token, user } = response.data

      // Save token and user
      localStorage.setItem('token', token)
      sessionStorage.setItem('user', JSON.stringify(user))

      // Update auth store
      setAuth(user, token)

      navigate(user.role === 'admin' ? '/admin' : '/profile')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="kira-panel overflow-hidden p-8 sm:p-10">
        <div className="space-y-3">
          <p className="kira-eyebrow">Account access</p>
          <h1 className="text-4xl font-bold text-slate-950">Sign In</h1>
          <p className="max-w-md text-slate-600">Use your school account to manage reservations and profile details.</p>
        </div>

        {error && (
          <div className="kira-alert-error mt-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={formData.email}
            onChange={handleChange}
            required
            className="kira-input"
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
            className="kira-input"
          />

          <button
            type="submit"
            disabled={loading}
            className="kira-btn-primary w-full"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm">
          <Link to="/forgot-password" className="text-blue-600 hover:underline block">
            Forgot Password?
          </Link>
          <p className="text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
