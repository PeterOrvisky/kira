import apiClient from './api'
import { User, AuthResponse } from '../types'

export const authService = {
  register: async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    schoolName: string,
    schoolCity: string,
    contactPerson: string,
    contactPhone: string,
    gdprConsent: boolean
  ): Promise<AuthResponse> => {
    const response = await apiClient.post('/api/auth/register', {
      email,
      password,
      firstName,
      lastName,
      schoolName,
      schoolCity,
      contactPerson,
      contactPhone,
      gdprConsent
    })
    return response.data
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await apiClient.post('/api/auth/login', { email, password })
    if (response.data.token) {
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const response = await apiClient.post('/api/auth/verify-email', { token })
    return response.data
  },

  requestPasswordReset: async (email: string): Promise<{ message: string }> => {
    const response = await apiClient.post('/api/auth/forgot-password', { email })
    return response.data
  },

  resetPassword: async (token: string, password: string): Promise<{ message: string }> => {
    const response = await apiClient.post('/api/auth/reset-password', { token, password })
    return response.data
  },

  getCurrentUser: (): User | null => {
    const user = localStorage.getItem('user')
    return user ? JSON.parse(user) : null
  }
}
